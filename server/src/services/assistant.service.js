const prisma = require('../config/prisma');
const customerService = require('./customer.service');
const reminderService = require('./reminder.service');

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const formatRupeesDisplay = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;
const formatRupeesSpeech = (paise) => `${(paise / 100).toLocaleString('en-IN')} rupees`;

/**
 * Computes UTC Date boundaries for TODAY, THIS_WEEK, THIS_MONTH in IST (+05:30).
 */
const getTimeframeRange = (timeframe, now = new Date()) => {
  if (!timeframe || timeframe === 'ALL_TIME') return null;

  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const date = istNow.getUTCDate();
  const day = istNow.getUTCDay(); // 0 = Sun

  let startIstMs;
  if (timeframe === 'TODAY') {
    startIstMs = Date.UTC(year, month, date, 0, 0, 0, 0);
  } else if (timeframe === 'THIS_WEEK') {
    const diffToMonday = (day + 6) % 7;
    startIstMs = Date.UTC(year, month, date - diffToMonday, 0, 0, 0, 0);
  } else if (timeframe === 'THIS_MONTH') {
    startIstMs = Date.UTC(year, month, 1, 0, 0, 0, 0);
  } else {
    return null;
  }

  return {
    gte: new Date(startIstMs - IST_OFFSET_MS),
    lte: now
  };
};

/**
 * Deterministic financial query engine.
 * Never uses LLM for math; all totals are computed in integer paise from CONFIRMED records.
 */
const executeAssistantQuery = async (intentObj, now = new Date()) => {
  const {
    intent,
    customerName,
    timeframe = 'TODAY',
    transactionTypeFilter = 'ALL',
    limit = 10,
    detectedLanguage = 'en'
  } = intentObj;

  if (intent === 'UNSUPPORTED') {
    return {
      intent: 'UNSUPPORTED',
      language: detectedLanguage,
      answerText: 'I can help with customer credit, payments, outstanding balances, and daily khata summaries. Cash sales, expenses, and inventory are not tracked.',
      speechText: 'I can help with customer credit, payments, and outstanding balances. Cash sales, expenses, and inventory are not tracked.',
      currency: 'INR',
      records: [],
      summary: { trackedModules: ['CREDIT', 'PAYMENT', 'CUSTOMER_BALANCES'] }
    };
  }

  if (intent === 'TOTAL_OUTSTANDING' || intent === 'TOP_CUSTOMER_DUES') {
    const customers = await prisma.customer.findMany({
      where: { balance: { gt: 0 } },
      orderBy: { balance: 'desc' }
    });

    const totalOutstandingPaise = customers.reduce((sum, c) => sum + c.balance, 0);
    const topRecords = customers.slice(0, limit || 10).map(c => ({
      id: c.id,
      name: c.name,
      nickname: c.nickname,
      balancePaise: c.balance,
      balanceRupees: c.balance / 100
    }));

    if (customers.length === 0) {
      return {
        intent,
        language: detectedLanguage,
        answerText: 'No customers currently owe you money. Total outstanding is ₹0.',
        speechText: 'No customers currently owe you money. Total outstanding is 0 rupees.',
        currency: 'INR',
        records: [],
        summary: { totalOutstandingPaise: 0, totalOutstandingRupees: 0, customerCount: 0 }
      };
    }

    if (intent === 'TOTAL_OUTSTANDING') {
      return {
        intent,
        language: detectedLanguage,
        answerText: `Your total outstanding is ${formatRupeesDisplay(totalOutstandingPaise)} across ${customers.length} customer(s).`,
        speechText: `Your total outstanding is ${formatRupeesSpeech(totalOutstandingPaise)} across ${customers.length} customers.`,
        currency: 'INR',
        records: topRecords,
        summary: {
          totalOutstandingPaise,
          totalOutstandingRupees: totalOutstandingPaise / 100,
          customerCount: customers.length
        }
      };
    }

    const top = topRecords[0];
    const second = topRecords[1];
    const answerText = second
      ? `${top.name} owes you the most (${formatRupeesDisplay(top.balancePaise)}), followed by ${second.name} (${formatRupeesDisplay(second.balancePaise)}).`
      : `${top.name} owes you ${formatRupeesDisplay(top.balancePaise)}.`;
    const speechText = second
      ? `${top.name} owes you the most, ${formatRupeesSpeech(top.balancePaise)}, followed by ${second.name} with ${formatRupeesSpeech(second.balancePaise)}.`
      : `${top.name} owes you ${formatRupeesSpeech(top.balancePaise)}.`;

    return {
      intent,
      language: detectedLanguage,
      answerText,
      speechText,
      currency: 'INR',
      records: topRecords,
      summary: {
        totalOutstandingPaise,
        totalOutstandingRupees: totalOutstandingPaise / 100,
        customerCount: customers.length
      }
    };
  }

  if (intent === 'CUSTOMER_BALANCE' || intent === 'CUSTOMER_HISTORY') {
    if (!customerName) {
      return {
        intent,
        language: detectedLanguage,
        answerText: 'Please specify which customer you are asking about.',
        speechText: 'Please specify which customer you are asking about.',
        currency: 'INR',
        records: [],
        summary: { needsClarification: true }
      };
    }

    let customer;
    try {
      customer = await customerService.resolveCustomerByName(customerName);
    } catch (err) {
      return {
        intent,
        language: detectedLanguage,
        answerText: err.message,
        speechText: err.message,
        currency: 'INR',
        records: [],
        summary: {
          needsClarification: err.code === 'CUSTOMER_AMBIGUOUS',
          customerNotFound: err.code === 'CUSTOMER_NOT_FOUND'
        }
      };
    }

    if (intent === 'CUSTOMER_BALANCE') {
      const bal = customer.balance;
      const rupeesDisp = formatRupeesDisplay(bal);
      const rupeesSp = formatRupeesSpeech(bal);
      let answerText = `${customer.name} owes you ${rupeesDisp}.`;
      let speechText = `${customer.name} owes you ${rupeesSp}.`;
      if (detectedLanguage === 'ta') {
        answerText = `${customer.name} இன்னும் ${rupeesDisp} பாக்கி தரணும்.`;
        speechText = `${customer.name} innum ${rupeesSp} paaki tharanum.`;
      } else if (detectedLanguage === 'tanglish') {
        answerText = `${customer.name} innum ${rupeesDisp} paaki tharanum.`;
        speechText = `${customer.name} innum ${rupeesSp} paaki tharanum.`;
      } else if (detectedLanguage === 'hi') {
        answerText = `${customer.name} पर आपके ${rupeesDisp} बकाया हैं।`;
        speechText = `${customer.name} par aapke ${rupeesSp} bakaya hain.`;
      } else if (detectedLanguage === 'te') {
        answerText = `${customer.name} ఇంకా ${rupeesDisp} బాకీ ఉన్నారు.`;
        speechText = `${customer.name} inka ${rupeesSp} baaki unnaru.`;
      }
      return {
        intent,
        language: detectedLanguage,
        answerText,
        speechText,
        currency: 'INR',
        records: [{ id: customer.id, name: customer.name, balancePaise: bal, balanceRupees: bal / 100 }],
        summary: { balancePaise: bal, balanceRupees: bal / 100 }
      };
    }

    const txs = await prisma.transaction.findMany({
      where: { customerId: customer.id, status: 'CONFIRMED' },
      orderBy: { createdAt: 'desc' },
      take: limit || 10
    });

    const totalCreditPaise = txs.filter(t => t.type === 'CREDIT').reduce((s, t) => s + t.amount, 0);
    const totalPaymentPaise = txs.filter(t => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0);

    return {
      intent,
      language: detectedLanguage,
      answerText: `${customer.name} has ${txs.length} confirmed transaction(s): ${formatRupeesDisplay(totalCreditPaise)} credit, ${formatRupeesDisplay(totalPaymentPaise)} repaid. Current balance: ${formatRupeesDisplay(customer.balance)}.`,
      speechText: `${customer.name} has ${txs.length} confirmed transactions. Total credit is ${formatRupeesSpeech(totalCreditPaise)}, total repaid is ${formatRupeesSpeech(totalPaymentPaise)}, and current balance is ${formatRupeesSpeech(customer.balance)}.`,
      currency: 'INR',
      records: txs,
      summary: {
        totalCreditPaise,
        totalPaymentPaise,
        currentBalancePaise: customer.balance,
        transactionCount: txs.length
      }
    };
  }

  if (intent === 'OVERDUE_CUSTOMERS') {
    const customers = await prisma.customer.findMany({
      where: { balance: { gt: 0 } },
      orderBy: { updatedAt: 'asc' },
      take: limit || 10
    });

    if (customers.length === 0) {
      return {
        intent,
        language: detectedLanguage,
        answerText: 'No customers currently have overdue balances.',
        speechText: 'No customers currently have overdue balances.',
        currency: 'INR',
        records: [],
        summary: { customerCount: 0 }
      };
    }

    const oldest = customers[0];
    return {
      intent,
      language: detectedLanguage,
      answerText: `${customers.length} customer(s) have pending balances. Oldest unpaid activity: ${oldest.name} (${formatRupeesDisplay(oldest.balance)}).`,
      speechText: `${customers.length} customers have pending balances. Oldest unpaid activity is ${oldest.name} with ${formatRupeesSpeech(oldest.balance)}.`,
      currency: 'INR',
      records: customers.map(c => ({ id: c.id, name: c.name, balancePaise: c.balance, updatedAt: c.updatedAt })),
      summary: { customerCount: customers.length }
    };
  }

  if (intent === 'COLLECTIONS_SUMMARY') {
    const range = getTimeframeRange(timeframe || 'TODAY', now);
    const where = { status: 'CONFIRMED', type: 'PAYMENT' };
    if (range) where.createdAt = range;

    const payments = await prisma.transaction.findMany({
      where,
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' }
    });

    const totalCollectedPaise = payments.reduce((sum, p) => sum + p.amount, 0);
    const label = (timeframe || 'TODAY').toLowerCase().replace('_', ' ');

    return {
      intent,
      language: detectedLanguage,
      answerText: `You collected ${formatRupeesDisplay(totalCollectedPaise)} from ${payments.length} payment(s) (${label}).`,
      speechText: `You collected ${formatRupeesSpeech(totalCollectedPaise)} from ${payments.length} payments.`,
      currency: 'INR',
      records: payments,
      summary: {
        totalCollectedPaise,
        totalCollectedRupees: totalCollectedPaise / 100,
        paymentCount: payments.length,
        timeframe: timeframe || 'TODAY'
      }
    };
  }

  if (intent === 'LEDGER_ENTRIES') {
    const range = getTimeframeRange(timeframe || 'TODAY', now);
    const where = { status: 'CONFIRMED' };
    if (transactionTypeFilter && transactionTypeFilter !== 'ALL') where.type = transactionTypeFilter;
    if (range) where.createdAt = range;

    const entries = await prisma.transaction.findMany({
      where,
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit || 10
    });

    const totalPaise = entries.reduce((s, e) => s + e.amount, 0);
    return {
      intent,
      language: detectedLanguage,
      answerText: `Found ${entries.length} confirmed ${transactionTypeFilter === 'ALL' ? '' : transactionTypeFilter.toLowerCase() + ' '}entry/entries totaling ${formatRupeesDisplay(totalPaise)}.`,
      speechText: `Found ${entries.length} confirmed entries totaling ${formatRupeesSpeech(totalPaise)}.`,
      currency: 'INR',
      records: entries,
      summary: { entryCount: entries.length, totalPaise }
    };
  }

  if (intent === 'DUE_REMINDERS') {
    const due = await reminderService.getDueReminders(now);
    return {
      intent: 'DUE_REMINDERS',
      language: detectedLanguage,
      answerText: due.length === 0
        ? 'You have no pending payment reminders due right now.'
        : `You have ${due.length} payment reminder(s) due for follow-up.`,
      speechText: due.length === 0
        ? 'You have no pending payment reminders due right now.'
        : `You have ${due.length} payment reminders due for follow up.`,
      currency: 'INR',
      records: due,
      summary: { dueCount: due.length }
    };
  }

  if (intent === 'PREPARE_REMINDER') {
    if (!customerName) {
      return {
        intent: 'PREPARE_REMINDER',
        language: detectedLanguage,
        answerText: 'Please specify which customer to prepare a reminder for.',
        speechText: 'Please specify which customer to prepare a reminder for.',
        currency: 'INR',
        records: [],
        summary: { needsClarification: true }
      };
    }
    const prepared = await reminderService.prepareReminder({
      customerName,
      language: detectedLanguage === 'mixed' ? 'en' : detectedLanguage
    });
    return {
      intent: 'PREPARE_REMINDER',
      language: detectedLanguage,
      answerText: `Prepared a reminder for ${customerName} (${formatRupeesDisplay(prepared.reminder.amountPaise)}).`,
      speechText: `Prepared a reminder for ${customerName} for ${formatRupeesSpeech(prepared.reminder.amountPaise)}.`,
      currency: 'INR',
      records: [prepared.reminder],
      summary: prepared.contactStatus
    };
  }

  // DAY_END_SUMMARY
  const range = getTimeframeRange(timeframe || 'TODAY', now);
  const where = { status: 'CONFIRMED' };
  if (range) where.createdAt = range;

  const [periodTxs, allOwingCustomers] = await Promise.all([
    prisma.transaction.findMany({ where }),
    prisma.customer.findMany({ where: { balance: { gt: 0 } } })
  ]);

  const creditAddedPaise = periodTxs.filter(t => t.type === 'CREDIT').reduce((s, t) => s + t.amount, 0);
  const paymentsCollectedPaise = periodTxs.filter(t => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0);
  const netChangePaise = creditAddedPaise - paymentsCollectedPaise;
  const totalOutstandingPaise = allOwingCustomers.reduce((s, c) => s + c.balance, 0);

  return {
    intent: 'DAY_END_SUMMARY',
    language: detectedLanguage,
    answerText: `Summary: Credit added ${formatRupeesDisplay(creditAddedPaise)}, Payments collected ${formatRupeesDisplay(paymentsCollectedPaise)}, Net change ${formatRupeesDisplay(netChangePaise)}. Total outstanding: ${formatRupeesDisplay(totalOutstandingPaise)}. (Cash sales, expenses, and inventory are not tracked.)`,
    speechText: `Today's summary: Credit added ${formatRupeesSpeech(creditAddedPaise)}. Payments collected ${formatRupeesSpeech(paymentsCollectedPaise)}. Total outstanding is ${formatRupeesSpeech(totalOutstandingPaise)}.`,
    currency: 'INR',
    records: periodTxs,
    summary: {
      creditAddedPaise,
      paymentsCollectedPaise,
      netChangePaise,
      totalOutstandingPaise,
      cashSales: 'UNAVAILABLE_NOT_TRACKED',
      expenses: 'UNAVAILABLE_NOT_TRACKED',
      inventory: 'UNAVAILABLE_NOT_TRACKED'
    }
  };
};

module.exports = {
  executeAssistantQuery,
  getTimeframeRange
};

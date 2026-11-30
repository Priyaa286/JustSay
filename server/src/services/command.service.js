/**
 * Runs one spoken or typed command and returns what the screen should show.
 * Money only changes after the shopkeeper confirms a PENDING entry.
 */
const env = require('../config/env');
const aiService = require('./ai.service');
const customerService = require('./customer.service');
const ledgerService = require('./ledger.service');
const reminderService = require('./reminder.service');
const restockService = require('./restock.service');
const rulesService = require('./rules.service');
const { detectIntent, parseRestockItem, parseDueInDays } = require('./intent.service');
const { findCustomers } = require('./language');

const { rupees } = reminderService;

const reply = (message, data, httpStatus = 200) => ({ message, data, httpStatus });

const answer = (transcript, intent, text, extra = {}) =>
  reply(text, { status: 'ANSWER', intent, transcript, reply: text, ...extra });

const clarify = (transcript, reason, extraction = null) =>
  reply(reason, { status: 'CLARIFY', transcript, extraction, clarificationReason: reason });

const balanceText = (customer) => {
  if (customer.balance > 0) return `${customer.name} owes ${rupees(customer.balance)}.`;
  if (customer.balance < 0) return `${customer.name} has paid ${rupees(-customer.balance)} in advance.`;
  return `${customer.name} has no pending balance.`;
};

const oneCustomer = async (transcript) => {
  const matches = findCustomers(transcript, await customerService.getAllCustomers());
  return matches.length === 1 ? matches[0] : null;
};

const handlers = {
  async BALANCE(transcript) {
    const customer = await oneCustomer(transcript);
    if (!customer) return clarify(transcript, 'Whose balance? Say one customer name from your ledger.');
    return answer(transcript, 'BALANCE', balanceText(customer), { customerId: customer.id });
  },

  async DEBTORS(transcript) {
    const debtors = (await customerService.getAllCustomers())
      .filter((customer) => customer.balance > 0)
      .sort((a, b) => b.balance - a.balance);
    if (!debtors.length) return answer(transcript, 'DEBTORS', 'Nobody owes you money right now.');
    const total = debtors.reduce((sum, customer) => sum + customer.balance, 0);
    const lines = debtors.map((customer) => `${customer.name} ${rupees(customer.balance)}`);
    return answer(transcript, 'DEBTORS', `Total pending ${rupees(total)}: ${lines.join(', ')}.`);
  },

  async REMINDER(transcript) {
    const customer = await oneCustomer(transcript);
    if (!customer) return clarify(transcript, 'Who should be reminded? Say one customer name from your ledger.');
    if (customer.balance <= 0) {
      return answer(transcript, 'REMINDER', `${balanceText(customer)} No reminder needed.`);
    }
    const days = parseDueInDays(transcript);
    const reminder = await reminderService.createReminder(customer, days);
    const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
    return answer(
      transcript,
      'REMINDER',
      `Reminder saved for ${customer.name}, due ${when}.`,
      { shareMessage: reminder.message }
    );
  },

  async REMINDER_LIST(transcript) {
    const reminders = await reminderService.listOpenReminders();
    const text = reminders.length
      ? `Open reminders: ${reminders.map((r) => `${r.customerName} ${rupees(r.balancePaise)}`).join(', ')}.`
      : 'No open reminders.';
    return answer(transcript, 'REMINDER_LIST', text);
  },

  async RESTOCK_ADD(transcript) {
    const { name, quantity } = parseRestockItem(transcript);
    if (!name) return clarify(transcript, 'Which item should go on the restock list?');
    const item = await restockService.addItem(name, quantity);
    const detail = item.quantity ? ` (${item.quantity})` : '';
    return answer(transcript, 'RESTOCK_ADD', `Added ${item.name}${detail} to the restock list.`);
  },

  async RESTOCK_DONE(transcript) {
    const { name } = parseRestockItem(transcript);
    const item = name ? await restockService.completeByName(name) : null;
    if (!item) return clarify(transcript, 'That item is not on the restock list.');
    return answer(transcript, 'RESTOCK_DONE', `Marked ${item.name} as restocked.`);
  },

  async RESTOCK_LIST(transcript) {
    const items = await restockService.listOpenItems();
    const text = items.length
      ? `To order: ${items.map((i) => (i.quantity ? `${i.name} ${i.quantity}` : i.name)).join(', ')}.`
      : 'The restock list is empty.';
    return answer(transcript, 'RESTOCK_LIST', text);
  },

  /** Credit or payment: always saved as PENDING until confirmed. */
  async TRANSACTION(transcript) {
    const useModel = env.HAS_VOICE_KEY || env.MOCK_TRANSCRIPTION;
    const extraction = useModel
      ? await aiService.extractTransaction(transcript)
      : rulesService.extractTransaction(transcript, await customerService.getAllCustomers());

    if (extraction.needsClarification) {
      return clarify(
        transcript,
        extraction.clarificationReason || 'Transaction details are incomplete or ambiguous.',
        extraction
      );
    }

    let customer;
    try {
      customer = await customerService.resolveCustomerByName(extraction.person);
    } catch (error) {
      if (error.code !== 'CUSTOMER_NOT_FOUND') return clarify(transcript, error.message, extraction);
      return reply('New customer detected', {
        status: 'NEW_CUSTOMER_DETECTED',
        transcript,
        extraction,
        customer: { name: extraction.person }
      });
    }

    const transaction = await ledgerService.createTransaction({
      customerId: customer.id,
      item: extraction.item,
      quantity: extraction.quantity,
      amount: extraction.amount,
      type: extraction.transactionType,
      transcript
    });

    return reply('Transaction processed and awaiting confirmation', {
      status: 'PENDING',
      transactionId: transaction.id,
      transcript,
      extraction,
      customer: {
        id: customer.id,
        name: customer.name,
        nickname: customer.nickname,
        balancePaise: customer.balance,
        balanceRupees: customer.balance / 100
      },
      transaction
    }, 201);
  }
};

const handleCommand = (transcript) => handlers[detectIntent(transcript)](transcript);

module.exports = { handleCommand };

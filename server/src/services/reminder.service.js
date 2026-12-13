const prisma = require('../config/prisma');
const customerService = require('./customer.service');
const whatsappService = require('./whatsapp.service');

const buildMultilingualReminderMessage = ({ customerName, amountPaise, language = 'en' }) => {
  const rupeesFormatted = (amountPaise / 100).toLocaleString('en-IN');
  const lang = ['en', 'ta', 'tanglish', 'hi', 'te'].includes(language) ? language : 'en';

  if (lang === 'ta') {
    if (lang === 'te') {
    return {
      language: 'te',
      messageText: `నమస్కారం ${customerName}! మా దుకాణం ఖాతాలో మీ ₹${rupeesFormatted} బాకీ ఉంది. మీకు వీలైనప్పుడు చెల్లించగలరు. ధన్యవాదాలు!`,
      speechText: `Namaskaram ${customerName}, maa dukaanam khata lo mee ${rupeesFormatted} rupees baaki undi.`
    };
  }

  return {
      language: 'ta',
      messageText: `வணக்கம் ${customerName}! தங்களுடைய கடை கணக்கில் ₹${rupeesFormatted} நிலுவையில் உள்ளது என்பதை அன்புடன் நினைவூட்டுகிறோம். உங்களுக்கு வசதியான நேரத்தில் பணத்தைச் செலுத்துங்கள். நன்றி!`,
      speechText: `Vanakkam ${customerName}, ungal kadai kanakkil ${rupeesFormatted} rupees niluvaiyil ulladhu.`
    };
  }
  if (lang === 'tanglish') {
    if (lang === 'te') {
    return {
      language: 'te',
      messageText: `నమస్కారం ${customerName}! మా దుకాణం ఖాతాలో మీ ₹${rupeesFormatted} బాకీ ఉంది. మీకు వీలైనప్పుడు చెల్లించగలరు. ధన్యవాదాలు!`,
      speechText: `Namaskaram ${customerName}, maa dukaanam khata lo mee ${rupeesFormatted} rupees baaki undi.`
    };
  }

  return {
      language: 'tanglish',
      messageText: `Vanakkam ${customerName}! Ungal kadai account-la ₹${rupeesFormatted} balance irukku. Free-aa irukkum pothu settle pannunga. Nandri!`,
      speechText: `Vanakkam ${customerName}, ungal account-la ${rupeesFormatted} rupees balance irukku.`
    };
  }
  if (lang === 'hi') {
    if (lang === 'te') {
    return {
      language: 'te',
      messageText: `నమస్కారం ${customerName}! మా దుకాణం ఖాతాలో మీ ₹${rupeesFormatted} బాకీ ఉంది. మీకు వీలైనప్పుడు చెల్లించగలరు. ధన్యవాదాలు!`,
      speechText: `Namaskaram ${customerName}, maa dukaanam khata lo mee ${rupeesFormatted} rupees baaki undi.`
    };
  }

  return {
      language: 'hi',
      messageText: `नमस्ते ${customerName}! हमारी दुकान के खाते में आपके ₹${rupeesFormatted} बकाया हैं। कृपया सुविधा अनुसार भुगतान कर दें। धन्यवाद!`,
      speechText: `Namaste ${customerName}, aapke khate mein ${rupeesFormatted} rupees bakaya hain.`
    };
  }

  if (lang === 'te') {
    return {
      language: 'te',
      messageText: `నమస్కారం ${customerName}! మా దుకాణం ఖాతాలో మీ ₹${rupeesFormatted} బాకీ ఉంది. మీకు వీలైనప్పుడు చెల్లించగలరు. ధన్యవాదాలు!`,
      speechText: `Namaskaram ${customerName}, maa dukaanam khata lo mee ${rupeesFormatted} rupees baaki undi.`
    };
  }

  return {
    language: 'en',
    messageText: `Hello ${customerName}! Just a friendly reminder that ₹${rupeesFormatted} is currently pending in your account at our store. Please make the payment whenever convenient. Thank you!`,
    speechText: `Hello ${customerName}, just a friendly reminder that ${rupeesFormatted} rupees is currently pending in your account.`
  };
};

const prepareReminder = async ({ customerId, customerName, language, dueAt }) => {
  let customer;
  if (customerId) {
    customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      const err = new Error(`Customer with ID ${customerId} not found.`);
      err.statusCode = 404;
      throw err;
    }
  } else if (customerName) {
    customer = await customerService.resolveCustomerByName(customerName);
  } else {
    const err = new Error('customerId or customerName is required.');
    err.statusCode = 400;
    throw err;
  }

  if (customer.balance <= 0) {
    const err = new Error(`${customer.name} has no outstanding balance (₹0). Cannot prepare a debt reminder.`);
    err.statusCode = 400;
    err.errorCode = 'NO_OUTSTANDING_BALANCE';
    err.isPublic = true;
    throw err;
  }

  // Prevent duplicate active reminders for the same customer
  const existingActive = await prisma.reminder.findFirst({
    where: {
      customerId: customer.id,
      status: { in: ['DRAFT', 'SCHEDULED', 'READY_TO_SEND'] }
    }
  });
  if (existingActive) {
    const err = new Error(`An active reminder already exists for ${customer.name} (${existingActive.id}).`);
    err.statusCode = 409;
    err.errorCode = 'DUPLICATE_REMINDER';
    err.isPublic = true;
    throw err;
  }

  const targetLang = language || customer.preferredLanguage || 'en';
  const msg = buildMultilingualReminderMessage({
    customerName: customer.name,
    amountPaise: customer.balance,
    language: targetLang
  });

  const dueDate = dueAt ? new Date(dueAt) : null;
  const isFuture = dueDate && dueDate.getTime() > Date.now();
  const hasContactAndConsent = Boolean(customer.normalizedPhoneNumber) && customer.whatsappConsentStatus === 'OPTED_IN';

  let status = 'DRAFT';
  if (isFuture) {
    status = 'SCHEDULED';
  } else if (hasContactAndConsent) {
    status = 'READY_TO_SEND';
  }

  const reminder = await prisma.reminder.create({
    data: {
      customerId: customer.id,
      amountPaise: customer.balance,
      messageText: msg.messageText,
      speechText: msg.speechText,
      language: msg.language,
      status,
      dueAt: dueDate
    }
  });

  return {
    reminder,
    contactStatus: {
      hasPhone: Boolean(customer.normalizedPhoneNumber),
      whatsappConsentStatus: customer.whatsappConsentStatus,
      canGenerateWhatsappLink: hasContactAndConsent
    }
  };
};

const getReminders = async () => {
  return await prisma.reminder.findMany({
    include: { customer: { select: { id: true, name: true, balance: true, whatsappConsentStatus: true } } },
    orderBy: { createdAt: 'desc' }
  });
};

const getDueReminders = async (now = new Date()) => {
  return await prisma.reminder.findMany({
    where: {
      status: { in: ['SCHEDULED', 'READY_TO_SEND'] },
      OR: [{ dueAt: null }, { dueAt: { lte: now } }]
    },
    include: { customer: { select: { id: true, name: true, balance: true, whatsappConsentStatus: true } } },
    orderBy: { dueAt: 'asc' }
  });
};

const getReminderById = async (id) => {
  const reminder = await prisma.reminder.findUnique({
    where: { id },
    include: { customer: { select: { id: true, name: true, balance: true, whatsappConsentStatus: true } } }
  });
  if (!reminder) {
    const err = new Error(`Reminder with ID ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }
  return reminder;
};

const updateReminder = async (id, { messageText, dueAt, language }) => {
  const existing = await prisma.reminder.findUnique({
    where: { id },
    include: { customer: true }
  });
  if (!existing) {
    const err = new Error(`Reminder with ID ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }
  if (existing.status === 'CANCELLED') {
    const err = new Error('Cannot update a cancelled reminder.');
    err.statusCode = 400;
    throw err;
  }

  const data = {};
  if (typeof messageText === 'string' && messageText.trim().length > 0) {
    data.messageText = messageText.trim();
  } else if (language && existing.customer) {
    const regenerated = buildMultilingualReminderMessage({
      customerName: existing.customer.name,
      amountPaise: existing.customer.balance,
      language
    });
    data.language = regenerated.language;
    data.messageText = regenerated.messageText;
    data.speechText = regenerated.speechText;
  }
  if (dueAt !== undefined) {
    data.dueAt = dueAt ? new Date(dueAt) : null;
  }

  return await prisma.reminder.update({
    where: { id },
    data,
    include: { customer: { select: { id: true, name: true, balance: true, phoneNumber: true, whatsappConsentStatus: true } } }
  });
};

const cancelReminder = async (id) => {
  const existing = await prisma.reminder.findUnique({ where: { id } });
  if (!existing) {
    const err = new Error(`Reminder with ID ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }
  if (existing.status === 'CANCELLED') {
    return existing;
  }
  return await prisma.reminder.update({
    where: { id },
    data: { status: 'CANCELLED' }
  });
};

const generateReminderWhatsappLink = async (id) => {
  const reminder = await prisma.reminder.findUnique({
    where: { id },
    include: { customer: true }
  });

  if (!reminder) {
    const err = new Error(`Reminder with ID ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }
  if (reminder.status === 'CANCELLED') {
    const err = new Error('Cannot generate WhatsApp link for a cancelled reminder.');
    err.statusCode = 400;
    throw err;
  }

  const { customer } = reminder;

  if (!customer.normalizedPhoneNumber) {
    const err = new Error(`No phone number saved for ${customer.name}. Please add a phone number first.`);
    err.statusCode = 400;
    err.errorCode = 'PHONE_MISSING';
    err.isPublic = true;
    throw err;
  }

  if (customer.whatsappConsentStatus === 'OPTED_OUT') {
    const err = new Error(`${customer.name} has opted out of WhatsApp reminders.`);
    err.statusCode = 403;
    err.errorCode = 'WHATSAPP_OPTED_OUT';
    err.isPublic = true;
    throw err;
  }

  if (customer.whatsappConsentStatus !== 'OPTED_IN') {
    const err = new Error(`WhatsApp reminder consent is not opted in for ${customer.name} (status: ${customer.whatsappConsentStatus}).`);
    err.statusCode = 403;
    err.errorCode = 'WHATSAPP_CONSENT_REQUIRED';
    err.isPublic = true;
    throw err;
  }

  // Re-fetch fresh balance invariant
  if (customer.balance <= 0) {
    const err = new Error(`${customer.name} has settled their balance (₹0).`);
    err.statusCode = 400;
    err.errorCode = 'NO_OUTSTANDING_BALANCE';
    err.isPublic = true;
    throw err;
  }

  let finalMessage = reminder.messageText;
  if (reminder.amountPaise !== customer.balance) {
    const refreshed = buildMultilingualReminderMessage({
      customerName: customer.name,
      amountPaise: customer.balance,
      language: reminder.language
    });
    finalMessage = refreshed.messageText;
  }

  const whatsappUrl = whatsappService.generateWhatsappClickToChatUrl({
    normalizedPhoneNumber: customer.normalizedPhoneNumber,
    messageText: finalMessage
  });

  const updated = await prisma.reminder.update({
    where: { id },
    data: {
      amountPaise: customer.balance,
      messageText: finalMessage,
      status: 'LINK_GENERATED',
      linkGeneratedAt: new Date(),
      whatsappUrl
    }
  });

  return {
    reminder: updated,
    whatsappUrl,
    status: 'LINK_GENERATED'
  };
};

module.exports = {
  buildMultilingualReminderMessage,
  prepareReminder,
  getReminders,
  getDueReminders,
  getReminderById,
  updateReminder,
  cancelReminder,
  generateReminderWhatsappLink
};

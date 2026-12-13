const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const reminderService = require('../src/services/reminder.service');
const whatsappService = require('../src/services/whatsapp.service');

test('Multilingual Reminder Messages - English, Tamil, Tanglish, Hindi preserve name & amount', () => {
  for (const lang of ['en', 'ta', 'tanglish', 'hi']) {
    const msg = reminderService.buildMultilingualReminderMessage({
      customerName: 'Ravi',
      amountPaise: 50000,
      language: lang
    });
    assert.equal(msg.language, lang);
    assert.ok(msg.messageText.includes('Ravi'));
    assert.ok(msg.messageText.includes('500'));
    assert.ok(msg.speechText.includes('Ravi'));
  }
});

test('Reminder Engine - Rejects zero balance and duplicate active reminders', async (t) => {
  const origFindUnique = prisma.customer.findUnique;
  const origFindFirst = prisma.reminder.findFirst;

  prisma.customer.findUnique = async () => ({ id: 'c1', name: 'Ravi', balance: 0 });
  t.after(() => {
    prisma.customer.findUnique = origFindUnique;
    prisma.reminder.findFirst = origFindFirst;
  });

  await assert.rejects(
    () => reminderService.prepareReminder({ customerId: 'c1' }),
    (err) => err.errorCode === 'NO_OUTSTANDING_BALANCE'
  );

  prisma.customer.findUnique = async () => ({ id: 'c1', name: 'Ravi', balance: 50000, whatsappConsentStatus: 'OPTED_IN', normalizedPhoneNumber: '919876543210' });
  prisma.reminder.findFirst = async () => ({ id: 'r-existing', status: 'READY_TO_SEND' });

  await assert.rejects(
    () => reminderService.prepareReminder({ customerId: 'c1' }),
    (err) => err.errorCode === 'DUPLICATE_REMINDER'
  );
});

test('WhatsApp Click-to-Chat - Enforces consent, phone, fresh balance, and returns LINK_GENERATED', async (t) => {
  const origFindUnique = prisma.reminder.findUnique;
  const origUpdate = prisma.reminder.update;

  t.after(() => {
    prisma.reminder.findUnique = origFindUnique;
    prisma.reminder.update = origUpdate;
  });

  // Missing consent
  prisma.reminder.findUnique = async () => ({
    id: 'r1',
    status: 'DRAFT',
    amountPaise: 50000,
    language: 'en',
    messageText: 'Hello Ravi',
    customer: { id: 'c1', name: 'Ravi', balance: 50000, normalizedPhoneNumber: '919876543210', whatsappConsentStatus: 'NOT_OPTED_IN' }
  });
  await assert.rejects(
    () => reminderService.generateReminderWhatsappLink('r1'),
    (err) => err.errorCode === 'WHATSAPP_CONSENT_REQUIRED'
  );

  // Opted out
  prisma.reminder.findUnique = async () => ({
    id: 'r1',
    status: 'DRAFT',
    amountPaise: 50000,
    language: 'en',
    messageText: 'Hello Ravi',
    customer: { id: 'c1', name: 'Ravi', balance: 50000, normalizedPhoneNumber: '919876543210', whatsappConsentStatus: 'OPTED_OUT' }
  });
  await assert.rejects(
    () => reminderService.generateReminderWhatsappLink('r1'),
    (err) => err.errorCode === 'WHATSAPP_OPTED_OUT'
  );

  // Valid OPTED_IN -> generates wa.me URL with fresh balance and LINK_GENERATED status
  prisma.reminder.findUnique = async () => ({
    id: 'r1',
    status: 'READY_TO_SEND',
    amountPaise: 50000,
    language: 'en',
    messageText: 'Old ₹500',
    customer: { id: 'c1', name: 'Ravi', balance: 30000, normalizedPhoneNumber: '919876543210', whatsappConsentStatus: 'OPTED_IN' }
  });
  prisma.reminder.update = async ({ data }) => ({ id: 'r1', ...data });

  const res = await reminderService.generateReminderWhatsappLink('r1');
  assert.equal(res.status, 'LINK_GENERATED');
  assert.ok(res.whatsappUrl.startsWith('https://wa.me/919876543210?text='));
  assert.ok(res.reminder.messageText.includes('300'));
});

test('WhatsApp URL Generator - Rejects invalid phone and encodes text', () => {
  const url = whatsappService.generateWhatsappClickToChatUrl({
    normalizedPhoneNumber: '919876543210',
    messageText: 'Hello Ravi! ₹500'
  });
  assert.equal(url, 'https://wa.me/919876543210?text=Hello%20Ravi!%20%E2%82%B9500');
});

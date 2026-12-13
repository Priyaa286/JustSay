const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const customerService = require('../src/services/customer.service');
const ledgerService = require('../src/services/ledger.service');
const contactService = require('../src/services/contact.service');
const reminderService = require('../src/services/reminder.service');

test('Real SQLite/Prisma Integration - Full Customer, Ledger, Contact, Consent & Reminder Lifecycle', async (t) => {
  const uniqueSuffix = Date.now();
  const createdCustomerIds = [];

  t.after(async () => {
    if (createdCustomerIds.length > 0) {
      await prisma.customer.deleteMany({
        where: { id: { in: createdCustomerIds } }
      });
    }
    await prisma.$disconnect();
  });

  // 1. Create customer without phone number
  const customer = await customerService.createCustomer({
    name: `Phase4Test_${uniqueSuffix}`,
    nickname: `P4_${uniqueSuffix}`
  });
  createdCustomerIds.push(customer.id);
  assert.equal(customer.balance, 0);
  assert.equal(customer.whatsappConsentStatus, 'NOT_PROVIDED');

  // 2. Create PENDING credit transaction (₹500) -> balance must remain 0
  const pendingCredit = await ledgerService.createTransaction({
    customerId: customer.id,
    item: 'rice bag',
    quantity: 1,
    amount: 500,
    type: 'CREDIT',
    transcript: '500 rupees rice bag credit'
  });
  assert.equal(pendingCredit.status, 'PENDING');
  let bal = await ledgerService.getCustomerBalance(customer.id);
  assert.equal(bal.balancePaise, 0);

  // 3. Confirm credit -> balance becomes 50000 paise (₹500)
  const confirmed1 = await ledgerService.confirmTransaction(pendingCredit.id);
  assert.equal(confirmed1.alreadyConfirmed, false);
  assert.equal(confirmed1.customer.balance, 50000);

  // 4. Repeat confirmation -> idempotent, balance stays 50000
  const confirmed2 = await ledgerService.confirmTransaction(pendingCredit.id);
  assert.equal(confirmed2.alreadyConfirmed, true);
  bal = await ledgerService.getCustomerBalance(customer.id);
  assert.equal(bal.balancePaise, 50000);

  // 5. Cancel a PENDING transaction -> balance unaffected
  const pendingToCancel = await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 200,
    type: 'CREDIT'
  });
  const cancelled = await ledgerService.cancelTransaction(pendingToCancel.id);
  assert.equal(cancelled.cancelled, true);
  bal = await ledgerService.getCustomerBalance(customer.id);
  assert.equal(bal.balancePaise, 50000);

  // 6. Partial payment (₹200) -> remaining balance 30000 paise (₹300)
  const pendingPayment = await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 200,
    type: 'PAYMENT'
  });
  await ledgerService.confirmTransaction(pendingPayment.id);
  bal = await ledgerService.getCustomerBalance(customer.id);
  assert.equal(bal.balancePaise, 30000);

  // 7. Save optional contact & explicit WhatsApp consent
  const phone = `98${String(uniqueSuffix).slice(-8)}`;
  const contact = await contactService.updateCustomerContact(customer.id, {
    phoneNumber: phone,
    whatsappConsentStatus: 'OPTED_IN',
    whatsappConsentSource: 'PHASE4_DB_TEST'
  });
  assert.equal(contact.normalizedPhoneNumber, `91${phone}`);
  assert.equal(contact.whatsappConsentStatus, 'OPTED_IN');

  // 8. Prepare reminder & generate WhatsApp Click-to-Chat link (LINK_GENERATED, never SENT)
  const prepared = await reminderService.prepareReminder({ customerId: customer.id, language: 'en' });
  assert.equal(prepared.reminder.amountPaise, 30000);

  const linkRes = await reminderService.generateReminderWhatsappLink(prepared.reminder.id);
  assert.equal(linkRes.status, 'LINK_GENERATED');
  assert.ok(linkRes.whatsappUrl.startsWith(`https://wa.me/91${phone}?text=`));

  // 9. Opt-out blocks link generation
  await contactService.updateCustomerContact(customer.id, { whatsappConsentStatus: 'OPTED_OUT' });
  await assert.rejects(
    () => reminderService.generateReminderWhatsappLink(prepared.reminder.id),
    (err) => err.errorCode === 'WHATSAPP_OPTED_OUT'
  );

  // 10. Zero-balance customer cannot receive reminders
  const settlePayment = await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 300,
    type: 'PAYMENT'
  });
  await ledgerService.confirmTransaction(settlePayment.id);
  await assert.rejects(
    () => reminderService.prepareReminder({ customerId: customer.id }),
    (err) => err.errorCode === 'NO_OUTSTANDING_BALANCE'
  );
});

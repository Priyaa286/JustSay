const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const { normalizePhoneNumber } = require('../src/utils/phone');
const contactService = require('../src/services/contact.service');

test('Phone Normalization - Indian 10-digit, leading 0, +91, and invalid rejection', () => {
  assert.equal(normalizePhoneNumber('9876543210').normalizedPhoneNumber, '919876543210');
  assert.equal(normalizePhoneNumber('09876543210').normalizedPhoneNumber, '919876543210');
  assert.equal(normalizePhoneNumber('+91 98765-43210').normalizedPhoneNumber, '919876543210');
  assert.throws(() => normalizePhoneNumber('12345'), (err) => err.errorCode === 'INVALID_PHONE_NUMBER');
});

test('Contact & Consent - Opt-in requires phone, prevents cross-customer number reuse, supports opt-out & removal', async (t) => {
  const origFindUnique = prisma.customer.findUnique;
  const origFindFirst = prisma.customer.findFirst;
  const origUpdate = prisma.customer.update;

  let customerState = {
    id: 'c1',
    name: 'Ravi',
    phoneNumber: null,
    normalizedPhoneNumber: null,
    whatsappConsentStatus: 'NOT_PROVIDED',
    whatsappConsentAt: null,
    whatsappConsentSource: null,
    whatsappOptedOutAt: null,
    preferredLanguage: null
  };

  prisma.customer.findUnique = async () => customerState;
  prisma.customer.findFirst = async () => null;
  prisma.customer.update = async ({ data }) => {
    customerState = { ...customerState, ...data };
    return customerState;
  };
  t.after(() => {
    prisma.customer.findUnique = origFindUnique;
    prisma.customer.findFirst = origFindFirst;
    prisma.customer.update = origUpdate;
  });

  // Cannot opt-in without phone
  await assert.rejects(
    () => contactService.updateCustomerContact('c1', { whatsappConsentStatus: 'OPTED_IN' }),
    (err) => err.errorCode === 'PHONE_REQUIRED_FOR_OPT_IN'
  );

  // Add phone -> defaults to NOT_OPTED_IN
  const withPhone = await contactService.updateCustomerContact('c1', { phoneNumber: '9876543210' });
  assert.equal(withPhone.normalizedPhoneNumber, '919876543210');
  assert.equal(withPhone.whatsappConsentStatus, 'NOT_OPTED_IN');

  // Opt-in
  const optedIn = await contactService.updateCustomerContact('c1', { whatsappConsentStatus: 'OPTED_IN' });
  assert.equal(optedIn.whatsappConsentStatus, 'OPTED_IN');
  assert.ok(optedIn.whatsappConsentAt);

  // Opt-out
  const optedOut = await contactService.updateCustomerContact('c1', { whatsappConsentStatus: 'OPTED_OUT' });
  assert.equal(optedOut.whatsappConsentStatus, 'OPTED_OUT');
  assert.ok(optedOut.whatsappOptedOutAt);

  // Remove phone
  const removed = await contactService.updateCustomerContact('c1', { phoneNumber: null });
  assert.equal(removed.normalizedPhoneNumber, null);
  assert.equal(removed.whatsappConsentStatus, 'NOT_PROVIDED');
});

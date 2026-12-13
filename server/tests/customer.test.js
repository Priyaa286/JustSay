const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const customerService = require('../src/services/customer.service');

const mockCustomers = [
  { id: 'c1', name: 'Ravi', nickname: 'Tea Ravi', balance: 5000 },
  { id: 'c2', name: 'Kumar', nickname: 'Auto Kumar', balance: 0 },
  { id: 'c3', name: 'Suresh', nickname: null, balance: 10000 },
  { id: 'c4', name: 'Anand', nickname: 'Anna', balance: 0 },
  { id: 'c5', name: 'Ananth', nickname: null, balance: 0 }
];

test('Customer Resolution - Exact match (case-insensitive & whitespace)', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => mockCustomers;
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  const customer = await customerService.resolveCustomerByName('  ravi  ');
  assert.equal(customer.id, 'c1');
});

test('Customer Resolution - Nickname match', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => mockCustomers;
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  const customer = await customerService.resolveCustomerByName('tea ravi');
  assert.equal(customer.id, 'c1');
});

test('Customer Resolution - Conservative fuzzy match (Raavi -> Ravi, Kumaar -> Kumar)', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => mockCustomers;
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  const ravi = await customerService.resolveCustomerByName('Raavi');
  assert.equal(ravi.id, 'c1');

  const kumar = await customerService.resolveCustomerByName('Kumaar');
  assert.equal(kumar.id, 'c2');
});

test('Customer Resolution - Ambiguous fuzzy match throws CUSTOMER_AMBIGUOUS (409)', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => mockCustomers;
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  await assert.rejects(
    () => customerService.resolveCustomerByName('Anandh'),
    (err) => err.code === 'CUSTOMER_AMBIGUOUS' && err.statusCode === 409
  );
});

test('Customer Resolution - Unknown customer throws CUSTOMER_NOT_FOUND (404)', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => mockCustomers;
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  await assert.rejects(
    () => customerService.resolveCustomerByName('Murugan'),
    (err) => err.code === 'CUSTOMER_NOT_FOUND' && err.statusCode === 404
  );
});

test('Customer Resolution - resolveCustomerCandidates returns MULTIPLE_MATCHES with masked phone for partial/duplicate names', async (t) => {
  const originalFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [
    { id: 'c1', name: 'Ravi', nickname: null, phoneNumber: '9876512345', normalizedPhoneNumber: '919876512345', balance: 65000 },
    { id: 'c2', name: 'S. Ravi', nickname: null, phoneNumber: '9876567890', normalizedPhoneNumber: '919876567890', balance: 30000 },
    { id: 'c3', name: 'Ravi Kumar', nickname: null, phoneNumber: '9876545678', normalizedPhoneNumber: '919876545678', balance: 0 }
  ];
  t.after(() => { prisma.customer.findMany = originalFindMany; });

  // Exact match on "Ravi" still uniquely resolves c1
  const exact = await customerService.resolveCustomerCandidates('Ravi');
  assert.equal(exact.status, 'EXISTING_CUSTOMER');
  assert.equal(exact.customer.id, 'c1');

  // Partial/duplicate "Rav" matches all 3 -> MULTIPLE_MATCHES with maskedPhone
  const multi = await customerService.resolveCustomerCandidates('Rav');
  assert.equal(multi.status, 'MULTIPLE_MATCHES');
  assert.equal(multi.candidates.length, 3);
  assert.equal(multi.candidates[0].maskedPhone, '******2345');

  // Missing name -> NEEDS_CLARIFICATION
  const missing = await customerService.resolveCustomerCandidates('   ');
  assert.equal(missing.status, 'NEEDS_CLARIFICATION');
});

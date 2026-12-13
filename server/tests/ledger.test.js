const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const ledgerService = require('../src/services/ledger.service');

test('Ledger - createTransaction creates PENDING without modifying balance', async (t) => {
  const origFindUnique = prisma.customer.findUnique;
  const origCreate = prisma.transaction.create;
  let createdData = null;

  prisma.customer.findUnique = async () => ({ id: 'c1', name: 'Ravi', balance: 5000 });
  prisma.transaction.create = async ({ data }) => {
    createdData = data;
    return { id: 'tx1', ...data };
  };
  t.after(() => {
    prisma.customer.findUnique = origFindUnique;
    prisma.transaction.create = origCreate;
  });

  const tx = await ledgerService.createTransaction({
    customerId: 'c1',
    item: 'paal packet',
    quantity: 1,
    amount: 50,
    type: 'CREDIT',
    transcript: 'Ravi ku 50 rupees paal packet'
  });

  assert.equal(tx.status, 'PENDING');
  assert.equal(tx.confirmed, false);
  assert.equal(createdData.amount, 5000); // 50 INR -> 5000 paise
});

test('Ledger - confirmTransaction atomically updates balance and is idempotent', async (t) => {
  const origTx = prisma.$transaction;
  let customerBalance = 5000;
  let txRecord = { id: 'tx1', customerId: 'c1', amount: 5000, type: 'CREDIT', status: 'PENDING', confirmed: false };

  prisma.$transaction = async (fn) => {
    const txProxy = {
      transaction: {
        findUnique: async () => txRecord,
        update: async ({ data }) => {
          txRecord = { ...txRecord, ...data };
          return txRecord;
        }
      },
      customer: {
        findUnique: async () => ({ id: 'c1', name: 'Ravi', balance: customerBalance }),
        update: async ({ data }) => {
          customerBalance += data.balance.increment;
          return { id: 'c1', name: 'Ravi', balance: customerBalance };
        }
      }
    };
    return await fn(txProxy);
  };
  t.after(() => { prisma.$transaction = origTx; });

  const first = await ledgerService.confirmTransaction('tx1');
  assert.equal(first.alreadyConfirmed, false);
  assert.equal(first.transaction.status, 'CONFIRMED');
  assert.equal(first.customer.balance, 10000);

  // Repeated confirmation must be idempotent and NOT double-increment balance
  const second = await ledgerService.confirmTransaction('tx1');
  assert.equal(second.alreadyConfirmed, true);
  assert.equal(customerBalance, 10000);
});

test('Ledger - cancelTransaction transitions PENDING -> CANCELLED and rejects CONFIRMED -> CANCELLED', async (t) => {
  const origTx = prisma.$transaction;
  let txRecord = { id: 'tx2', customerId: 'c1', amount: 2000, type: 'PAYMENT', status: 'PENDING', confirmed: false };

  prisma.$transaction = async (fn) => {
    const txProxy = {
      transaction: {
        findUnique: async () => txRecord,
        update: async ({ data }) => {
          txRecord = { ...txRecord, ...data };
          return txRecord;
        }
      }
    };
    return await fn(txProxy);
  };
  t.after(() => { prisma.$transaction = origTx; });

  const res = await ledgerService.cancelTransaction('tx2');
  assert.equal(res.cancelled, true);
  assert.equal(txRecord.status, 'CANCELLED');

  // Cannot cancel a confirmed transaction
  txRecord.status = 'CONFIRMED';
  txRecord.confirmed = true;
  await assert.rejects(
    () => ledgerService.cancelTransaction('tx2'),
    (err) => err.statusCode === 400
  );
});

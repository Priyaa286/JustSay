const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../src/config/prisma');
const ledgerService = require('../src/services/ledger.service');
const notificationService = require('../src/services/notification.service');

test('Notification - formatPaise and buildNotificationMessage for CREDIT & PAYMENT', () => {
  assert.equal(notificationService.formatPaise(50000), '₹500.00');
  const creditMsg = notificationService.buildNotificationMessage({
    customerName: 'Ravi',
    type: 'CREDIT',
    amountPaise: 30000,
    previousBalancePaise: 50000,
    newBalancePaise: 80000,
    transactionId: '123456-abc'
  });
  assert.ok(creditMsg.includes('JUSTSAY – Ravi'));
  assert.ok(creditMsg.includes('Previous due: ₹500.00'));
  assert.ok(creditMsg.includes('New credit: +₹300.00'));
  assert.ok(creditMsg.includes('Total pending: ₹800.00'));

  const paymentMsg = notificationService.buildNotificationMessage({
    customerName: 'Ravi',
    type: 'PAYMENT',
    amountPaise: 20000,
    previousBalancePaise: 80000,
    newBalancePaise: 60000,
    transactionId: '999999-xyz'
  });
  assert.ok(paymentMsg.includes('Payment received: -₹200.00'));
  assert.ok(paymentMsg.includes('Remaining due: ₹600.00'));
});

test('Notification - Real SQLite/Prisma lifecycle: CREDIT, PAYMENT, idempotent confirm, cancel, and null phone', async (t) => {
  const unique = Date.now();
  const customer = await prisma.customer.create({
    data: { name: `NotifTest_${unique}`, balance: 0 }
  });
  t.after(async () => {
    await prisma.customer.deleteMany({ where: { id: customer.id } });
    await prisma.$disconnect();
  });

  // 1. PENDING CREDIT -> no notification
  const pendingTx = await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 500,
    type: 'CREDIT'
  });
  let notifs = await notificationService.getCustomerNotifications(customer.id);
  assert.equal(notifs.length, 0);

  // 2. Confirm CREDIT -> 1 SIMULATED notification with null phoneNumber
  await ledgerService.confirmTransaction(pendingTx.id);
  notifs = await notificationService.getCustomerNotifications(customer.id);
  assert.equal(notifs.length, 1);
  assert.equal(notifs[0].type, 'CREDIT');
  assert.equal(notifs[0].amountPaise, 50000);
  assert.equal(notifs[0].previousBalancePaise, 0);
  assert.equal(notifs[0].newBalancePaise, 50000);
  assert.equal(notifs[0].phoneNumber, null);
  assert.equal(notifs[0].status, 'SIMULATED');
  assert.equal(notifs[0].provider, 'MOCK');

  // 3. Repeated confirm -> no duplicate notification
  await ledgerService.confirmTransaction(pendingTx.id);
  notifs = await notificationService.getCustomerNotifications(customer.id);
  assert.equal(notifs.length, 1);

  // 4. Cancel PENDING -> no notification
  const cancelTx = await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 100,
    type: 'CREDIT'
  });
  await ledgerService.cancelTransaction(cancelTx.id);
  notifs = await notificationService.getCustomerNotifications(customer.id);
  assert.equal(notifs.length, 1);

  // 5. Directly create confirmed PAYMENT -> 2nd notification
  await ledgerService.createTransaction({
    customerId: customer.id,
    amount: 200,
    type: 'PAYMENT',
    confirmed: true
  });
  notifs = await notificationService.getCustomerNotifications(customer.id);
  assert.equal(notifs.length, 2);
  assert.equal(notifs[0].type, 'PAYMENT');
  assert.equal(notifs[0].previousBalancePaise, 50000);
  assert.equal(notifs[0].newBalancePaise, 30000);
});

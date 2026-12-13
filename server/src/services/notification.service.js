const prisma = require('../config/prisma');

const formatPaise = (paise) => {
  const rupees = (paise || 0) / 100;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatRef = (transactionId) => {
  const clean = String(transactionId || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return `JST${clean || '000000'}`;
};

const buildNotificationMessage = ({ customerName, type, amountPaise, previousBalancePaise, newBalancePaise, transactionId }) => {
  const ref = formatRef(transactionId);
  if (type === 'PAYMENT') {
    return [
      `JUSTSAY – ${customerName}`,
      '',
      `Previous due: ${formatPaise(previousBalancePaise)}`,
      `Payment received: -${formatPaise(amountPaise)}`,
      `Remaining due: ${formatPaise(newBalancePaise)}`,
      `Ref: ${ref}`
    ].join('\n');
  }

  return [
    `JUSTSAY – ${customerName}`,
    '',
    `Previous due: ${formatPaise(previousBalancePaise)}`,
    `New credit: +${formatPaise(amountPaise)}`,
    `Total pending: ${formatPaise(newBalancePaise)}`,
    `Ref: ${ref}`
  ].join('\n');
};

/**
 * Atomically creates a SIMULATED SMS notification inside an existing Prisma transaction.
 */
const createTransactionNotification = async (txClient, { transaction, customer, previousBalancePaise, newBalancePaise }) => {
  if (!txClient || !txClient.notification || typeof txClient.notification.create !== 'function') {
    return null;
  }

  const messageText = buildNotificationMessage({
    customerName: customer.name,
    type: transaction.type,
    amountPaise: transaction.amount,
    previousBalancePaise,
    newBalancePaise,
    transactionId: transaction.id
  });

  return await txClient.notification.create({
    data: {
      transactionId: transaction.id,
      customerId: customer.id,
      phoneNumber: customer.normalizedPhoneNumber || customer.phoneNumber || null,
      type: transaction.type,
      amountPaise: transaction.amount,
      previousBalancePaise,
      newBalancePaise,
      messageText,
      status: 'SIMULATED',
      provider: 'MOCK'
    }
  });
};

const getAllNotifications = async () => {
  return await prisma.notification.findMany({
    include: {
      customer: {
        select: { id: true, name: true, phoneNumber: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
};

const getCustomerNotifications = async (customerId) => {
  return await prisma.notification.findMany({
    where: { customerId },
    include: {
      customer: {
        select: { id: true, name: true, phoneNumber: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
};

const getNotificationById = async (id) => {
  const notification = await prisma.notification.findUnique({
    where: { id },
    include: {
      customer: {
        select: { id: true, name: true, phoneNumber: true }
      }
    }
  });
  if (!notification) {
    const err = new Error(`Notification with ID ${id} not found.`);
    err.statusCode = 404;
    throw err;
  }
  return notification;
};

module.exports = {
  formatPaise,
  buildNotificationMessage,
  createTransactionNotification,
  getAllNotifications,
  getCustomerNotifications,
  getNotificationById
};

const prisma = require('../config/prisma');

const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;

/** Polite message the shopkeeper can review and share. */
const buildMessage = (name, balancePaise) =>
  `Vanakkam ${name}, your pending balance at our shop is ${rupees(balancePaise)}. ` +
  'Please pay when convenient. Nandri!';

const createReminder = async (customer, dueInDays = 0) => {
  const dueDate = new Date(Date.now() + dueInDays * 24 * 60 * 60 * 1000);
  const message = buildMessage(customer.name, customer.balance);
  // One open reminder per customer: asking again updates it.
  const open = await prisma.reminder.findFirst({ where: { customerId: customer.id, done: false } });
  if (open) {
    return prisma.reminder.update({ where: { id: open.id }, data: { dueDate, message } });
  }
  return prisma.reminder.create({ data: { customerId: customer.id, dueDate, message } });
};

/** Open reminders, with the message rebuilt from today's balance. */
const listOpenReminders = async () => {
  const reminders = await prisma.reminder.findMany({
    where: { done: false },
    include: { customer: true },
    orderBy: { dueDate: 'asc' }
  });
  return reminders.map((reminder) => ({
    id: reminder.id,
    customerId: reminder.customerId,
    customerName: reminder.customer.name,
    balancePaise: reminder.customer.balance,
    dueDate: reminder.dueDate,
    message: reminder.customer.balance > 0
      ? buildMessage(reminder.customer.name, reminder.customer.balance)
      : `${reminder.customer.name} has no pending balance now.`
  }));
};

const completeReminder = async (id) => {
  const { count } = await prisma.reminder.updateMany({ where: { id }, data: { done: true } });
  return count > 0;
};

module.exports = { buildMessage, createReminder, listOpenReminders, completeReminder, rupees };

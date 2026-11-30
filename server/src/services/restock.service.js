const prisma = require('../config/prisma');

const listOpenItems = () =>
  prisma.restockItem.findMany({ where: { done: false }, orderBy: { createdAt: 'asc' } });

/** Adds a product to the restock list, or updates its quantity if already there. */
const addItem = async (name, quantity = null) => {
  const open = await listOpenItems();
  const existing = open.find((item) => item.name === name.toLowerCase());
  if (existing) {
    return prisma.restockItem.update({
      where: { id: existing.id },
      data: { quantity: quantity || existing.quantity }
    });
  }
  return prisma.restockItem.create({ data: { name: name.toLowerCase(), quantity } });
};

const completeItem = async (id) => {
  const { count } = await prisma.restockItem.updateMany({ where: { id }, data: { done: true } });
  return count > 0;
};

/** Marks the open item matching a spoken name as received. */
const completeByName = async (name) => {
  const open = await listOpenItems();
  const match = open.find((item) => item.name === name.toLowerCase());
  if (!match) return null;
  await completeItem(match.id);
  return match;
};

module.exports = { listOpenItems, addItem, completeItem, completeByName };

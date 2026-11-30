const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Sample shop data (rupees) so the app has something to show on first start.
// Set SEED_DEMO_DATA=false to start every customer at zero.
const withDemoData = process.env.SEED_DEMO_DATA !== 'false';

const initialCustomers = [
  { name: 'Ravi', entries: [['CREDIT', 500, 'rice'], ['PAYMENT', 50, null]] },
  { name: 'Mani', entries: [['CREDIT', 120, 'milk packet']] },
  { name: 'Suresh', entries: [] },
  { name: 'Lakshmi', entries: [['CREDIT', 260, 'oil']] },
  { name: 'Kumar', entries: [] }
];

async function main() {
  // Seed only an empty database, so restarts never change the shop's records.
  if (await prisma.customer.count()) {
    console.log('🌱 Database already has customers. Nothing to seed.');
    return;
  }

  for (const { name, entries } of initialCustomers) {
    const rows = (withDemoData ? entries : []).map(([type, rupees, item]) => ({
      type,
      item,
      amount: rupees * 100,
      transcript: 'Sample entry',
      status: 'CONFIRMED',
      confirmed: true
    }));
    const balance = rows.reduce((sum, row) => sum + (row.type === 'CREDIT' ? row.amount : -row.amount), 0);
    await prisma.customer.create({ data: { name, balance, transactions: { create: rows } } });
  }

  console.log('🌱 Seeding complete.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

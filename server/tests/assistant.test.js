const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const prisma = require('../src/config/prisma');
const app = require('../src/app');
const aiService = require('../src/services/ai.service');
const assistantService = require('../src/services/assistant.service');

const startServer = () => new Promise((resolve) => {
  const server = http.createServer(app);
  server.listen(0, () => resolve(server));
});

test('Assistant Engine - Total outstanding & top customer dues', async (t) => {
  const origFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [
    { id: 'c1', name: 'Ravi', nickname: null, balance: 250000 },
    { id: 'c2', name: 'Kumar', nickname: null, balance: 180000 }
  ];
  t.after(() => { prisma.customer.findMany = origFindMany; });

  const totalRes = await assistantService.executeAssistantQuery({ intent: 'TOTAL_OUTSTANDING', detectedLanguage: 'en' });
  assert.equal(totalRes.summary.totalOutstandingPaise, 430000);
  assert.equal(totalRes.summary.customerCount, 2);
  assert.ok(totalRes.answerText.includes('4,300'));
  assert.ok(totalRes.speechText.includes('4,300 rupees'));

  const topRes = await assistantService.executeAssistantQuery({ intent: 'TOP_CUSTOMER_DUES', detectedLanguage: 'en' });
  assert.ok(topRes.answerText.includes('Ravi'));
  assert.ok(topRes.answerText.includes('Kumar'));
});

test('Assistant Engine - Empty ledger handling', async (t) => {
  const origFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [];
  t.after(() => { prisma.customer.findMany = origFindMany; });

  const res = await assistantService.executeAssistantQuery({ intent: 'TOTAL_OUTSTANDING', detectedLanguage: 'en' });
  assert.equal(res.summary.totalOutstandingPaise, 0);
  assert.equal(res.summary.customerCount, 0);
});

test('Assistant Engine - Customer balance, unknown & ambiguous customer', async (t) => {
  const origFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [
    { id: 'c1', name: 'Ravi', nickname: null, balance: 5000 },
    { id: 'c2', name: 'Anand', nickname: null, balance: 1000 },
    { id: 'c3', name: 'Ananth', nickname: null, balance: 2000 }
  ];
  t.after(() => { prisma.customer.findMany = origFindMany; });

  const ok = await assistantService.executeAssistantQuery({ intent: 'CUSTOMER_BALANCE', customerName: 'Ravi' });
  assert.equal(ok.summary.balancePaise, 5000);

  const unknown = await assistantService.executeAssistantQuery({ intent: 'CUSTOMER_BALANCE', customerName: 'Murugan' });
  assert.equal(unknown.summary.customerNotFound, true);

  const ambiguous = await assistantService.executeAssistantQuery({ intent: 'CUSTOMER_BALANCE', customerName: 'Anandh' });
  assert.equal(ambiguous.summary.needsClarification, true);
});

test('Assistant Engine - Collections & Day-end summary exclude PENDING/CANCELLED and mark untracked modules', async (t) => {
  const origTxFindMany = prisma.transaction.findMany;
  const origCustFindMany = prisma.customer.findMany;

  prisma.transaction.findMany = async ({ where }) => {
    assert.equal(where.status, 'CONFIRMED');
    return [
      { id: 't1', type: 'CREDIT', amount: 10000, status: 'CONFIRMED' },
      { id: 't2', type: 'PAYMENT', amount: 4000, status: 'CONFIRMED' }
    ];
  };
  prisma.customer.findMany = async () => [{ id: 'c1', name: 'Ravi', balance: 6000 }];
  t.after(() => {
    prisma.transaction.findMany = origTxFindMany;
    prisma.customer.findMany = origCustFindMany;
  });

  const summary = await assistantService.executeAssistantQuery({ intent: 'DAY_END_SUMMARY', timeframe: 'TODAY' });
  assert.equal(summary.summary.creditAddedPaise, 10000);
  assert.equal(summary.summary.paymentsCollectedPaise, 4000);
  assert.equal(summary.summary.netChangePaise, 6000);
  assert.equal(summary.summary.totalOutstandingPaise, 6000);
  assert.equal(summary.summary.cashSales, 'UNAVAILABLE_NOT_TRACKED');
  assert.equal(summary.summary.expenses, 'UNAVAILABLE_NOT_TRACKED');
  assert.equal(summary.summary.inventory, 'UNAVAILABLE_NOT_TRACKED');
});

test('Assistant Engine - IST Date boundary calculation', () => {
  // 2026-12-10 18:30:00 UTC = 2026-12-11 00:00:00 IST
  const now = new Date('2026-12-10T18:30:00.000Z');
  const range = assistantService.getTimeframeRange('TODAY', now);
  assert.equal(range.gte.toISOString(), '2026-12-10T18:30:00.000Z');
});

test('Assistant API - POST /api/assistant/ask validates empty question and returns structured response', async (t) => {
  const origParse = aiService.parseAssistantIntent;
  const origFindMany = prisma.customer.findMany;

  aiService.parseAssistantIntent = async () => ({
    intent: 'UNSUPPORTED',
    customerName: null,
    timeframe: 'TODAY',
    transactionTypeFilter: 'ALL',
    limit: null,
    detectedLanguage: 'en',
    confidence: 0.9
  });
  prisma.customer.findMany = async () => [];
  t.after(() => {
    aiService.parseAssistantIntent = origParse;
    prisma.customer.findMany = origFindMany;
  });

  const server = await startServer();
  t.after(() => server.close());
  const { port } = server.address();

  const badRes = await fetch(`http://localhost:${port}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: '   ' })
  });
  assert.equal(badRes.status, 400);

  const okRes = await fetch(`http://localhost:${port}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'What were my cash sales today?' })
  });
  const json = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.intent, 'UNSUPPORTED');
  assert.ok(json.data.answerText);
  assert.ok(json.data.speechText);
});

test('Assistant Engine - Tamil and Tanglish customer-balance responses use DB balance', async (t) => {
  const origFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [{ id: 'c-priya', name: 'Priya', nickname: null, balance: 25000 }];
  t.after(() => { prisma.customer.findMany = origFindMany; });

  const taRes = await assistantService.executeAssistantQuery({
    intent: 'CUSTOMER_BALANCE',
    customerName: 'Priya',
    detectedLanguage: 'ta'
  });
  assert.equal(taRes.intent, 'CUSTOMER_BALANCE');
  assert.equal(taRes.summary.balancePaise, 25000);
  assert.ok(taRes.answerText.includes('Priya'));
  assert.ok(taRes.answerText.includes('250'));

  const tanglishRes = await assistantService.executeAssistantQuery({
    intent: 'CUSTOMER_BALANCE',
    customerName: 'Priya',
    detectedLanguage: 'tanglish'
  });
  assert.equal(tanglishRes.summary.balancePaise, 25000);
  assert.ok(tanglishRes.answerText.includes('paaki tharanum'));
});

test('Assistant Engine - Telugu customer-balance response uses DB balance', async (t) => {
  const origFindMany = prisma.customer.findMany;
  prisma.customer.findMany = async () => [{ id: 'c-ravi', name: 'Ravi', nickname: null, balance: 50000 }];
  t.after(() => { prisma.customer.findMany = origFindMany; });

  const teRes = await assistantService.executeAssistantQuery({
    intent: 'CUSTOMER_BALANCE',
    customerName: 'Ravi',
    detectedLanguage: 'te'
  });
  assert.equal(teRes.intent, 'CUSTOMER_BALANCE');
  assert.equal(teRes.summary.balancePaise, 50000);
  assert.ok(teRes.answerText.includes('Ravi'));
  assert.ok(teRes.answerText.includes('500'));
  assert.ok(teRes.answerText.includes('బాకీ ఉన్నారు'));
});

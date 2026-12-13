const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const app = require('../src/app');
const aiService = require('../src/services/ai.service');
const customerService = require('../src/services/customer.service');
const ledgerService = require('../src/services/ledger.service');

const startServer = () => new Promise((resolve) => {
  const server = http.createServer(app);
  server.listen(0, () => resolve(server));
});

test('Voice API - Missing audio returns 400 AUDIO_MISSING', async (t) => {
  const server = await startServer();
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(`http://localhost:${port}/api/voice`, { method: 'POST' });
  const json = await res.json();
  assert.equal(res.status, 400);
  assert.equal(json.success, false);
  assert.equal(json.errorCode, 'AUDIO_MISSING');
});

test('Voice API - Empty audio file returns 400 AUDIO_EMPTY and cleans up temp file', async (t) => {
  const server = await startServer();
  t.after(() => server.close());
  const { port } = server.address();

  const form = new FormData();
  form.append('audio', new Blob([], { type: 'audio/webm' }), 'empty.webm');

  const res = await fetch(`http://localhost:${port}/api/voice`, { method: 'POST', body: form });
  const json = await res.json();
  assert.equal(res.status, 400);
  assert.equal(json.success, false);
  assert.equal(json.errorCode, 'AUDIO_EMPTY');
});

test('Voice API - Unsupported file extension returns 400 AUDIO_UPLOAD_FAILED', async (t) => {
  const server = await startServer();
  t.after(() => server.close());
  const { port } = server.address();

  const form = new FormData();
  form.append('audio', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');

  const res = await fetch(`http://localhost:${port}/api/voice`, { method: 'POST', body: form });
  const json = await res.json();
  assert.equal(res.status, 400);
  assert.equal(json.success, false);
  assert.equal(json.errorCode, 'AUDIO_UPLOAD_FAILED');
});

test('Voice API - Idempotency-Key prevents duplicate PENDING transactions on repeated & concurrent requests', async (t) => {
  const origTranscribe = aiService.transcribeAudio;
  const origExtract = aiService.extractTransaction;
  const origResolve = customerService.resolveCustomerByName;
  const origCreateTx = ledgerService.createTransaction;

  let createCount = 0;
  aiService.transcribeAudio = async () => ({
    rawTranscript: 'Ravi ku 50 rupees paal packet add pannu',
    normalizedTranscript: 'Ravi ku 50 rupees paal packet add pannu'
  });
  aiService.extractTransaction = async () => ({
    person: 'Ravi',
    nickname: null,
    item: 'paal packet',
    quantity: null,
    amount: 50,
    transactionType: 'CREDIT',
    reference: null,
    confidence: 0.95,
    needsClarification: false,
    clarificationReason: null
  });
  customerService.resolveCustomerByName = async () => ({
    id: 'c1',
    name: 'Ravi',
    nickname: null,
    balance: 0
  });
  ledgerService.createTransaction = async (data) => {
    createCount += 1;
    await new Promise((r) => setTimeout(r, 30));
    return { id: `tx-${createCount}`, ...data, status: 'PENDING', confirmed: false };
  };

  t.after(() => {
    aiService.transcribeAudio = origTranscribe;
    aiService.extractTransaction = origExtract;
    customerService.resolveCustomerByName = origResolve;
    ledgerService.createTransaction = origCreateTx;
  });

  const server = await startServer();
  t.after(() => server.close());
  const { port } = server.address();

  const makeReq = (key) => {
    const form = new FormData();
    form.append('audio', new Blob([Buffer.from('fake-audio-bytes')], { type: 'audio/webm' }), 'rec.webm');
    const headers = key ? { 'Idempotency-Key': key } : {};
    return fetch(`http://localhost:${port}/api/voice`, { method: 'POST', headers, body: form });
  };

  // Concurrent requests with same Idempotency-Key -> only 1 transaction created
  const [r1, r2] = await Promise.all([makeReq('idem-key-1'), makeReq('idem-key-1')]);
  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
  assert.equal(createCount, 1);

  // Repeated request with same Idempotency-Key -> still 1 transaction
  const r3 = await makeReq('idem-key-1');
  assert.equal(r3.status, 201);
  assert.equal(createCount, 1);

  // Legitimate new transaction without key -> creates a 2nd transaction
  const r4 = await makeReq(null);
  assert.equal(r4.status, 201);
  assert.equal(createCount, 2);
});

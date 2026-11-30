const { test } = require('node:test');
const assert = require('node:assert/strict');
const { detectIntent, parseRestockItem, parseDueInDays } = require('../src/services/intent.service');
const { extractTransaction, correctDraft } = require('../src/services/rules.service');

const customers = [{ name: 'Ravi' }, { name: 'Mani' }, { name: 'Suresh' }];

test('recognises each kind of command', () => {
  const cases = {
    'Ravi ku 50 rupees paal packet add pannu': 'TRANSACTION',
    'Mani 100 rupees kuduthutaan': 'TRANSACTION',
    'Kumar paid 200 balance': 'TRANSACTION',
    'panam vandhuchu Ravi 100': 'TRANSACTION',
    'Ravi balance evvalavu?': 'BALANCE',
    'how much does Mani owe': 'BALANCE',
    'ரவி பாக்கி எவ்வளவு': 'BALANCE',
    'Who owes me money?': 'DEBTORS',
    'total pending evlo': 'DEBTORS',
    'Remind Ravi tomorrow': 'REMINDER',
    'Ravi ku reminder podu': 'REMINDER',
    'show my reminders': 'REMINDER_LIST',
    'Sugar stock illa, 10 kg order pannu': 'RESTOCK_ADD',
    'add rice to restock list': 'RESTOCK_ADD',
    'oil theendhuduchu': 'RESTOCK_ADD',
    'What should I order?': 'RESTOCK_LIST',
    'show restock list': 'RESTOCK_LIST',
    'sugar vandhuduchu': 'RESTOCK_DONE'
  };
  for (const [text, intent] of Object.entries(cases)) {
    assert.equal(detectIntent(text), intent, text);
  }
});

test('reads restock items and due dates', () => {
  assert.deepEqual(parseRestockItem('Sugar stock illa, 10 kg order pannu'), { name: 'sugar', quantity: '10 kg' });
  assert.deepEqual(parseRestockItem('add rice to restock list'), { name: 'rice', quantity: null });
  assert.deepEqual(parseRestockItem('sugar vandhuduchu'), { name: 'sugar', quantity: null });
  assert.equal(parseDueInDays('Remind Ravi tomorrow'), 1);
  assert.equal(parseDueInDays('remind Ravi in 3 days'), 3);
  assert.equal(parseDueInDays('remind Ravi'), 0);
});

test('reads credit and payment without a key', () => {
  const credit = extractTransaction('Ravi ku 2 milk packet 50 rupees add pannu', customers);
  assert.equal(credit.person, 'Ravi');
  assert.equal(credit.amount, 50);
  assert.equal(credit.quantity, 2);
  assert.equal(credit.transactionType, 'CREDIT');
  assert.equal(credit.needsClarification, false);

  const payment = extractTransaction('Mani nooru rupees kuduthutaan', customers);
  assert.equal(payment.amount, 100);
  assert.equal(payment.transactionType, 'PAYMENT');

  assert.equal(extractTransaction('Ganesh ku 30 rupees credit', customers).person, 'Ganesh');
});

test('asks instead of guessing', () => {
  for (const text of ['Ravi ku paal add pannu', '50 add pannu', 'Ravi 50', 'Ravi Mani 50 credit', 'Ravi 2 50 credit']) {
    assert.equal(extractTransaction(text, customers).needsClarification, true, text);
  }
});

test('applies corrections', () => {
  const draft = { person: 'Ravi', amount: 500, transactionType: 'CREDIT' };
  assert.equal(correctDraft(draft, 'No 500 illa, 50').amount, 50);
  assert.equal(correctDraft(draft, 'payment, not credit').needsClarification, false);
  assert.equal(correctDraft(draft, 'Ravi illa Suresh').person, 'Suresh');
});

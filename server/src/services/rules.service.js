/**
 * Offline transaction reader used when no AI key is set. It never guesses: if the
 * customer, amount or type is not clearly spoken, it asks for clarification.
 */
const { clean, findCustomers, findNumbers } = require('./language');
const { PAYMENT_WORDS, CREDIT_WORDS } = require('./intent.service');

const NOT_NAMES = new Set([
  'add', 'podu', 'credit', 'kadan', 'paid', 'payment', 'rupees', 'avan', 'avanoda', 'avar', 'aval', 'same', 'last',
  'he', 'she', 'they', 'his', 'her', 'the', 'a', 'an', 'i', 'it', 'one', 'new', 'no', 'illa'
]);
const ITEM_WORDS = [
  'paal packet', 'milk packet', 'milk', 'paal', 'tea', 'coffee', 'rice', 'arisi', 'sugar', 'sakkarai', 'oil',
  'ennai', 'dal', 'paruppu', 'biscuit', 'bread', 'egg', 'muttai', 'soap', 'salt', 'uppu', 'vegetables', 'atta'
];

/** A name that is not in the ledger yet: the word before "ku", or the first word. */
const guessNewName = (value) => {
  const marked = value.match(/\b([a-z]{3,})[- ](?:ku|kku|ukku)\b/) || value.match(/\b([a-z]{3,}?)(?:kku|ukku|ku)\b/);
  const first = value.match(/^([a-z]{3,})\b/);
  const word = marked?.[1] || first?.[1];
  if (!word || NOT_NAMES.has(word) || findNumbers(word).length) return null;
  return word.charAt(0).toUpperCase() + word.slice(1);
};

const extractTransaction = (text, customers = []) => {
  const value = clean(text);
  const known = findCustomers(value, customers);
  const person = known.length === 1 ? known[0].name : known.length === 0 ? guessNewName(value) : null;

  const item = ITEM_WORDS.find((word) => new RegExp(`\\b${word}s?\\b`).test(value)) || null;

  // "2 milk packet 50 rupees": the number next to "rupees" is the amount.
  const marked = value.match(/(\d+(?:\.\d{1,2})?) ?rupees/) || value.match(/rupees (\d+(?:\.\d{1,2})?)/);
  const numbers = findNumbers(value);
  const amount = marked ? Number(marked[1]) : numbers.length === 1 ? numbers[0] : null;
  const quantity = item && marked && numbers.length === 2 ? numbers.find((n) => n !== amount) ?? null : null;

  // Both kinds of word in one sentence is ambiguous, so ask.
  const paid = PAYMENT_WORDS.test(value);
  const owed = CREDIT_WORDS.test(value);
  const transactionType = paid === owed ? null : paid ? 'PAYMENT' : 'CREDIT';

  const reasons = [];
  if (known.length > 1) reasons.push('More than one customer was mentioned.');
  else if (!person) reasons.push('Say the customer name.');
  if (!amount || amount <= 0) reasons.push('Say one clear amount in rupees.');
  if (!transactionType) reasons.push('Say whether it is credit or payment.');

  return {
    person,
    nickname: null,
    item,
    quantity,
    amount: amount > 0 ? amount : null,
    transactionType,
    reference: null,
    confidence: reasons.length ? 0.5 : 0.85,
    needsClarification: reasons.length > 0,
    clarificationReason: reasons.join(' ') || null
  };
};

/** Applies "no, 50", "payment, not credit" or "not Ravi, Mani" to a draft. */
const correctDraft = (draft, text) => {
  const value = clean(text);
  const result = { ...draft };
  const numbers = findNumbers(value);
  if (numbers.length) result.amount = numbers[numbers.length - 1];
  if (PAYMENT_WORDS.test(value) || /\bpayment\b/.test(value)) result.transactionType = 'PAYMENT';
  else if (/\b(credit|kadan)\b/.test(value)) result.transactionType = 'CREDIT';
  const rename = value.match(/\b[a-z]+ (?:illa|illai) ([a-z]{3,})\b/) || value.match(/\bnot [a-z]+ ([a-z]{3,})\b/);
  if (rename && !NOT_NAMES.has(rename[1])) {
    result.person = rename[1].charAt(0).toUpperCase() + rename[1].slice(1);
  }
  const changed = ['amount', 'transactionType', 'person'].some((key) => result[key] !== draft[key]);
  result.needsClarification = !changed;
  result.clarificationReason = changed ? null : 'Say the new amount, name, or "credit" / "payment".';
  return result;
};

module.exports = { extractTransaction, correctDraft };

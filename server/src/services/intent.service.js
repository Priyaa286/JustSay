/**
 * Decides what a command is asking for. Rule based, so balance queries, reminders
 * and the restock list work with or without an AI key.
 */
const { clean, findNumbers, NUMBER_WORDS } = require('./language');

const PAYMENT_WORDS = /\b(paid|pays|gave|returned|settled?|kuduthaan|kuduthan|kuduthaaru|kuduthaar|kudutaan|kuduthutaan|kuduthutaar|kuduthutaanga|koduthaan|koduthutaan|vandhuchu|vanthuchu|jama)\b|கொடுத்தா|குடுத்தா/;
const CREDIT_WORDS = /\b(credit|kadan|add|podu|pottuko|yethu|ezhudhu|took|bought|vaangina?n?|vaanginaanga|vaangitaanga|vaangitu|kuduthaachu)\b|கடன்/;

const REMINDER = /\bremind(er|ers)?\b|\b(nyabagam|gnabagam|nabagam|ninaivu)\b|நினைவூட்டு|ஞாபக/;
const BALANCE = /\b(balance|baaki|baki|bakki|pending|owes?|due|evvalavu|evalavu|evlo|evvalo)\b|பாக்கி|எவ்வளவு/;
const QUESTION = /\b(how much|what|who|show|tell|check|evvalavu|evalavu|evlo|evvalo|enna|yaar|yar|sollu)\b|எவ்வளவு|யார்/;

const RESTOCK_SHOW = /\b(restock|order|shopping|purchase) list\b.*\b(show|kaattu|sollu|enna)\b|\b(show|what'?s|enna) .*\b(restock|order list|to order|to buy)\b|\bwhat (should|do) (i|we) (order|buy|restock)\b|\benna (order|vaanga)/;
const RESTOCK_DONE = /\b(restocked|arrived|received|delivered|vandhuduchu|vanthuduchu|vandhachu|vaangiyaachu|vaangiten)\b/;
const RESTOCK_ADD = /\b(out of stock|stock (illa|illai|kammi|over|finished|low|mudinju\w*)|running low|restock|reorder|order list|order pann\w*|theern?dh?u\w*|theenthu\w*|theernth\w*|theendh\w*|mudinj\w*|kaali|kammi|finished|vaanganum|vaangano?m|need to (buy|order))\b|ஸ்டாக் இல்ல|தீர்ந்த/;

const FILLERS = new Set([
  'add', 'put', 'to', 'the', 'in', 'into', 'on', 'my', 'a', 'an', 'is', 'are', 'was', 'we', 'i', 'of', 'for',
  'out', 'stock', 'restock', 'reorder', 'order', 'list', 'la', 'pannu', 'pannunga', 'podu', 'running', 'low',
  'finished', 'over', 'illa', 'illai', 'kammi', 'kaali', 'aayiduchu', 'aachu', 'irukku', 'vaanganum', 'vaanganom',
  'need', 'buy', 'please', 'konjam', 'restocked', 'arrived', 'received', 'delivered', 'new', 'almost'
]);
const UNIT = '(kgs?|kilos?|g|grams?|litres?|liters?|l|packets?|bags?|box(?:es)?|bottles?|pieces?|dozen|moota)';

/** Pulls the product name and quantity out of a restock sentence. */
const parseRestockItem = (text) => {
  const value = clean(text);
  let quantity = null;
  const amount = '(\\d+(?:\\.\\d+)?|' + Object.keys(NUMBER_WORDS).join('|') + ')';
  const match = value.match(new RegExp(`\\b${amount}\\s*${UNIT}\\b`));
  let rest = value;
  if (match) {
    const count = NUMBER_WORDS[match[1]] ?? match[1];
    quantity = `${count} ${match[2]}`;
    rest = value.replace(match[0], ' ');
  }
  const name = rest
    .split(' ')
    .filter((word) => word && !FILLERS.has(word) && !/^(theer|theen|mudinj|vandh|vanth|vaangi)/.test(word) && !/^\d/.test(word))
    .join(' ')
    .trim();
  return { name: name || null, quantity };
};

/** Whole days from today for "tomorrow", "in 3 days" and similar. */
const parseDueInDays = (text) => {
  const value = clean(text);
  if (/\bday after tomorrow\b|\bnaalannaikku\b/.test(value)) return 2;
  if (/\b(tomorrow|naalaik\w*|nalaik\w*)\b|நாளை/.test(value)) return 1;
  if (/\bnext week\b|\badutha vaaram\b/.test(value)) return 7;
  const days = value.match(/\b(\d{1,2}) (?:days?|naal)\b/);
  return days ? Number(days[1]) : 0;
};

const detectIntent = (text) => {
  const value = clean(text);
  const hasAmount = findNumbers(value).length > 0;
  const movesMoney = PAYMENT_WORDS.test(value) || /\b(credit|kadan)\b/.test(value);

  if (REMINDER.test(value)) {
    return /\b(show|list|all|my)\b.*\breminders\b|^reminders$/.test(value) ? 'REMINDER_LIST' : 'REMINDER';
  }
  if (RESTOCK_SHOW.test(value)) return 'RESTOCK_LIST';
  // A question about money wins over restock words ("how much is pending").
  if (BALANCE.test(value) && (QUESTION.test(value) || !(movesMoney && hasAmount))) {
    return /\b(who|yaar|yar|total|everyone|all|ellar\w*|ellaa\w*)\b|யார்|மொத்த/.test(value) ? 'DEBTORS' : 'BALANCE';
  }
  // Money words mean a ledger entry, never a stock change ("panam vandhuchu").
  if (/\b(rupees|panam|money|cash)\b/.test(value) || movesMoney) return 'TRANSACTION';
  if (RESTOCK_DONE.test(value)) return 'RESTOCK_DONE';
  if (RESTOCK_ADD.test(value)) return 'RESTOCK_ADD';
  return 'TRANSACTION';
};

module.exports = { detectIntent, parseRestockItem, parseDueInDays, PAYMENT_WORDS, CREDIT_WORDS };

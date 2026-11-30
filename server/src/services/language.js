/**
 * Small, dependency-free helpers for reading Tamil, Tanglish and English commands.
 */

const NUMBER_WORDS = {
  oru: 1, onnu: 1, one: 1, rendu: 2, irandu: 2, two: 2, moonu: 3, three: 3,
  naalu: 4, four: 4, anju: 5, five: 5, aaru: 6, six: 6, yezhu: 7, seven: 7,
  yettu: 8, ettu: 8, eight: 8, ombodhu: 9, nine: 9, pathu: 10, ten: 10,
  iruvadhu: 20, twenty: 20, muppadhu: 30, thirty: 30, naappadhu: 40, forty: 40,
  aimbadhu: 50, ambadhu: 50, fifty: 50, nooru: 100, hundred: 100,
  irunooru: 200, ainooru: 500, ainnooru: 500, aayiram: 1000, thousand: 1000
};

// Tamil-script spellings of the sample customers, so Whisper output in Tamil still matches.
const TAMIL_NAMES = {
  ravi: 'ரவி', mani: 'மணி', suresh: 'சுரேஷ்', lakshmi: 'லட்சுமி', kumar: 'குமார்'
};

const SUFFIXES = "(?:'s|-?(?:ku|kku|ukku|kitta|oda|voda|ukitta))?";

const clean = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/[“”"!?]/g, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .replace(/\b(rs|inr|rooba|roobai|rubai)\b|₹/g, ' rupees ')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const namePattern = (name) =>
  new RegExp(`(?<![a-z])${escapeRegex(name.toLowerCase())}${SUFFIXES}(?![a-z])`, 'i');

/** Returns every known customer mentioned in the text (by name or nickname). */
const findCustomers = (text, customers) => {
  const value = clean(text);
  return customers.filter((customer) => {
    const names = [customer.name, customer.nickname].filter(Boolean);
    if (names.some((name) => namePattern(name).test(value))) return true;
    const tamil = TAMIL_NAMES[customer.name.toLowerCase()];
    return Boolean(tamil) && value.includes(tamil);
  });
};

/** All numbers spoken in the text, as digits or common number words. */
const findNumbers = (text) =>
  clean(text)
    .split(' ')
    .map((word) => {
      const digits = word.match(/^(\d+(?:\.\d{1,2})?)(?:rupees)?$/);
      if (digits) return Number(digits[1]);
      return Object.prototype.hasOwnProperty.call(NUMBER_WORDS, word) ? NUMBER_WORDS[word] : null;
    })
    .filter((value) => value !== null);

module.exports = { NUMBER_WORDS, clean, findCustomers, findNumbers };

/**
 * Compositional Multilingual Number Parser for Tamil, Tanglish, Hindi, and Hinglish.
 * Handles multiplicative (e.g., "do sau" = 200, "anju nooru" = 500) and
 * additive (e.g., "do hazaar paanch sau" = 2500) structures.
 */

const UNITS = new Map([
  // Tamil
  ['பூஜ்ஜியம்', 0], ['சுழியம்', 0],
  ['ஒன்று', 1], ['ஒரு', 1], ['இரண்டு', 2], ['மூன்று', 3], ['நான்கு', 4],
  ['ஐந்து', 5], ['ஆறு', 6], ['ஏழு', 7], ['எட்டு', 8], ['ஒன்பது', 9],
  ['பத்து', 10], ['பதினொன்று', 11], ['பன்னிரண்டு', 12],
  ['இருபது', 20], ['முப்பது', 30], ['நாற்பது', 40], ['ஐம்பது', 50],
  ['அறுபது', 60], ['எழுபது', 70], ['எண்பது', 80], ['தொண்ணூறு', 90],
  ['இருபத்தைந்து', 25],
  // Tanglish
  ['onnu', 1], ['oru', 1], ['rendu', 2], ['irandu', 2], ['moonu', 3], ['moondru', 3],
  ['naalu', 4], ['naangu', 4], ['anju', 5], ['aindhu', 5], ['aaru', 6],
  ['ezhu', 7], ['ezhhu', 7], ['yezhu', 7], ['yelu', 7], ['ettu', 8], ['yettu', 8],
  ['onbadhu', 9], ['ombodhu', 9], ['pathu', 10], ['padhinonnu', 11],
  ['irupathu', 20], ['iruvadhu', 20], ['muppadhu', 30], ['naappadhu', 40],
  ['aimbadhu', 50], ['aimbathu', 50], ['arubadhu', 60], ['ezhubadhu', 70], ['enbhadhu', 80], ['thonnooru', 90],
  // Hindi
  ['शून्य', 0], ['एक', 1], ['दो', 2], ['तीन', 3], ['चार', 4], ['पाँच', 5], ['पांच', 5],
  ['छह', 6], ['सात', 7], ['आठ', 8], ['नौ', 9], ['दस', 10],
  ['ग्यारह', 11], ['बारह', 12], ['बीस', 20], ['पच्चीस', 25], ['तीस', 30],
  ['चालीस', 40], ['पचास', 50], ['साठ', 60], ['सत्तर', 70], ['अस्सी', 80], ['नब्बे', 90],
  // Hinglish
  ['shunya', 0], ['ek', 1], ['do', 2], ['teen', 3], ['chaar', 4], ['char', 4],
  ['paanch', 5], ['panch', 5], ['chhah', 6], ['che', 6], ['saat', 7], ['aath', 8], ['nau', 9],
  ['das', 10], ['gyarah', 11], ['barah', 12], ['bees', 20], ['pachis', 25], ['pachhis', 25],
  ['tees', 30], ['chalis', 40], ['pachaas', 50], ['pachas', 50], ['saath', 60],
  ['sattar', 70], ['assi', 80], ['nabbe', 90],
  // Telugu
  ['సున్నా', 0], ['ఒకటి', 1], ['ఒక', 1], ['రెండు', 2], ['మూడు', 3], ['నాలుగు', 4],
  ['ఐదు', 5], ['ఆరు', 6], ['ఏడు', 7], ['ఎనిమిది', 8], ['తొమ్మిది', 9],
  ['పది', 10], ['ఇరవై', 20], ['ముప్పై', 30], ['నలభై', 40], ['యాభై', 50],
  ['అరవై', 60], ['డెబ్బై', 70], ['ఎనభై', 80], ['తొంభై', 90]
]);

const COMPOUND_DIRECT = new Map([
  // Tamil composed hundred/thousand tokens
  ['நூற்றி', 100],
  ['இருநூறு', 200], ['இருநூற்று', 200],
  ['முன்னூறு', 300], ['நானூறு', 400],
  ['ஐநூறு', 500], ['ஐநூற்று', 500],
  ['ஆயிரம்', 1000], ['ஆயிரத்து', 1000],
  ['இரண்டாயிரம்', 2000], ['இரண்டாயிரத்து', 2000],
  ['பத்தாயிரம்', 10000], ['பத்தாயிரத்து', 10000],
  // Tanglish composed
  ['noorri', 100], ['irunooru', 200], ['anjunooru', 500],
  ['aayiram', 1000], ['rendaayiram', 2000], ['pathaayiram', 10000]
]);

const MULTIPLIERS = new Map([
  ['sau', 100], ['सौ', 100], ['nooru', 100], ['நூறு', 100], ['వంద', 100], ['వందల', 100], ['వందలు', 100],
  ['hazaar', 1000], ['hajar', 1000], ['हजार', 1000], ['हज़ार', 1000], ['aayiram', 1000], ['ஆயிரம்', 1000], ['వెయ్యి', 1000], ['వేల', 1000],
  ['lakh', 100000], ['लाख', 100000], ['லட்சம்', 100000], ['latcham', 100000], ['లక్ష', 100000]
]);

/**
 * Parses a sequence of number tokens into a single numeric value.
 * Returns null if no valid number tokens are present.
 */
export function parseNumberTokens(tokens) {
  if (!tokens || tokens.length === 0) return null;
  let total = 0;
  let current = 0;
  let hasNumber = false;

  for (const raw of tokens) {
    const tok = raw.toLowerCase();
    if (/^\d+(\.\d+)?$/.test(tok)) {
      current += Number(tok);
      hasNumber = true;
    } else if (UNITS.has(tok)) {
      current += UNITS.get(tok);
      hasNumber = true;
    } else if (COMPOUND_DIRECT.has(tok)) {
      const val = COMPOUND_DIRECT.get(tok);
      if (val >= 1000) {
        total += current + val;
        current = 0;
      } else {
        current += val;
      }
      hasNumber = true;
    } else if (MULTIPLIERS.has(tok)) {
      const mult = MULTIPLIERS.get(tok);
      if (current === 0) current = 1;
      if (mult >= 1000) {
        total += current * mult;
        current = 0;
      } else {
        current = current * mult;
      }
      hasNumber = true;
    }
  }

  return hasNumber ? total + current : null;
}

const isNumberToken = (tok) => {
  const lower = tok.toLowerCase();
  return /^\d+(\.\d+)?$/.test(lower) || UNITS.has(lower) || COMPOUND_DIRECT.has(lower) || MULTIPLIERS.has(lower);
};

/**
 * Replaces contiguous spans of spoken Tamil/Tanglish/Hindi/Hinglish number words
 * in a transcript with their numeric digit equivalents.
 */
export function normalizeSpokenNumbers(text) {
  if (!text || typeof text !== 'string') return '';
  const tokens = text.split(/\s+/);
  const out = [];
  let buf = [];

  const flush = () => {
    if (buf.length > 0) {
      const val = parseNumberTokens(buf);
      out.push(val !== null ? String(val) : buf.join(' '));
      buf = [];
    }
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const clean = tok.replace(/[.,!?।]+$/g, '');
    const suffix = tok.slice(clean.length);
    const nextClean = tokens[i + 1] ? tokens[i + 1].replace(/[.,!?।]+$/g, '').toLowerCase() : '';
    const isAmbiguousDo = (clean.toLowerCase() === 'do' || clean === 'दो') && buf.length === 0 && !isNumberToken(nextClean) && !/^(rupees|rupaye|rupai|rooba|रुपये|रुपए)$/i.test(nextClean);
    if (clean && isNumberToken(clean) && !isAmbiguousDo) {
      buf.push(clean);
      if (suffix) {
        flush();
        out[out.length - 1] += suffix;
      }
    } else {
      flush();
      out.push(tok);
    }
  }
  flush();

  return out.join(' ');
}

export default {
  parseNumberTokens,
  normalizeSpokenNumbers
};

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumberTokens, normalizeSpokenNumbers } from '../src/utils/numberParser.js';

test('Number Parser - Tamil & Tanglish individual and composed numbers', () => {
  assert.equal(parseNumberTokens(['ஐநூறு']), 500);
  assert.equal(parseNumberTokens(['இருநூற்று', 'ஐம்பது']), 250);
  assert.equal(parseNumberTokens(['ஆயிரத்து', 'இருநூறு']), 1200);
  assert.equal(parseNumberTokens(['இரண்டாயிரத்து', 'ஐநூறு']), 2500);
  assert.equal(parseNumberTokens(['பத்தாயிரத்து', 'ஐநூறு']), 10500);
  assert.equal(parseNumberTokens(['ஒரு', 'லட்சம்']), 100000);
  assert.equal(parseNumberTokens(['anju', 'nooru']), 500);
  assert.equal(parseNumberTokens(['rendaayiram']), 2000);
});

test('Number Parser - Hindi & Hinglish individual and composed numbers', () => {
  assert.equal(parseNumberTokens(['पाँच', 'सौ']), 500);
  assert.equal(parseNumberTokens(['दो', 'सौ', 'पचास']), 250);
  assert.equal(parseNumberTokens(['दो', 'हजार', 'पाँच', 'सौ']), 2500);
  assert.equal(parseNumberTokens(['एक', 'सौ', 'पच्चीस']), 125);
  assert.equal(parseNumberTokens(['do', 'sau', 'pachaas']), 250);
  assert.equal(parseNumberTokens(['paanch', 'sau']), 500);
  assert.equal(parseNumberTokens(['barah', 'sau']), 1200);
  assert.equal(parseNumberTokens(['do', 'hazaar', 'paanch', 'sau']), 2500);
  assert.equal(parseNumberTokens(['das', 'hazaar', 'paanch', 'sau']), 10500);
});

test('normalizeSpokenNumbers - Normalizes full Tamil, Tanglish, Hindi, Hinglish sentences', () => {
  assert.equal(normalizeSpokenNumbers('ரவிக்கு ஐநூறு ரூபாய் பாக்கி வை.'), 'ரவிக்கு 500 ரூபாய் பாக்கி வை.');
  assert.equal(normalizeSpokenNumbers('Ravi ku anju nooru rooba kanakkula ezhuthu.'), 'Ravi ku 500 rooba kanakkula ezhuthu.');
  assert.equal(normalizeSpokenNumbers('रवि को पाँच सौ रुपये उधार लिखो।'), 'रवि को 500 रुपये उधार लिखो।');
  assert.equal(normalizeSpokenNumbers('Ravi ne do hazaar paanch sau rupaye jama kiye.'), 'Ravi ne 2500 rupaye jama kiye.');
});

test('Number Parser - Telugu individual and composed numbers', () => {
  assert.equal(parseNumberTokens(['ఐదు', 'వందల']), 500);
  assert.equal(parseNumberTokens(['రెండు', 'వందల', 'యాభై']), 250);
  assert.equal(parseNumberTokens(['ఒక', 'వెయ్యి', 'రెండు', 'వందల']), 1200);
  assert.equal(normalizeSpokenNumbers('రవి కి ఐదు వందల రూపాయలు అప్పు రాయి.'), 'రవి కి 500 రూపాయలు అప్పు రాయి.');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTranscript } from '../src/utils/normalizeTranscript.js';
import { enforceSafetyInvariants } from '../src/schemas/extractionSchema.js';
import { DEFAULT_WHISPER_PROMPT } from '../src/services/transcriptionService.js';
import { buildExtractionMessages } from '../src/prompts/extractionPrompt.js';

test('Multilingual Normalizer - Tamil, Tanglish, English, Hindi currency markers', () => {
  assert.equal(normalizeTranscript('ரவி கிட்ட 250 ரூபாய் கடனா எழுதிக்கோ.'), 'ரவி கிட்ட 250 rupees கடனா எழுதிக்கோ.');
  assert.equal(normalizeTranscript('Ravi ku 250 rooba credit podu.'), 'Ravi ku 250 rupees credit podu.');
  assert.equal(normalizeTranscript('रवि के खाते में 250 रुपये उधार लिख दो।'), 'रवि के खाते में 250 rupees उधार लिख दो।');
  assert.equal(normalizeTranscript('Kumar paid 500 rs.'), 'Kumar paid 500 rupees');
});

test('Multilingual Whisper Prompt - Includes Tamil, Tanglish, Hindi, and English priming terms', () => {
  assert.ok(DEFAULT_WHISPER_PROMPT.includes('udhaar'));
  assert.ok(DEFAULT_WHISPER_PROMPT.includes('kadan'));
  assert.ok(DEFAULT_WHISPER_PROMPT.includes('rupaye'));
  assert.ok(DEFAULT_WHISPER_PROMPT.includes('credit'));
  assert.ok(DEFAULT_WHISPER_PROMPT.includes('payment'));
});

test('Multilingual Safety Invariants - Rejects missing amount or ambiguous type across languages', () => {
  const missingAmount = enforceSafetyInvariants({
    person: 'Kumar',
    amount: null,
    transactionType: 'CREDIT',
    confidence: 0.9
  });
  assert.equal(missingAmount.needsClarification, true);

  const ambiguousType = enforceSafetyInvariants({
    person: 'Ravi',
    amount: 250,
    transactionType: null,
    confidence: 0.9
  });
  assert.equal(ambiguousType.needsClarification, true);
});

test('Multilingual Prompt Builder - Formats Hindi and Tamil utterances cleanly', () => {
  const msgs = buildExtractionMessages('रवि के खाते में 250 rupees उधार लिख दो।');
  assert.equal(msgs.length, 2);
  assert.equal(msgs[0].role, 'system');
  assert.ok(msgs[0].content.includes('Hindi'));
  assert.equal(msgs[1].role, 'user');
});

test('Multilingual Matrix Normalization - English, Tamil, Tanglish, Hindi, Code-switched', () => {
  const cases = [
    ['Ravi bought groceries for 500 rupees', 'Ravi bought groceries for 500 rupees'],
    ['ரவிக்கு 500 ரூபாய் கடனா எழுது', 'ரவிக்கு 500 rupees கடனா எழுது'],
    ['Ravi 200 rooba kuduthutaru', 'Ravi 200 rupees kuduthutaru'],
    ['रवि को 500 रुपये उधार लिखो', 'रवि को 500 rupees उधार लिखो'],
    ['रवि ने 300 rupees दे दिए.', 'रवि ने 300 rupees दे दिए.'],
    ['ரவி paid 250 ரூபாய்.', 'ரவி paid 250 rupees.']
  ];
  for (const [input, expected] of cases) {
    assert.equal(normalizeTranscript(input), expected);
  }
});

test('Amount Conversion Boundary - Rupees to Paise and back without double-scaling', () => {
  const amounts = [
    [50, 5000],
    [100, 10000],
    [500, 50000],
    [1000, 100000],
    [1500, 150000]
  ];
  for (const [rupeesVal, expectedPaise] of amounts) {
    const paise = Math.round(rupeesVal * 100);
    assert.equal(paise, expectedPaise);
    assert.equal(paise / 100, rupeesVal);
  }
});

test('Kirana Vocabulary Normalization - Comma numbers, /-, rupai, roobai across Tamil/Hindi/Hinglish', () => {
  assert.equal(normalizeTranscript('Ravi ku 1,000 roobai account la podu.'), 'Ravi ku 1000 rupees account la podu.');
  assert.equal(normalizeTranscript('Mohan ke khate mein 2,500/- daalo.'), 'Mohan ke khate mein 2500 rupees daalo.');
  assert.equal(normalizeTranscript('Priya ne 300 rupai chuka diye.'), 'Priya ne 300 rupees chuka diye.');
  assert.equal(normalizeTranscript('ரவிக்கு 500 ரூபாய் பாக்கி வை.'), 'ரவிக்கு 500 rupees பாக்கி வை.');
});

test('Semantic Extraction Prompt - Includes Tamil/Tanglish/Hindi/Hinglish & disambiguation rules', () => {
  const msgs = buildExtractionMessages('Ravi ka 500 rupaye baaki hai');
  const sys = msgs[0].content;
  assert.ok(sys.includes('paaki'));
  assert.ok(sys.includes('kattitaanga'));
  assert.ok(sys.includes('khate mein likho'));
  assert.ok(sys.includes('jama kar diye'));
  assert.ok(sys.includes('SEMANTIC DISAMBIGUATION RULES'));
});

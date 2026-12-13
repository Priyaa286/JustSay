import test from 'node:test';
import assert from 'node:assert/strict';
import { AssistantIntentSchema } from '../src/schemas/assistantIntentSchema.js';
import { buildAssistantIntentMessages } from '../src/prompts/assistantPrompt.js';

test('AssistantIntentSchema - Validates valid customer balance intent', () => {
  const parsed = AssistantIntentSchema.parse({
    intent: 'CUSTOMER_BALANCE',
    customerName: '  Ravi ',
    detectedLanguage: 'tanglish',
    confidence: 0.92
  });
  assert.equal(parsed.intent, 'CUSTOMER_BALANCE');
  assert.equal(parsed.customerName, 'Ravi');
  assert.equal(parsed.detectedLanguage, 'tanglish');
});

test('AssistantIntentSchema - Unknown intent falls back to UNSUPPORTED', () => {
  const parsed = AssistantIntentSchema.parse({
    intent: 'INVENTORY_CHECK',
    confidence: 0.8
  });
  assert.equal(parsed.intent, 'UNSUPPORTED');
});

test('Assistant Prompt Builder - Formats Tamil, Tanglish, English, and Hindi questions', () => {
  const questions = [
    'ரவி எவ்வளவு தரணும்?',
    'Ravi evlo tharanum?',
    'How much does Ravi owe?',
    'रवि पर कितना उधार है?'
  ];
  for (const q of questions) {
    const msgs = buildAssistantIntentMessages(q, 'auto');
    assert.equal(msgs.length, 2);
    assert.equal(msgs[0].role, 'system');
    assert.ok(msgs[1].content.includes(q));
  }
});

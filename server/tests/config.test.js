const test = require('node:test');
const assert = require('node:assert/strict');
const env = require('../src/config/env');

test('Server Config - Resolves GROQ_LLM_MODEL and GROQ_WHISPER_MODEL from single source of truth', () => {
  assert.equal(env.GROQ_WHISPER_MODEL, 'whisper-large-v3');
  assert.ok(typeof env.GROQ_LLM_MODEL === 'string' && env.GROQ_LLM_MODEL.length > 0);
  assert.equal(env.GROQ_LLAMA_MODEL, env.GROQ_LLM_MODEL);
});

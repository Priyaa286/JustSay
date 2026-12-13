const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const env = require('../src/config/env');
const aiService = require('../src/services/ai.service');

const hasRealGroqKey = Boolean(env.GROQ_API_KEY && env.GROQ_API_KEY !== 'your_groq_api_key_here' && !env.MOCK_TRANSCRIPTION);
const sampleAudioPath = path.resolve(__dirname, '../test_voice.mpeg');

test('Live Groq Integration - Audio -> Whisper -> LLM Extraction', { skip: !hasRealGroqKey || !fs.existsSync(sampleAudioPath) }, async () => {
  const transcription = await aiService.transcribeAudio(sampleAudioPath);
  assert.ok(typeof transcription.normalizedTranscript === 'string');

  if (transcription.normalizedTranscript.trim().length > 0) {
    const extraction = await aiService.extractTransaction(transcription.normalizedTranscript);
    assert.ok('needsClarification' in extraction);
    assert.ok('amount' in extraction);
    assert.ok('transactionType' in extraction);
  }
});

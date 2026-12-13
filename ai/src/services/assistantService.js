import { getGroqClient, MODELS } from './groqService.js';
import { buildAssistantIntentMessages } from '../prompts/assistantPrompt.js';
import { AssistantIntentSchema } from '../schemas/assistantIntentSchema.js';

/**
 * Parses a shopkeeper's natural-language question into a validated AssistantIntent.
 * Never calculates financial totals.
 */
export async function parseAssistantIntent(question, options = {}) {
  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    return AssistantIntentSchema.parse({
      intent: 'UNSUPPORTED',
      confidence: 0.0
    });
  }

  const messages = buildAssistantIntentMessages(question.trim(), options.language || 'auto');
  const groq = getGroqClient();

  const completion = await groq.chat.completions.create({
    model: options.model || MODELS.EXTRACTION,
    messages,
    temperature: options.temperature !== undefined ? options.temperature : 0.1,
    response_format: { type: 'json_object' }
  });

  const rawContent = completion.choices[0]?.message?.content;
  if (!rawContent) {
    throw new Error('Groq returned empty response during assistant intent parsing.');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch (err) {
    throw new Error(`Failed to parse LLM assistant intent JSON: ${err.message}`);
  }

  const intent = AssistantIntentSchema.parse(parsedJson);

  // Deterministic script/keyword override for Telugu/Tenglish, Tamil, and Hindi
  const q = question.trim();
  if (/[\u0C00-\u0C7F]/.test(q) || /\b(inka|entha|ivvali|unnaru|kattali|dukaanam)\b/i.test(q)) {
    intent.detectedLanguage = 'te';
  } else if (/[\u0B80-\u0BFF]/.test(q)) {
    intent.detectedLanguage = 'ta';
  } else if (/[\u0900-\u097F]/.test(q)) {
    intent.detectedLanguage = 'hi';
  }

  return intent;
}

export default {
  parseAssistantIntent
};

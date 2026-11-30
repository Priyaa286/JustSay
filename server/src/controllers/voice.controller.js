const fs = require('fs');
const aiService = require('../services/ai.service');
const commandService = require('../services/command.service');
const rulesService = require('../services/rules.service');
const env = require('../config/env');
const { sendSuccess } = require('../utils/response');

/**
 * End-to-end voice command handler:
 * Audio → Speech-to-Text (Whisper) → Intent (balance, reminder, restock or ledger entry) → Result
 */
const processVoiceTransaction = async (req, res, next) => {
  let filePath = null;

  try {
    if (!req.file) {
      const error = new Error('No audio file uploaded. Please speak again.');
      error.statusCode = 400;
      error.errorCode = 'AUDIO_MISSING';
      error.isPublic = true;
      throw error;
    }

    filePath = req.file.path;

    if (!env.HAS_VOICE_KEY && !env.MOCK_TRANSCRIPTION) {
      const error = new Error('Voice key not set. Type your command instead, or set GROQ_API_KEY.');
      error.statusCode = 503;
      error.errorCode = 'KEY_NOT_SET';
      error.isPublic = true;
      throw error;
    }

    // 1. Transcribe audio using the Whisper pipeline

    const transcriptionResult = await aiService.transcribeAudio(filePath);
    const normalizedTranscript = (transcriptionResult.normalizedTranscript || transcriptionResult.transcript || '').trim();

    if (!normalizedTranscript) {
      return sendSuccess(res, 'No speech detected in audio', {
        status: 'CLARIFY',
        transcript: '',
        extraction: null,
        clarificationReason: 'No speech detected in audio.'
      }, 200);
    }

    // 2. Decide what the shopkeeper asked for and carry it out
    const result = await commandService.handleCommand(normalizedTranscript);
    return sendSuccess(res, result.message, result.data, result.httpStatus);
  } catch (error) {
    next(error);
  } finally {
    // Guaranteed cleanup of uploaded temporary audio file
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.error('⚠️ Failed to delete temporary audio file:', cleanupError.message);
      }
    }
  }
};

/**
 * Same pipeline as voice, starting from typed text.
 */
const processTextCommand = async (req, res, next) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 300) {
      const error = new Error('Type a command of 1 to 300 characters.');
      error.statusCode = 400;
      throw error;
    }
    const result = await commandService.handleCommand(text);
    return sendSuccess(res, result.message, result.data, result.httpStatus);
  } catch (error) {
    next(error);
  }
};

/**
 * Applies a conversational correction to a draft transaction
 * Does NOT modify the database. Returns corrected draft for vendor confirmation.
 */
const correctVoiceTransaction = async (req, res, next) => {
  try {
    const currentDraft = req.body.currentDraft || req.body.draft;
    const correctionTranscript = req.body.correctionTranscript || req.body.transcript;

    if (!currentDraft || typeof currentDraft !== 'object') {
      const error = new Error('currentDraft object is required for correction.');
      error.statusCode = 400;
      throw error;
    }

    if (!correctionTranscript || typeof correctionTranscript !== 'string' || correctionTranscript.trim().length === 0) {
      const error = new Error('correctionTranscript string is required.');
      error.statusCode = 400;
      throw error;
    }

    // With a key the language model applies the correction; without one the local rules do.
    const correctedDraft = env.HAS_VOICE_KEY || env.MOCK_TRANSCRIPTION
      ? await aiService.correctTransaction(currentDraft, correctionTranscript)
      : rulesService.correctDraft(currentDraft, correctionTranscript);

    return sendSuccess(res, 'Transaction draft corrected successfully', {
      status: correctedDraft.needsClarification ? 'CLARIFY' : 'DRAFT',
      correctedDraft,
      needsClarification: correctedDraft.needsClarification,
      clarificationReason: correctedDraft.clarificationReason
    }, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  processVoiceTransaction,
  processTextCommand,
  correctVoiceTransaction
};

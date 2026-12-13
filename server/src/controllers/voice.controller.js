const fs = require('fs');
const aiService = require('../services/ai.service');
const customerService = require('../services/customer.service');
const ledgerService = require('../services/ledger.service');
const { sendSuccess } = require('../utils/response');
const idempotency = require('../utils/idempotency');

/**
 * End-to-end voice transaction handler:
 * Audio → Speech-to-Text (Whisper) → Structured Extraction (Llama) → Customer Resolution → PENDING Transaction
 */
const processVoiceTransaction = async (req, res, next) => {
  const totalStart = Date.now();
  let filePath = null;
  const idemKey = idempotency.getIdempotencyKey(req);

  try {
    if (req.file) {
      filePath = req.file.path;
    }

    if (idemKey) {
      const existing = idempotency.getEntry(idemKey);
      if (existing) {
        if (existing.status === 'COMPLETED') {
          return res.status(existing.statusCode).json(existing.body);
        }
        if (existing.status === 'IN_FLIGHT') {
          const result = await existing.promise;
          return res.status(result.statusCode).json(result.body);
        }
      }
    }

    if (!req.file) {
      const error = new Error('No audio file uploaded. Please speak again.');
      error.statusCode = 400;
      error.errorCode = 'AUDIO_MISSING';
      error.isPublic = true;
      throw error;
    }

    const fileStat = fs.statSync(filePath);
    if (fileStat.size === 0) {
      const error = new Error('Uploaded audio file is empty. Please record again.');
      error.statusCode = 400;
      error.errorCode = 'AUDIO_EMPTY';
      error.isPublic = true;
      throw error;
    }

    const executePipeline = async () => {
      const timings = {
        whisperMs: 0,
        extractionMs: 0,
        customerResolutionMs: 0,
        dbCreateMs: 0,
        totalMs: 0
      };

      // 1. Transcribe audio using Whisper
      const whisperStart = Date.now();
      const transcriptionResult = await aiService.transcribeAudio(filePath);
      timings.whisperMs = Date.now() - whisperStart;

      const normalizedTranscript = (transcriptionResult.normalizedTranscript || transcriptionResult.transcript || '').trim();

      if (!normalizedTranscript || transcriptionResult.silenceDetected) {
        timings.totalMs = Date.now() - totalStart;
        return {
          statusCode: 200,
          body: {
            success: true,
            message: "I couldn't hear anything. Please try again.",
            data: {
              status: 'CLARIFY',
              transcript: '',
              extraction: null,
              clarificationReason: "I couldn't hear anything. Please try again.",
              timings
            }
          }
        };
      }

      // 2. Extract structured transaction using LLM
      const extractStart = Date.now();
      const extractedData = await aiService.extractTransaction(normalizedTranscript);
      timings.extractionMs = Date.now() - extractStart;

      // 3. If information is missing or ambiguous, return CLARIFY (DO NOT create DB transaction)
      if (extractedData.needsClarification) {
        timings.totalMs = Date.now() - totalStart;
        return {
          statusCode: 200,
          body: {
            success: true,
            message: 'Transaction requires clarification',
            data: {
              status: 'CLARIFY',
              transcript: normalizedTranscript,
              extraction: extractedData,
              clarificationReason: extractedData.clarificationReason || 'Transaction details are incomplete or ambiguous.',
              timings
            }
          }
        };
      }

      // 4. Resolve customer by name or nickname
      const resolveStart = Date.now();
      let customer;
      try {
        customer = await customerService.resolveCustomerByName(extractedData.person);
        timings.customerResolutionMs = Date.now() - resolveStart;
      } catch (resolveError) {
        timings.customerResolutionMs = Date.now() - resolveStart;
        timings.totalMs = Date.now() - totalStart;

        if (resolveError.code === 'CUSTOMER_NOT_FOUND') {
          return {
            statusCode: 200,
            body: {
              success: true,
              message: 'New customer detected',
              data: {
                status: 'NEW_CUSTOMER_DETECTED',
                transcript: normalizedTranscript,
                extraction: extractedData,
                customer: { name: extractedData.person },
                timings
              }
            }
          };
        }

        // Ambiguous customer -> DO NOT create transaction, return MULTIPLE_MATCHES / CLARIFY
        return {
          statusCode: 200,
          body: {
            success: true,
            message: resolveError.message,
            data: {
              status: resolveError.code === 'CUSTOMER_AMBIGUOUS' ? 'MULTIPLE_MATCHES' : 'CLARIFY',
              transcript: normalizedTranscript,
              extraction: extractedData,
              candidates: resolveError.candidates || [],
              clarificationReason: resolveError.message,
              timings
            }
          }
        };
      }

      // 5. Create PENDING transaction in ledger (does NOT update balance)
      const dbStart = Date.now();
      const pendingTransaction = await ledgerService.createTransaction({
        customerId: customer.id,
        item: extractedData.item,
        quantity: extractedData.quantity,
        amount: extractedData.amount, // in RUPEES
        type: extractedData.transactionType,
        transcript: normalizedTranscript
      });
      timings.dbCreateMs = Date.now() - dbStart;
      timings.totalMs = Date.now() - totalStart;

      // 6. Return PENDING transaction awaiting vendor confirmation
      return {
        statusCode: 201,
        body: {
          success: true,
          message: 'Voice transaction processed and awaiting confirmation',
          data: {
            status: 'PENDING',
            transactionId: pendingTransaction.id,
            transcript: normalizedTranscript,
            extraction: extractedData,
            customer: {
              id: customer.id,
              name: customer.name,
              nickname: customer.nickname,
              balancePaise: customer.balance,
              balanceRupees: customer.balance / 100
            },
            transaction: pendingTransaction,
            timings
          }
        }
      };
    };

    const pipelinePromise = executePipeline();
    if (idemKey) {
      idempotency.setInFlight(idemKey, pipelinePromise);
    }

    const result = await pipelinePromise;
    if (idemKey) {
      idempotency.setCompleted(idemKey, result.statusCode, result.body);
    }

    return res.status(result.statusCode).json(result.body);
  } catch (error) {
    if (idemKey) {
      idempotency.clearKey(idemKey);
    }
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

    const correctedDraft = await aiService.correctTransaction(currentDraft, correctionTranscript);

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
  correctVoiceTransaction
};

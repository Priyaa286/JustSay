const express = require('express');
const env = require('../config/env');
const { sendSuccess } = require('../utils/response');

const router = express.Router();

router.get('/', (req, res) => {
  return sendSuccess(res, 'JustSay backend is running', {
    voiceKeySet: env.HAS_VOICE_KEY || env.MOCK_TRANSCRIPTION
  });
});

module.exports = router;

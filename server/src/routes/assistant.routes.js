const express = require('express');
const assistantController = require('../controllers/assistant.controller');
const { validateAskRequest } = require('../validators/assistant.validator');

const router = express.Router();

router.post('/ask', validateAskRequest, assistantController.askAssistant);

module.exports = router;

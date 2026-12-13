const aiService = require('../services/ai.service');
const assistantService = require('../services/assistant.service');
const { sendSuccess } = require('../utils/response');

const askAssistant = async (req, res, next) => {
  try {
    const { question, language } = req.validatedBody;
    const intentObj = await aiService.parseAssistantIntent(question, { language });
    const result = await assistantService.executeAssistantQuery(intentObj);
    return sendSuccess(res, 'Assistant query processed successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  askAssistant
};

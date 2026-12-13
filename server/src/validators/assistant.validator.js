const { z } = require('zod');

const askSchema = z.object({
  question: z.string({ required_error: 'question is required' }).trim().min(1, 'question cannot be empty'),
  language: z.string().optional().default('auto')
});

const validateAskRequest = (req, res, next) => {
  const result = askSchema.safeParse(req.body);
  if (!result.success) {
    const err = new Error(result.error.issues.map(i => i.message).join(', '));
    err.statusCode = 400;
    err.errorCode = 'INVALID_ASSISTANT_REQUEST';
    err.isPublic = true;
    return next(err);
  }
  req.validatedBody = result.data;
  next();
};

module.exports = {
  validateAskRequest
};

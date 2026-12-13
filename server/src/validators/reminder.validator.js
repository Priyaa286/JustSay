const { z } = require('zod');

const prepareReminderSchema = z.object({
  customerId: z.string().uuid().optional(),
  customerName: z.string().trim().min(1).optional(),
  language: z.enum(['en', 'ta', 'tanglish', 'hi', 'te']).optional(),
  dueAt: z.string().datetime().optional()
}).refine(d => d.customerId || d.customerName, {
  message: 'Either customerId or customerName is required'
});

const updateReminderSchema = z.object({
  messageText: z.string().trim().min(1).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  language: z.enum(['en', 'ta', 'tanglish', 'hi', 'te']).optional()
});

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const err = new Error(result.error.issues.map(i => i.message).join(', '));
    err.statusCode = 400;
    err.errorCode = 'INVALID_REMINDER_REQUEST';
    err.isPublic = true;
    return next(err);
  }
  req.validatedBody = result.data;
  next();
};

module.exports = {
  validatePrepareReminder: validateBody(prepareReminderSchema),
  validateUpdateReminder: validateBody(updateReminderSchema)
};

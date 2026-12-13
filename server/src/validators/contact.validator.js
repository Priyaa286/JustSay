const { z } = require('zod');

const CONSENT_STATUSES = ['NOT_PROVIDED', 'NOT_OPTED_IN', 'OPTED_IN', 'OPTED_OUT'];

const updateContactSchema = z.object({
  phoneNumber: z.string().trim().min(1).nullable().optional(),
  whatsappConsentStatus: z.enum(CONSENT_STATUSES).optional(),
  whatsappConsentSource: z.string().trim().max(100).nullable().optional(),
  preferredLanguage: z.enum(['en', 'ta', 'tanglish', 'hi', 'te']).nullable().optional()
});

const validateUpdateContact = (req, res, next) => {
  const result = updateContactSchema.safeParse(req.body);
  if (!result.success) {
    const err = new Error(result.error.issues.map(i => i.message).join(', '));
    err.statusCode = 400;
    err.errorCode = 'INVALID_CONTACT_REQUEST';
    err.isPublic = true;
    return next(err);
  }
  req.validatedBody = result.data;
  next();
};

module.exports = {
  CONSENT_STATUSES,
  validateUpdateContact
};

import { z } from 'zod';

export const AssistantIntentEnum = z.enum([
  'TOTAL_OUTSTANDING',
  'TOP_CUSTOMER_DUES',
  'CUSTOMER_BALANCE',
  'CUSTOMER_HISTORY',
  'OVERDUE_CUSTOMERS',
  'COLLECTIONS_SUMMARY',
  'LEDGER_ENTRIES',
  'DAY_END_SUMMARY',
  'PREPARE_REMINDER',
  'DUE_REMINDERS',
  'CANCEL_REMINDER',
  'UNSUPPORTED'
]);

export const AssistantIntentSchema = z.object({
  intent: AssistantIntentEnum.catch('UNSUPPORTED'),
  customerName: z.string().nullable().default(null).transform(v => (v && v.trim().length > 0 ? v.trim() : null)),
  timeframe: z.enum(['TODAY', 'THIS_WEEK', 'THIS_MONTH', 'ALL_TIME']).nullable().default('TODAY'),
  transactionTypeFilter: z.enum(['CREDIT', 'PAYMENT', 'ALL']).nullable().default('ALL'),
  limit: z.number().int().positive().max(50).nullable().default(null),
  detectedLanguage: z.enum(['en', 'ta', 'tanglish', 'hi', 'te', 'mixed']).default('en'),
  confidence: z.number().min(0).max(1).default(0.9)
});

export default AssistantIntentSchema;

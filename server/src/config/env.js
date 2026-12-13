const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform((val) => parseInt(val, 10)),
  DATABASE_URL: z.string().optional().default('file:./dev.db'),
  GROQ_API_KEY: z.string().optional(),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MOCK_TRANSCRIPTION: z.string().optional().default('false').transform((val) => val.toLowerCase() === 'true'),
  GROQ_WHISPER_MODEL: z.string().optional().default('whisper-large-v3'),
  GROQ_LLM_MODEL: z.string().optional(),
  GROQ_LLAMA_MODEL: z.string().optional()
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ Invalid environment configuration:', result.error.format());
    process.exit(1);
  }
  const data = result.data;
  const resolvedLlmModel = data.GROQ_LLM_MODEL || data.GROQ_LLAMA_MODEL || 'openai/gpt-oss-120b';
  data.GROQ_LLM_MODEL = resolvedLlmModel;
  data.GROQ_LLAMA_MODEL = resolvedLlmModel;
  return data;
};

const env = parseEnv();

// A blank value or the placeholder from .env.example both mean "no key".
const key = (env.GROQ_API_KEY || '').trim();
env.GROQ_API_KEY = key && key !== 'your_groq_api_key_here' ? key : '';
if (!env.GROQ_API_KEY) delete process.env.GROQ_API_KEY;
env.HAS_VOICE_KEY = Boolean(env.GROQ_API_KEY);

module.exports = env;

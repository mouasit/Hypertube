import dotenv from 'dotenv';
import { EnvSchema } from '../schemas/Env.schema';

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1),
  BCRYPT_SALT_ROUNDS: z.coerce.number().min(10).default(12),
  SESSION_SECRET: z.string().min(32),
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  GMAIL_USER: z.string().email(),
  GMAIL_APP_PASSWORD: z.string().min(1),
  FORTY_TWO_CLIENT_ID: z.string().min(1),
  FORTY_TWO_CLIENT_SECRET: z.string().min(1),
  FORTY_TWO_CALLBACK_URL: z.string().url().default('http://localhost:3000/auth/42/callback'),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CALLBACK_URL: z.string().url().default('http://localhost:3000/auth/google/callback'),
});

const parsedEnv = EnvSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment. Copy server/.env.example to server/.env and fill it in.');
  for (const issue of parsedEnv.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsedEnv.data;

import path from 'path';
import dotenv from 'dotenv';
import z from 'zod';

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1),
  BCRYPT_SALT_ROUNDS: z.coerce.number().min(10).default(12),
  // where movies are downloaded: required, and a full path (e.g. /Users/me/hypertube-downloads)
  DOWNLOADS_PATH: z
    .string()
    .min(1)
    .refine((downloadsPath) => path.isAbsolute(downloadsPath), {
      message: 'must be an absolute path (starting with /)',
    }),
  SESSION_SECRET: z.string().min(32),
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  GMAIL_USER: z.string().email(),
  GMAIL_APP_PASSWORD: z.string().min(1),
  // subtitles (opensubtitles.com → API consumers). Empty = movies play without subtitles
  OPENSUBTITLES_API_KEY: z.string().default(''),
  // a movie nobody watched for this many days is deleted (small values like 0.001 are handy to test)
  CLEANUP_AFTER_DAYS: z.coerce.number().positive().default(30),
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

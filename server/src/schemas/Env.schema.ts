import path from 'path';
import z from 'zod';

export const EnvSchema = z.object({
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
  FORTY_TWO_CLIENT_ID: z.string().min(1),
  FORTY_TWO_CLIENT_SECRET: z.string().min(1),
  FORTY_TWO_CALLBACK_URL: z.string().url().default('http://localhost:3000/auth/42/callback'),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CALLBACK_URL: z.string().url().default('http://localhost:3000/auth/google/callback'),
});

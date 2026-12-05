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

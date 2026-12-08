import dotenv from 'dotenv';
import { EnvSchema } from '../schemas/Env.schema';

dotenv.config();

const parsedEnv = EnvSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment. Copy server/.env.example to server/.env and fill it in.');
  for (const issue of parsedEnv.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsedEnv.data;

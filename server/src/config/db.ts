import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);

  /**
   * `unique: true` on a schema path only declares an index, it does not enforce
   * anything until that index actually exists. Building them before the server
   * accepts traffic is what makes duplicate emails/usernames impossible.
   */
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).syncIndexes()));

  console.log('🍃 MongoDB connected');
}

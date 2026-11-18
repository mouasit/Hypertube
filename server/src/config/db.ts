import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).syncIndexes()));

  console.log('🍃 MongoDB connected');
}

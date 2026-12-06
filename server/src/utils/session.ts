import { Request } from 'express';
import mongoose, { Types } from 'mongoose';
import { SESSIONS_COLLECTION } from '../config/session';
import { UserDocument } from '../models/User.model';

export async function startUserSession(req: Request, user: UserDocument): Promise<void> {
  await regenerateSession(req);
  req.session.userId = user._id.toString();
  await saveSession(req);
}

export function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

export async function destroyAllUserSessions(userId: Types.ObjectId): Promise<void> {
  await mongoose.connection.collection(SESSIONS_COLLECTION).deleteMany({
    session: { $regex: `"userId":"${userId.toString()}"` },
  });
}

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

export function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

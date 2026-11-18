import bcrypt from 'bcryptjs';
import type { UserDocument } from '../models/User.model';

export async function verifyPassword(user: UserDocument, candidate: string): Promise<boolean> {
  if (!user.password) return false;
  return bcrypt.compare(candidate, user.password);
}

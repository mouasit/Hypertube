import crypto from 'crypto';
import { Types } from 'mongoose';
import { AuthTokenModel, AuthTokenType } from '../models/AuthToken.model';

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function createAuthToken(
  userId: Types.ObjectId,
  type: AuthTokenType,
  lifetimeMs: number,
): Promise<string> {
  await AuthTokenModel.deleteMany({ userId, type });

  const rawToken = crypto.randomBytes(32).toString('hex');
  await AuthTokenModel.create({
    userId,
    type,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + lifetimeMs),
  });
  return rawToken;
}

export async function consumeAuthToken(
  rawToken: string,
  type: AuthTokenType,
): Promise<Types.ObjectId | null> {
  const token = await AuthTokenModel.findOneAndDelete({
    tokenHash: hashToken(rawToken),
    type,
    expiresAt: { $gt: new Date() },
  });
  return token ? token.userId : null;
}

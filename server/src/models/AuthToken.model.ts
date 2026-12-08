import { model, Schema, Types } from 'mongoose';
import { authTokenTypes } from '../constants';

export const AUTH_TOKEN_TYPES = ['verifyEmail', 'resetPassword', 'apiAccess'] as const;
export type AuthTokenType = (typeof authTokenTypes)[number];

type AuthToken = {
  userId: Types.ObjectId;
  type: AuthTokenType;
  tokenHash: string;
  expiresAt: Date;
};

const authTokenSchema = new Schema<AuthToken>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: authTokenTypes, required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});

authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthTokenModel = model<AuthToken>('AuthToken', authTokenSchema);

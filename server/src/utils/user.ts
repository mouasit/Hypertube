import { Request } from 'express';
import { ZodError } from 'zod';
import { FieldErrors, PublicUser } from '../../../common/types/Auth.types';
import { UserDocument } from '../models/User.model';

export function toFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

export function toDuplicateFieldErrors(error: unknown): FieldErrors | null {
  const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoError?.code !== 11000 || !mongoError.keyPattern) return null;

  const fieldErrors: FieldErrors = {};
  if ('usernameLower' in mongoError.keyPattern) fieldErrors.username = 'usernameAlreadyTaken';
  if ('emailLower' in mongoError.keyPattern) fieldErrors.email = 'emailAlreadyUsed';
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    emailVerified: user.emailVerified,
    profilePicture: user.profilePicture,
    watchedMovies: user.watchedMovies,
  };
}

export function toApiUser(req: Request, user: UserDocument) {
  const isOwner = user._id.equals(req.user!._id);
  const profilePictureUrl = user.profilePicture?.startsWith('/')
    ? `${req.protocol}://${req.get('host')}${user.profilePicture}`
    : user.profilePicture;

  return {
    id: user._id,
    username: user.username,
    profilePictureUrl,
    ...(isOwner && { email: user.email }),
  };
}

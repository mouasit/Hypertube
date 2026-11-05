import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { RegisterSchema } from '../../../common/schema/Auth.schema';
import { FieldErrors, PublicUser } from '../../../common/types/Auth.types';
import { UserDocument, UserModel } from '../models/User.model';

/** Keeps the first failing rule per field, already shaped for the form. */
function toFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

/**
 * A unique index rejects a duplicate with a raw Mongo error, not a friendly
 * one. Translating it here is what turns a 500 into "username already taken"
 * under the right input. Relying on the index instead of a prior `findOne`
 * also closes the race between two people registering the same name at once.
 */
function toDuplicateFieldErrors(error: unknown): FieldErrors | null {
  const mongoError = error as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoError?.code !== 11000 || !mongoError.keyPattern) return null;

  const fieldErrors: FieldErrors = {};
  if ('usernameLower' in mongoError.keyPattern) fieldErrors.username = 'usernameAlreadyTaken';
  if ('emailLower' in mongoError.keyPattern) fieldErrors.email = 'emailAlreadyUsed';
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
}

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    emailVerified: user.emailVerified,
    profilePicture: user.profilePicture,
  };
}

export const register = async (req: Request, res: Response) => {
  // The form already validated this, but the form is only a suggestion —
  // anything can POST here, so the same schema runs again for real.
  const parsedBody = RegisterSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { firstName, lastName, username, email, password } = parsedBody.data;

  try {
    // `password` is the plain one here; the model's pre-save hook hashes it.
    const user = await UserModel.create({ firstName, lastName, username, email, password });
    return res.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    const duplicateFieldErrors = toDuplicateFieldErrors(error);
    if (duplicateFieldErrors) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: duplicateFieldErrors,
      });
    }

    console.error('register failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
};

export const login = (_req: Request, res: Response) => {
  return res.status(501).json({ message: 'notImplemented' });
};

export function authorization42(_req: Request, res: Response) {
  console.log('I got the request...');
  res.send('Done from backend ');

  // res.redirect(
  //   'https://api.intra.42.fr/oauth/authorize?client_id=u-s4t2ud-e56608c277aaf06137eb1761a9876bfd45f3e72b683c3671dcbc0b0820317f56&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Fauth%2Fcallback&response_type=code',
  // );
}

export function authorizated42(req: Request, res: Response) {
  const { code } = req.query;
  console.log('code:', code);
  // Still a stub, but it has to answer: a handler that returns without touching
  // `res` leaves the browser hanging until it times out.
  res.send('Authorization code received');
}

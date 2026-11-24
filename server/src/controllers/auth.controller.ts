import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { LoginSchema, RegisterSchema } from '../../../common/schema/Auth.schema';
import { PROFILE_PICTURE_MAX_BYTES } from '../../../common/schema/Fields.schema';
import { FieldErrors, PublicUser } from '../../../common/types/Auth.types';
import { UserDocument, UserModel } from '../models/User.model';
import { verifyPassword } from '../utils/password';
import {
  decodeDataUrl,
  deleteProfilePicture,
  detectImageExtension,
  saveProfilePicture,
} from '../utils/profilePicture';

function toFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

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
  const parsedBody = RegisterSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { firstName, lastName, username, email, password } = parsedBody.data;

  const imageBuffer = parsedBody.data.profilePicture
    ? decodeDataUrl(parsedBody.data.profilePicture)
    : null;
  const imageExtension = imageBuffer ? detectImageExtension(imageBuffer) : null;
  if (imageBuffer && imageBuffer.length > PROFILE_PICTURE_MAX_BYTES) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: { profilePicture: 'imageTooLarge' },
    });
  }
  if (imageBuffer && !imageExtension) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: { profilePicture: 'imageTypeNotAllowed' },
    });
  }

  let profilePicture: string | null = null;
  try {
    if (imageBuffer && imageExtension) {
      profilePicture = await saveProfilePicture(imageBuffer, imageExtension);
    }
    const user = await UserModel.create({
      firstName,
      lastName,
      username,
      email,
      password,
      profilePicture,
    });
    return res.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    if (profilePicture) await deleteProfilePicture(profilePicture);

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

export const login = async (req: Request, res: Response) => {
  const parsedBody = LoginSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { username, password } = parsedBody.data;

  try {
    const user = await UserModel.findOne({ usernameLower: username.trim().toLowerCase() }).select(
      '+password',
    );
    if (!user || !(await verifyPassword(user, password))) {
      return res.status(401).json({ message: 'invalidCredentials' });
    }
    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error('login failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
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
  res.send('Authorization code received');
}

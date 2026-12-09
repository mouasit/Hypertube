import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import z from 'zod';
import { VerifyEmailSchema } from '../../../common/schema/Auth.schema';
import { emailField, passwordField, usernameField } from '../../../common/schema/Fields.schema';
import { UpdateProfileSchema } from '../../../common/schema/User.schema';
import { UserModel } from '../models/User.model';
import { sendChangeEmailEmail } from '../services/authEmails';
import { consumeAuthToken } from '../services/authToken';
import {
  deleteProfilePicture,
  getProfilePictureError,
  saveProfilePicture,
} from '../utils/profilePicture';
import { toApiUser, toDuplicateFieldErrors, toFieldErrors, toPublicUser } from '../utils/user';

const ChangeEmailSchema = z.object({
  email: emailField,
});

export async function requestEmailChange(req: Request, res: Response) {
  const parsedBody = ChangeEmailSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const user = req.user!;
  const newEmail = parsedBody.data.email;

  if (newEmail.toLowerCase() === user.emailLower) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: { email: 'emailIsCurrent' },
    });
  }

  try {
    const emailUsedByOtherUser = await UserModel.exists({ emailLower: newEmail.toLowerCase() });
    if (emailUsedByOtherUser) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: { email: 'emailAlreadyUsed' },
      });
    }

    user.pendingEmail = newEmail;
    await user.save();
    await sendChangeEmailEmail(user, newEmail);

    return res.status(200).json({ message: 'emailChangeSent' });
  } catch (error) {
    console.error('request email change failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function confirmEmailChange(req: Request, res: Response) {
  // same body as verify-email: { token }
  const parsedBody = VerifyEmailSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ message: 'invalidOrExpiredLink' });
  }

  try {
    const userId = await consumeAuthToken(parsedBody.data.token, 'changeEmail');
    if (!userId) return res.status(400).json({ message: 'invalidOrExpiredLink' });

    const user = await UserModel.findById(userId);
    if (!user || !user.pendingEmail) {
      return res.status(400).json({ message: 'invalidOrExpiredLink' });
    }

    user.email = user.pendingEmail;
    user.emailVerified = true;
    user.pendingEmail = null;
    await user.save();

    return res.status(200).json({ message: 'emailChanged' });
  } catch (error) {
    const duplicateFieldErrors = toDuplicateFieldErrors(error);
    if (duplicateFieldErrors) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: duplicateFieldErrors,
      });
    }

    console.error('confirm email change failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

const ApiUpdateUserSchema = z.object({
  username: usernameField.optional(),
  email: emailField.optional(),
  password: passwordField.optional(),
  profilePictureUrl: z.url({ protocol: /^https?$/ }).optional(),
});

export async function updateProfile(req: Request, res: Response) {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ message: 'userNotFound' });
  }
  if (id !== req.user!._id.toString()) {
    return res.status(403).json({ message: 'forbidden' });
  }

  const parsedBody = UpdateProfileSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { firstName, lastName, username } = parsedBody.data;

  const pictureDataUrl = parsedBody.data.profilePicture;
  const pictureError = pictureDataUrl ? getProfilePictureError(pictureDataUrl) : null;
  if (pictureError) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: { profilePicture: pictureError },
    });
  }

  let newProfilePicture: string | null = null;
  try {
    const user = await UserModel.findById(id);
    if (!user) return res.status(404).json({ message: 'userNotFound' });

    const oldProfilePicture = user.profilePicture;
    if (pictureDataUrl) newProfilePicture = await saveProfilePicture(pictureDataUrl);

    user.set({ firstName, lastName, username });
    if (newProfilePicture) user.profilePicture = newProfilePicture;
    await user.save();

    // Only once the user points to the new picture is the old file safe to remove.
    if (newProfilePicture && oldProfilePicture) await deleteProfilePicture(oldProfilePicture);

    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    if (newProfilePicture) await deleteProfilePicture(newProfilePicture);

    const duplicateFieldErrors = toDuplicateFieldErrors(error);
    if (duplicateFieldErrors) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: duplicateFieldErrors,
      });
    }

    console.error('update profile failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export const getUsers = async (_req: Request, res: Response) => {
  try {
    const users = await UserModel.find({}, { username: 1 });
    return res.status(200).json(users.map((user) => ({ id: user._id, username: user.username })));
  } catch (error) {
    console.error('get users failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
};

export const getUser = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return res.status(404).json({ message: 'userNotFound' });

  try {
    const user = await UserModel.findById(id);
    if (!user) return res.status(404).json({ message: 'userNotFound' });

    return res.status(200).json(toApiUser(req, user));
  } catch (error) {
    console.error('get user failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return res.status(404).json({ message: 'userNotFound' });
  if (id !== req.user!._id.toString()) return res.status(403).json({ message: 'forbidden' });

  const parsedBody = ApiUpdateUserSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { username, email, password, profilePictureUrl } = parsedBody.data;
  const user = req.user!;
  const oldProfilePicture = user.profilePicture;

  try {
    if (username) user.username = username;
    if (email) user.email = email;
    if (password) user.password = password;
    if (profilePictureUrl) user.profilePicture = profilePictureUrl;
    await user.save();

    if (profilePictureUrl && oldProfilePicture) await deleteProfilePicture(oldProfilePicture);

    return res.status(200).json(toApiUser(req, user));
  } catch (error) {
    const duplicateFieldErrors = toDuplicateFieldErrors(error);
    if (duplicateFieldErrors) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: duplicateFieldErrors,
      });
    }

    console.error('update user failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
};

import z from 'zod';

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const requiredString = { error: 'fieldRequired' };

export const NAME_MAX = 50;
export const USERNAME_MAX = 30;
export const EMAIL_MAX = 254;
export const PASSWORD_MAX = 72;

export const IDENTITY_PROVIDERS = ['42', 'google'] as const;

export const PROFILE_PICTURE_MAX_BYTES = 6 * 1024 * 1024;
// Base64 turns every 3 bytes into 4 characters; the extra 100 covers the `data:image/...;base64,` prefix.
export const PROFILE_PICTURE_DATA_URL_MAX = Math.ceil(PROFILE_PICTURE_MAX_BYTES / 3) * 4 + 100;

export const nameField = z
  .string(requiredString)
  .trim()
  .min(1, 'fieldRequired')
  .max(NAME_MAX, 'fieldTooLong');

export const usernameField = z
  .string(requiredString)
  .trim()
  .min(1, 'fieldRequired')
  .max(USERNAME_MAX, 'fieldTooLong');

export const emailField = z
  .string(requiredString)
  .trim()
  .min(1, 'fieldRequired')
  .max(EMAIL_MAX, 'fieldTooLong')
  .regex(emailRegex, 'emailFormatIncorrect');

export const passwordField = z
  .string(requiredString)
  .min(1, 'fieldRequired')
  .min(6, 'passwordRequirements')
  .max(PASSWORD_MAX, 'passwordTooLong')
  .regex(/[a-zA-Z]/, 'passwordRequirements')
  .regex(/\d/, 'passwordRequirements')
  .regex(/[^a-zA-Z0-9]/, 'passwordRequirements');

export const profilePictureField = z
  .string()
  .max(PROFILE_PICTURE_DATA_URL_MAX, 'imageTooLarge')
  .regex(/^data:image\/[a-z+]+;base64,[A-Za-z0-9+/]+={0,2}$/, 'imageTypeNotAllowed')
  .optional();

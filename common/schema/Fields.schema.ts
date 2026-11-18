import z from 'zod';

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const requiredString = { error: 'fieldRequired' };

export const NAME_MAX = 50;
export const USERNAME_MAX = 30;
export const EMAIL_MAX = 254;
export const PASSWORD_MAX = 72;

export const IDENTITY_PROVIDERS = ['42', 'google'] as const;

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
  .regex(/\d/, 'passwordRequirements');

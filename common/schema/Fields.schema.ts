import z from 'zod';

/**
 * The field-level rules every other schema is built from. They live here rather
 * than in `Auth.schema.ts` because the register form and the stored user are
 * two different shapes that must still agree on what a valid username is — one
 * definition, reused, instead of two that drift.
 *
 * Messages are i18n keys, not sentences: the client translates them with
 * `t(...)`, and the server sends them back untranslated so the client can too.
 */

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A missing field fails on type, not on `.min(1)`, and zod's own text for that
 * is an English sentence — which the client would then print as-is. Naming the
 * schema-level error keeps every failure an i18n key. Per-check messages below
 * still win where they are given.
 */
export const requiredString = { error: 'fieldRequired' };


/**
 * Upper bounds are not cosmetic: without them a single request can store a
 * multi-megabyte username. The numbers are the usual ones — 254 is the longest
 * address an email server has to accept.
 */
export const NAME_MAX = 50;
export const USERNAME_MAX = 30;
export const EMAIL_MAX = 254;
/** bcrypt only reads the first 72 bytes; past that, characters silently stop
 * counting and a longer password is no stronger. Rejecting beats truncating. */
export const PASSWORD_MAX = 72;

/** The providers a user can attach to their account, in one place so the zod
 * enum and the mongoose enum can never list different sets. */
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

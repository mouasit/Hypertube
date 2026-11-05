import { RegisterFieldsSchema } from '../../common/schema/Auth.schema';
import type { TFunction } from 'i18next';
import type { ZodType } from 'zod';

export function isEmpty(str: string): boolean {
  return str.trim() === '';
}

/**
 * Runs one field of the shared schema and translates the first failing rule.
 * The schema stores i18n keys as messages, so `t` turns them into sentences.
 */
function checkField(schema: ZodType<unknown>, value: string, t: TFunction): string | null {
  const result = schema.safeParse(value);
  if (result.success) return null;
  return t(result.error.issues[0].message);
}

export function isValidUsername(username: string, t: TFunction): string | null {
  return checkField(RegisterFieldsSchema.shape.username, username, t);
}

export function isValidPassword(password: string, t: TFunction): string | null {
  return checkField(RegisterFieldsSchema.shape.password, password, t);
}

export function isValidName(name: string, t: TFunction): string | null {
  return checkField(RegisterFieldsSchema.shape.firstName, name, t);
}

export function isValidConfirmedPassword({
  password,
  confirmedPassword,
  t,
}: {
  password: string;
  confirmedPassword: string;
  t: TFunction;
}): string | null {
  const checkErrorPassword: string | null = checkField(
    RegisterFieldsSchema.shape.confirmedPassword,
    confirmedPassword,
    t,
  );
  if (checkErrorPassword) return checkErrorPassword;
  if (password !== confirmedPassword) return t('passwordsDoNotMatch');
  return null;
}

export function isValidEmail(email: string, t: TFunction): string | null {
  return checkField(RegisterFieldsSchema.shape.email, email, t);
}

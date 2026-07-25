import type { TFunction } from 'i18next';

export function isEmpty(str: string): boolean {
  return str.trim() === '';
}

export function isValidUsername(username: string, t: TFunction): string | null {
  if (isEmpty(username)) return t('fieldRequired');
  return null;
}

export function isValidPassword(password: string, t: TFunction): string | null {
  if (isEmpty(password)) return t('fieldRequired');
  if (password.length < 6 || !(/[a-zA-Z]/.test(password) && /\d/.test(password)))
    return t('passwordRequirements');

  return null;
}

export function isValidName(name: string): string | null {
  if (isEmpty(name)) return 'This field is required.';
  return null;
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
  if (isEmpty(confirmedPassword)) return 'This field is required.';
  const checkErrorPassword: string | null = isValidPassword(confirmedPassword, t);
  if (checkErrorPassword) return checkErrorPassword;
  if (password !== confirmedPassword) return 'Passwords do not match.';
  return null;
}

export function isValidEmail(email: string): string | null {
  if (isEmpty(email)) return 'This field is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) return 'Email format is incorrect.';
  return null;
}

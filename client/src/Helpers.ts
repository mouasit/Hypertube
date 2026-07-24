import type { TFunction } from 'i18next';

export function isValidUsername(username: string, t: TFunction): string | null {
  if (isEmpty(username)) return t('fieldRequired');
  return null;
}

export function isEmpty(str: string): boolean {
  return str.trim() === '';
}

export function isValidPassword(password: string, t: TFunction): string | null {
  if (isEmpty(password)) return t('fieldRequired');
  if (password.length < 6 || !(/[a-zA-Z]/.test(password) && /\d/.test(password)))
    return t('passwordRequirements');

  return null;
}

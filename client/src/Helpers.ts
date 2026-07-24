export function isValidUsername(username: string): string | null {
  if (isEmpty(username)) return 'This field is required.';
  return null;
}

export function isEmpty(str: string): boolean {
  return str.trim() === '';
}

export function isValidPassword(password: string): string | null {
  if (isEmpty(password)) return 'This field is required.';
  if (password.length < 6 || !(/[a-zA-Z]/.test(password) && /\d/.test(password)))
    return 'Password must be at least 6 characters and contain letters and numbers.';

  return null;
}

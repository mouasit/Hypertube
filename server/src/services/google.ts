import z from 'zod';

export const GoogleProfileSchema = z.object({
  sub: z.string(),
  email: z.email(),
  email_verified: z.boolean(),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
  picture: z.string().optional(),
});

export function makeUsernameFromGoogleEmail(email: string): string {
  const partBeforeAt = email.split('@')[0];
  const onlyAllowedCharacters = partBeforeAt.replace(/[^a-zA-Z0-9_.-]/g, '');

  if (onlyAllowedCharacters.length === 0) {
    return 'user';
  }
  return onlyAllowedCharacters;
}

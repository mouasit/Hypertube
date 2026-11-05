import bcrypt from 'bcryptjs';
import type { UserDocument } from '../models/User.model';

/**
 * Takes the user, not the hash. That is the whole point: `password` is
 * `select: false`, so it is typed `string | undefined`, and a helper taking a
 * bare hash would push a `user.password!` to every call site — an assertion
 * that quietly turns "provider-only account, no password" into a comparison
 * against `undefined`. Here the check happens once and no caller can skip it.
 *
 * Returning `false` rather than throwing for a passwordless user is the honest
 * answer to "is this the right password" when there is no password to match.
 *
 * The query that loads the user has to ask for the hash explicitly:
 *
 *     const user = await UserModel.findOne({ emailLower }).select('+password');
 */
export async function verifyPassword(user: UserDocument, candidate: string): Promise<boolean> {
  if (!user.password) return false;
  return bcrypt.compare(candidate, user.password);
}

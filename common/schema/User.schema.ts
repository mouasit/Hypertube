import z from 'zod';
import { emailField, nameField, IDENTITY_PROVIDERS, usernameField } from './Fields.schema';

/**
 * The stored shape of a user, and the single source every user type is derived
 * from — `User`, `Identity` and `PublicUser` are all `z.infer` of something in
 * this file. `server/src/models/User.model.ts` types its mongoose schema with
 * `User`, so a field added here and forgotten there is a compile error.
 *
 * This is deliberately not the same shape as `RegisterSchema`: that one is what
 * a client may send, this one is what the server owns. `confirmedPassword`
 * never gets here, and `emailVerified` / `identities` never come from a client.
 */

/**
 * One sign-in method belonging to a user. Email/password users have none;
 * "continue with 42" and "continue with Google" will each push one entry here,
 * which is what lets a single account own several ways to log in.
 */
export const IdentitySchema = z.object({
  provider: z.enum(IDENTITY_PROVIDERS),
  providerUserId: z.string().min(1),
});

export const UserSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  /** As typed, for display. */
  username: usernameField,
  /** Lowercased copy — this is the one carrying the unique index. */
  usernameLower: z.string().min(1),
  email: emailField,
  emailLower: z.string().min(1),
  /**
   * The bcrypt hash, not the plaintext — the rules a password must satisfy are
   * `passwordField`'s job, and they apply at the edge, before hashing. Absent
   * for users who only ever signed in through a provider.
   */
  password: z.string().optional(),
  emailVerified: z.boolean().default(false),
  profilePicture: z.string().nullable().default(null),
  identities: z.array(IdentitySchema).default([]),
});

/**
 * What leaves the API. Picking from `UserSchema` rather than redeclaring is
 * what guarantees the omissions stay omissions: the hash and the `Lower`
 * bookkeeping copies cannot reappear in a response by accident.
 */
export const PublicUserSchema = UserSchema.pick({
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  emailVerified: true,
  profilePicture: true,
}).extend({
  id: z.string(),
});

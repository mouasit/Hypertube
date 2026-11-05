import bcrypt from 'bcryptjs';
import { HydratedDocument, model, Schema, SchemaDefinitionProperty } from 'mongoose';
import {
  EMAIL_MAX,
  IDENTITY_PROVIDERS,
  NAME_MAX,
  USERNAME_MAX,
} from '../../../common/schema/Fields.schema';
import type { Identity, User } from '../../../common/types/User.types';
import { env } from '../config/env';

/**
 * `User` and `Identity` are inferred from the zod schemas in
 * `common/schema/User.schema.ts` — that file is the source of truth for the
 * shape, this one for how it is stored. Typing the mongoose schema with `User`
 * is what ties the two together: a field added to the zod schema and forgotten
 * here does not compile.
 */

export type UserDocument = HydratedDocument<User>;

const identitySchema = new Schema<Identity>(
  {
    // Spread because mongoose wants a mutable array and IDENTITY_PROVIDERS is
    // `as const` — same list zod's enum is built from either way.
    provider: { type: String, enum: [...IDENTITY_PROVIDERS], required: true },
    providerUserId: { type: String, required: true },
  },
  { _id: false },
);

/**
 * `Required<...>` over `keyof User` is what makes the two files actually tied:
 * mongoose's own `SchemaDefinition` accepts a partial definition without
 * complaining, so a field added to the zod schema would silently never be
 * stored. Spelled this way, it is a compile error until it is defined below.
 */
type UserSchemaDefinition = Required<{
  [K in keyof User]: SchemaDefinitionProperty<User[K]>;
}>;

const userSchemaDefinition: UserSchemaDefinition = {
  firstName: { type: String, required: true, trim: true, maxlength: NAME_MAX },
  lastName: { type: String, required: true, trim: true, maxlength: NAME_MAX },
  username: { type: String, required: true, trim: true, maxlength: USERNAME_MAX },
  usernameLower: { type: String, required: true },
  email: { type: String, required: true, trim: true, maxlength: EMAIL_MAX },
  emailLower: { type: String, required: true },
  // `select: false` keeps the hash out of every query that does not ask for
  // it explicitly, so it can never leak into an API response by accident.
  password: { type: String, select: false },
  emailVerified: { type: Boolean, default: false },
  profilePicture: { type: String, default: null },
  identities: { type: [identitySchema], default: [] },
};

const userSchema = new Schema<User>(userSchemaDefinition, {
  timestamps: true,
  toJSON: {
    transform(_doc, ret: Record<string, unknown>) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      delete ret.usernameLower;
      delete ret.emailLower;
      return ret;
    },
  },
});

// Mongo's unique index is case sensitive, so "Ayoub" and "ayoub" would be two
// different accounts. Indexing the lowercased copies is what prevents that.
userSchema.index({ usernameLower: 1 }, { unique: true });
userSchema.index({ emailLower: 1 }, { unique: true });
// Two accounts must never claim the same provider account. The partial filter
// skips users with no identities, whose empty arrays would otherwise collide.
userSchema.index(
  { 'identities.provider': 1, 'identities.providerUserId': 1 },
  { unique: true, partialFilterExpression: { 'identities.0': { $exists: true } } },
);

// On `validate`, not `save`: the lowercased copies are `required`, so they have
// to exist by the time validation runs.
userSchema.pre('validate', function () {
  if (this.isModified('username')) this.usernameLower = this.username.trim().toLowerCase();
  if (this.isModified('email')) this.emailLower = this.email.trim().toLowerCase();
});

// Hashing lives here so no caller can ever forget it — a plain password
// assigned anywhere in the codebase is hashed on its way to Mongo.
userSchema.pre('save', async function () {
  if (!this.password || !this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, env.BCRYPT_SALT_ROUNDS);
});

// Verifying a password is `verifyPassword` in `../services/password`, not a
// document method: it needs nothing from mongoose, and keeping it out is what
// lets every type in this file stay a plain `<User>`.

export const UserModel = model<User>('User', userSchema);

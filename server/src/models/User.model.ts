import bcrypt from 'bcryptjs';
import { HydratedDocument, model, Schema, SchemaDefinitionProperty } from 'mongoose';
import {
  EMAIL_MAX,
  IDENTITY_PROVIDERS,
  NAME_MAX,
  USERNAME_MAX,
} from '../../../common/schema/Fields.schema';
import { env } from '../config/env';
import type { Identity, User } from '../../../common/types/User.types';

export type UserDocument = HydratedDocument<User>;

const identitySchema = new Schema<Identity>(
  {
    provider: { type: String, enum: [...IDENTITY_PROVIDERS], required: true },
    providerUserId: { type: String, required: true },
  },
  { _id: false },
);

// Forces every field of `User` to be defined below, so a field added to the zod schema can't be forgotten here.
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
  password: { type: String, select: false },
  emailVerified: { type: Boolean, default: false },
  pendingEmail: { type: String, default: null },
  profilePicture: { type: String, default: null },
  identities: { type: [identitySchema], default: [] },
  watchedMovies: { type: [String], default: [] },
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

userSchema.index({ usernameLower: 1 }, { unique: true });
userSchema.index({ emailLower: 1 }, { unique: true });
userSchema.index(
  { 'identities.provider': 1, 'identities.providerUserId': 1 },
  { unique: true, partialFilterExpression: { 'identities.0': { $exists: true } } },
);

userSchema.pre('validate', function () {
  if (this.isModified('username')) this.usernameLower = this.username.trim().toLowerCase();
  if (this.isModified('email')) this.emailLower = this.email.trim().toLowerCase();
});

userSchema.pre('save', async function () {
  if (!this.password || !this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, env.BCRYPT_SALT_ROUNDS);
});

export const UserModel = model<User>('User', userSchema);

import z from 'zod';
import {
  emailField,
  IDENTITY_PROVIDERS,
  nameField,
  profilePictureField,
  usernameField,
} from './Fields.schema';

export const IdentitySchema = z.object({
  provider: z.enum(IDENTITY_PROVIDERS),
  providerUserId: z.string().min(1),
});

export const UserSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  username: usernameField,
  usernameLower: z.string().min(1),
  email: emailField,
  emailLower: z.string().min(1),
  password: z.string().optional(),
  emailVerified: z.boolean().default(false),
  pendingEmail: z.string().nullable().default(null),
  profilePicture: z.string().nullable().default(null),
  identities: z.array(IdentitySchema).default([]),
  watchedMovies: z.array(z.string()).default([]),
});

export const PublicUserSchema = UserSchema.pick({
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  emailVerified: true,
  profilePicture: true,
  watchedMovies: true,
}).extend({
  id: z.string(),
});

export const UpdateProfileSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  username: usernameField,
  profilePicture: profilePictureField,
});

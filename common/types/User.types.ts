import z from 'zod';
import {
  IdentitySchema,
  PublicUserSchema,
  UpdateProfileSchema,
  UserSchema,
} from '../schema/User.schema';

export type User = z.infer<typeof UserSchema>;
export type Identity = z.infer<typeof IdentitySchema>;
export type PublicUser = z.infer<typeof PublicUserSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

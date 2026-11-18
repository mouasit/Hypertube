import z from 'zod';
import { IdentitySchema, PublicUserSchema, UserSchema } from '../schema/User.schema';

export type User = z.infer<typeof UserSchema>;
export type Identity = z.infer<typeof IdentitySchema>;
export type PublicUser = z.infer<typeof PublicUserSchema>;

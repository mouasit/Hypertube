import z from 'zod';
import { IdentitySchema, PublicUserSchema, UserSchema } from '../schema/User.schema';

/** The stored user document, minus mongoose's own fields. */
export type User = z.infer<typeof UserSchema>;
export type Identity = z.infer<typeof IdentitySchema>;
/** Public shape of a user — never carries the password hash. */
export type PublicUser = z.infer<typeof PublicUserSchema>;

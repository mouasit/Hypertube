import z from 'zod';
import { LoginSchema, RegisterSchema } from '../schema/Auth.schema';

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

/** Lives in `User.types.ts`, re-exported here because the auth responses carry it. */
export type { PublicUser } from './User.types';

/** Maps a field name to an i18n key, e.g. `{ username: 'usernameAlreadyTaken' }`. */
export type FieldErrors = Partial<Record<string, string>>;

/** Every failing response from the API uses this shape. */
export type ApiError = {
  message: string;
  fieldErrors?: FieldErrors;
};

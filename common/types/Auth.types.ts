import z from 'zod';
import { LoginSchema, RegisterSchema } from '../schema/Auth.schema';

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

export type { PublicUser } from './User.types';

export type FieldErrors = Partial<Record<string, string>>;

export type ApiError = {
  message: string;
  fieldErrors?: FieldErrors;
};

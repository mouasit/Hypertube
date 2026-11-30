import z from 'zod';
import {
  LoginSchema,
  RegisterSchema,
  ResendVerificationSchema,
  VerifyEmailSchema,
} from '../schema/Auth.schema';

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type VerifyEmailInput = z.infer<typeof VerifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof ResendVerificationSchema>;

export type { PublicUser } from './User.types';

export type FieldErrors = Partial<Record<string, string>>;

export type ApiError = {
  message: string;
  fieldErrors?: FieldErrors;
};

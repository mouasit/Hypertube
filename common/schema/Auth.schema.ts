import z from 'zod';
import {
  emailField,
  nameField,
  passwordField,
  profilePictureField,
  usernameField,
} from './Fields.schema';

export const RegisterFieldsSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  username: usernameField,
  email: emailField,
  password: passwordField,
  confirmedPassword: passwordField,
  profilePicture: profilePictureField,
});

export const RegisterSchema = RegisterFieldsSchema.refine(
  (data) => data.password === data.confirmedPassword,
  { message: 'passwordsDoNotMatch', path: ['confirmedPassword'] },
);

export const LoginSchema = z.object({
  username: usernameField,
  password: passwordField,
});

export const VerifyEmailSchema = z.object({
  token: z.string().min(1),
});

export const ResendVerificationSchema = z.object({
  email: emailField,
});

export const ForgotPasswordSchema = z.object({
  email: emailField,
});

export const ResetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: passwordField,
    confirmedPassword: passwordField,
  })
  .refine((data) => data.password === data.confirmedPassword, {
    message: 'passwordsDoNotMatch',
    path: ['confirmedPassword'],
  });

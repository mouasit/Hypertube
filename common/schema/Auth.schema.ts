import z from 'zod';
import { emailField, nameField, passwordField, usernameField } from './Fields.schema';

/**
 * What a client is allowed to send. Built from the shared field rules in
 * `Fields.schema.ts`, which `User.schema.ts` builds on too, so the form and the
 * database agree on what a valid username is by construction.
 */

/**
 * The plain object shape, kept separate from `RegisterSchema` so a single field
 * can be validated on its own while the user types:
 * `RegisterFieldsSchema.shape.email.safeParse(value)`.
 */
export const RegisterFieldsSchema = z.object({
  firstName: nameField,
  lastName: nameField,
  username: usernameField,
  email: emailField,
  password: passwordField,
  confirmedPassword: passwordField,
});

export const RegisterSchema = RegisterFieldsSchema.refine(
  (data) => data.password === data.confirmedPassword,
  { message: 'passwordsDoNotMatch', path: ['confirmedPassword'] },
);

export const LoginSchema = z.object({
  username: usernameField,
  password: passwordField,
});

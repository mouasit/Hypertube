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

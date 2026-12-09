import { env } from '../config/env';
import {
  changeEmailLifetimeMs,
  resetPasswordLifetimeMs,
  verifyEmailLifetimeMs,
} from '../constants';
import { UserDocument } from '../models/User.model';
import { createAuthToken } from './authToken';
import { sendMail } from './mail';

export async function sendVerificationEmail(user: UserDocument): Promise<void> {
  const token = await createAuthToken(user._id, 'verifyEmail', verifyEmailLifetimeMs);
  const link = `${env.CLIENT_URL}/VerifyEmail?token=${token}`;

  await sendMail(
    user.email,
    'Verify your Hypertube email',
    `<p>Welcome to Hypertube!</p>
     <p>Click the link below to verify your email address:</p>
     <p><a href="${link}">Verify my email</a></p>
     <p>This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>`,
  );
}

export async function sendPasswordResetEmail(user: UserDocument): Promise<void> {
  const token = await createAuthToken(user._id, 'resetPassword', resetPasswordLifetimeMs);
  const link = `${env.CLIENT_URL}/ResetPassword?token=${token}`;

  await sendMail(
    user.email,
    'Reset your Hypertube password',
    `<p>Someone asked to reset the password of your Hypertube account.</p>
     <p>Click the link below to choose a new password:</p>
     <p><a href="${link}">Reset my password</a></p>
     <p>This link expires in 30 minutes. If you didn't ask for this, you can ignore this email: your password stays the same.</p>`,
  );
}

export async function sendChangeEmailEmail(user: UserDocument, newEmail: string): Promise<void> {
  const token = await createAuthToken(user._id, 'changeEmail', changeEmailLifetimeMs);
  const link = `${env.CLIENT_URL}/ConfirmEmail?token=${token}`;

  await sendMail(
    newEmail,
    'Confirm your new Hypertube email',
    `<p>Someone asked to use this address for a Hypertube account.</p>
     <p>Click the link below to confirm it:</p>
     <p><a href="${link}">Confirm my new email</a></p>
     <p>This link expires in 24 hours. If you didn't ask for this, you can ignore this email.</p>`,
  );
}

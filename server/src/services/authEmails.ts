import { env } from '../config/env';
import { UserDocument } from '../models/User.model';
import { createAuthToken } from './authToken';
import { sendMail } from './mail';

const VERIFY_EMAIL_LIFETIME_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function sendVerificationEmail(user: UserDocument): Promise<void> {
  const token = await createAuthToken(user._id, 'verifyEmail', VERIFY_EMAIL_LIFETIME_MS);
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

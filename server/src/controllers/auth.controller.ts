import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  ForgotPasswordSchema,
  LoginSchema,
  RegisterSchema,
  ResendVerificationSchema,
  ResetPasswordSchema,
  VerifyEmailSchema,
} from '../../../common/schema/Auth.schema';
import { env } from '../config/env';
import { sessionCookieName } from '../constants';
import { UserModel } from '../models/User.model';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/authEmails';
import { consumeAuthToken } from '../services/authToken';
import {
  buildAuthorizeUrl,
  exchangeCodeForToken,
  fetchFortyTwoProfile,
  FORTY_TWO_CDN_URL,
  saveFortyTwoPicture,
} from '../services/fortyTwo';
import {
  buildGoogleAuthorizeUrl,
  exchangeGoogleCodeForToken,
  fetchGoogleProfile,
  makeUsernameFromGoogleEmail,
} from '../services/google';
import { findOrCreateOAuthUser } from '../services/oauthUser';
import { verifyPassword } from '../utils/password';
import {
  deleteProfilePicture,
  getProfilePictureError,
  saveProfilePicture,
} from '../utils/profilePicture';
import {
  destroyAllUserSessions,
  destroySession,
  saveSession,
  startUserSession,
} from '../utils/session';
import { toDuplicateFieldErrors, toFieldErrors, toPublicUser } from '../utils/user';

export async function register(req: Request, res: Response) {
  const parsedBody = RegisterSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { firstName, lastName, username, email, password } = parsedBody.data;

  const pictureDataUrl = parsedBody.data.profilePicture;
  const pictureError = pictureDataUrl ? getProfilePictureError(pictureDataUrl) : null;
  if (pictureError) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: { profilePicture: pictureError },
    });
  }

  let profilePicture: string | null = null;
  try {
    if (pictureDataUrl) profilePicture = await saveProfilePicture(pictureDataUrl);
    const user = await UserModel.create({
      firstName,
      lastName,
      username,
      email,
      password,
      profilePicture,
    });
    await sendVerificationEmail(user).catch((error) =>
      console.error('verification email failed:', error),
    );
    return res.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    if (profilePicture) await deleteProfilePicture(profilePicture);

    const duplicateFieldErrors = toDuplicateFieldErrors(error);
    if (duplicateFieldErrors) {
      return res.status(409).json({
        message: 'validationFailed',
        fieldErrors: duplicateFieldErrors,
      });
    }

    console.error('register failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function login(req: Request, res: Response) {
  const parsedBody = LoginSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { username, password } = parsedBody.data;

  try {
    const user = await UserModel.findOne({ usernameLower: username.trim().toLowerCase() }).select(
      '+password',
    );
    if (!user || !(await verifyPassword(user, password))) {
      return res.status(401).json({ message: 'invalidCredentials' });
    }
    if (!user.emailVerified) {
      return res.status(403).json({ message: 'emailNotVerified' });
    }
    await startUserSession(req, user);
    return res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    console.error('login failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function verifyEmail(req: Request, res: Response) {
  const parsedBody = VerifyEmailSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ message: 'invalidOrExpiredLink' });
  }

  try {
    const userId = await consumeAuthToken(parsedBody.data.token, 'verifyEmail');
    if (!userId) return res.status(400).json({ message: 'invalidOrExpiredLink' });

    await UserModel.updateOne({ _id: userId }, { emailVerified: true });
    return res.status(200).json({ message: 'emailVerified' });
  } catch (error) {
    console.error('verify email failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function resendVerification(req: Request, res: Response) {
  const parsedBody = ResendVerificationSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  try {
    const user = await UserModel.findOne({
      emailLower: parsedBody.data.email.trim().toLowerCase(),
    });
    if (user && !user.emailVerified) {
      sendVerificationEmail(user).catch((error) =>
        console.error('resend verification email failed:', error),
      );
    }
    return res.status(200).json({ message: 'verificationEmailSent' });
  } catch (error) {
    console.error('resend verification failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function forgotPassword(req: Request, res: Response) {
  const parsedBody = ForgotPasswordSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  try {
    const user = await UserModel.findOne({
      emailLower: parsedBody.data.email.trim().toLowerCase(),
    });
    if (user) {
      sendPasswordResetEmail(user).catch((error) =>
        console.error('password reset email failed:', error),
      );
    }
    return res.status(200).json({ message: 'passwordResetEmailSent' });
  } catch (error) {
    console.error('forgot password failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function resetPassword(req: Request, res: Response) {
  const parsedBody = ResetPasswordSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      message: 'validationFailed',
      fieldErrors: toFieldErrors(parsedBody.error),
    });
  }

  const { token, password } = parsedBody.data;

  try {
    const userId = await consumeAuthToken(token, 'resetPassword');
    if (!userId) return res.status(400).json({ message: 'invalidOrExpiredLink' });

    const user = await UserModel.findById(userId);
    if (!user) return res.status(400).json({ message: 'invalidOrExpiredLink' });

    user.password = password;
    user.emailVerified = true;
    await user.save();

    await destroyAllUserSessions(user._id);
    return res.status(200).json({ message: 'passwordChanged' });
  } catch (error) {
    console.error('reset password failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export function me(req: Request, res: Response) {
  return res.status(200).json({ user: toPublicUser(req.user!) });
}

export async function logout(req: Request, res: Response) {
  try {
    await destroySession(req);
    res.clearCookie(sessionCookieName);
    return res.status(204).end();
  } catch (error) {
    console.error('logout failed:', error);
    return res.status(500).json({ message: 'somethingWentWrong' });
  }
}

export async function startFortyTwoLogin(req: Request, res: Response) {
  try {
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;
    await saveSession(req);
    const fortyTwoAuthorizeUrl = buildAuthorizeUrl(state);
    res.redirect(fortyTwoAuthorizeUrl);
  } catch (error) {
    console.error('Could not start 42 login:', error);
    res.redirect(`${env.CLIENT_URL}/Login?error=oauthFailed`);
  }
}

export async function finishFortyTwoLogin(req: Request, res: Response) {
  const { code, state } = req.query;
  const expectedState = req.session.oauthState;
  delete req.session.oauthState;
  if (typeof code !== 'string' || !expectedState || state !== expectedState) {
    return res.redirect(`${env.CLIENT_URL}/Login?error=oauthFailed`);
  }

  try {
    const accessToken = await exchangeCodeForToken(code);
    const profile = await fetchFortyTwoProfile(accessToken);

    const user = await findOrCreateOAuthUser('42', {
      providerUserId: String(profile.id),
      email: profile.email,
      username: profile.login,
      firstName: profile.first_name,
      lastName: profile.last_name,
      profilePicture: profile.image.link,
    });

    const currentPicture = user.profilePicture;
    if (currentPicture !== null && currentPicture.startsWith(FORTY_TWO_CDN_URL)) {
      user.profilePicture = await saveFortyTwoPicture(currentPicture, accessToken);
      await user.save();
    }

    await startUserSession(req, user);
    res.redirect(env.CLIENT_URL);
  } catch (error) {
    console.error('42 login failed:', error);
    res.redirect(`${env.CLIENT_URL}/Login?error=oauthFailed`);
  }
}

export async function startGoogleLogin(req: Request, res: Response) {
  const loginPageWithGoogleError = `${env.CLIENT_URL}/Login?error=googleLoginFailed`;

  try {
    const randomState = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = randomState;
    await saveSession(req);

    const googleAuthorizeUrl = buildGoogleAuthorizeUrl(randomState);
    res.redirect(googleAuthorizeUrl);
  } catch (error) {
    console.error('Could not start Google login:', error);
    res.redirect(loginPageWithGoogleError);
  }
}

export async function finishGoogleLogin(req: Request, res: Response) {
  const loginPageWithGoogleError = `${env.CLIENT_URL}/Login?error=googleLoginFailed`;

  const codeFromGoogle = req.query.code;
  const stateFromGoogle = req.query.state;
  const stateSavedInSession = req.session.oauthState;
  delete req.session.oauthState;

  const codeIsMissing = typeof codeFromGoogle !== 'string';
  const stateWasNeverSaved = !stateSavedInSession;
  const stateDoesNotMatch = stateFromGoogle !== stateSavedInSession;
  if (codeIsMissing || stateWasNeverSaved || stateDoesNotMatch) {
    return res.redirect(loginPageWithGoogleError);
  }

  try {
    const googleAccessToken = await exchangeGoogleCodeForToken(codeFromGoogle);
    const googleProfile = await fetchGoogleProfile(googleAccessToken);

    if (!googleProfile.email_verified) {
      console.error('Google login refused: the Google email is not verified');
      return res.redirect(loginPageWithGoogleError);
    }

    const usernameFromEmail = makeUsernameFromGoogleEmail(googleProfile.email);
    const firstName = googleProfile.given_name || usernameFromEmail;
    const lastName = googleProfile.family_name || firstName;
    const profilePicture = googleProfile.picture || null;

    const user = await findOrCreateOAuthUser('google', {
      providerUserId: googleProfile.sub,
      email: googleProfile.email,
      username: usernameFromEmail,
      firstName: firstName,
      lastName: lastName,
      profilePicture: profilePicture,
    });

    await startUserSession(req, user);
    res.redirect(env.CLIENT_URL);
  } catch (error) {
    console.error('Google login failed:', error);
    res.redirect(loginPageWithGoogleError);
  }
}

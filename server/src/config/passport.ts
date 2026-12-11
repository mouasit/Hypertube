import passport from 'passport';
import { Strategy as FortyTwoStrategy } from 'passport-42';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import {
  FORTY_TWO_CDN_URL,
  FortyTwoProfileSchema,
  saveFortyTwoPicture,
} from '../services/fortyTwo';
import { GoogleProfileSchema, makeUsernameFromGoogleEmail } from '../services/google';
import { findOrCreateOAuthUser } from '../services/oauthUser';
import { env } from './env';


type Done = (error: unknown, user?: Express.User | false) => void;

async function verifyFortyTwoUser(
  accessToken: string,
  _refreshToken: string,
  passportProfile: { _json: unknown },
  done: Done,
) {
  try {
    const profile = FortyTwoProfileSchema.parse(passportProfile._json);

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

    done(null, user);
  } catch (error) {
    done(error);
  }
}

const fortyTwoStrategy = new FortyTwoStrategy(
  {
    clientID: env.FORTY_TWO_CLIENT_ID,
    clientSecret: env.FORTY_TWO_CLIENT_SECRET,
    callbackURL: env.FORTY_TWO_CALLBACK_URL,
    state: true, 
  },
  verifyFortyTwoUser,
);


async function verifyGoogleUser(
  _accessToken: string,
  _refreshToken: string,
  passportProfile: { _json: unknown },
  done: Done,
) {
  try {
    const profile = GoogleProfileSchema.parse(passportProfile._json);

    if (!profile.email_verified) {
      console.error('Google login refused: the Google email is not verified');
      done(null, false);
      return;
    }

    const usernameFromEmail = makeUsernameFromGoogleEmail(profile.email);
    const firstName = profile.given_name || usernameFromEmail;
    const lastName = profile.family_name || firstName;
    const profilePicture = profile.picture || null;

    const user = await findOrCreateOAuthUser('google', {
      providerUserId: profile.sub,
      email: profile.email,
      username: usernameFromEmail,
      firstName: firstName,
      lastName: lastName,
      profilePicture: profilePicture,
    });

    done(null, user);
  } catch (error) {
    done(error);
  }
}

const googleStrategy = new GoogleStrategy(
  {
    clientID: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    callbackURL: env.GOOGLE_CALLBACK_URL,
    scope: ['openid', 'email', 'profile'],
    state: true,
  },
  verifyGoogleUser,
);

passport.use(fortyTwoStrategy);
passport.use(googleStrategy);

export default passport;

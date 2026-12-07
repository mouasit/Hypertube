import z from 'zod';
import { env } from '../config/env';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_PROFILE_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

const GoogleTokenSchema = z.object({
  access_token: z.string(),
});

const GoogleProfileSchema = z.object({
  sub: z.string(),
  email: z.email(),
  email_verified: z.boolean(),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
  picture: z.string().optional(),
});

export type GoogleProfile = z.infer<typeof GoogleProfileSchema>;

export function buildGoogleAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    state: state,
  });

  const googleAuthorizeUrl = `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`;
  return googleAuthorizeUrl;
}

export async function exchangeGoogleCodeForToken(code: string): Promise<string> {
  const requestBody = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    code: code,
    redirect_uri: env.GOOGLE_CALLBACK_URL,
  });

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: requestBody.toString(),
  });

  if (!response.ok) {
    throw new Error(`Google token exchange failed with status ${response.status}`);
  }

  const responseJson = await response.json();
  const tokenData = GoogleTokenSchema.parse(responseJson);
  return tokenData.access_token;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const response = await fetch(GOOGLE_PROFILE_URL, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`Google profile fetch failed with status ${response.status}`);
  }

  const responseJson = await response.json();
  const googleProfile = GoogleProfileSchema.parse(responseJson);
  return googleProfile;
}

export function makeUsernameFromGoogleEmail(email: string): string {
  const partBeforeAt = email.split('@')[0];
  const onlyAllowedCharacters = partBeforeAt.replace(/[^a-zA-Z0-9_.-]/g, '');

  if (onlyAllowedCharacters.length === 0) {
    return 'user';
  }
  return onlyAllowedCharacters;
}

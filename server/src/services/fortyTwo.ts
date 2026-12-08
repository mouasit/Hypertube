import z from 'zod';
import { env } from '../config/env';
import { saveProfilePictureBuffer } from '../utils/profilePicture';

const FORTY_TWO_URL = 'https://api.intra.42.fr';
export const FORTY_TWO_CDN_URL = 'https://cdn.intra.42.fr/';

const FortyTwoTokenSchema = z.object({
  access_token: z.string(),
});

const FortyTwoProfileSchema = z.object({
  id: z.number(),
  login: z.string(),
  email: z.email(),
  first_name: z.string(),
  last_name: z.string(),
  image: z.object({ link: z.string().nullable() }),
});
export function buildAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.FORTY_TWO_CLIENT_ID,
    redirect_uri: env.FORTY_TWO_CALLBACK_URL,
    response_type: 'code',
    scope: 'public',
    state,
  });
  return `${FORTY_TWO_URL}/oauth/authorize?${params}`;
}

export type FortyTwoProfile = z.infer<typeof FortyTwoProfileSchema>;

export async function exchangeCodeForToken(code: string): Promise<string> {
  const response = await fetch(`${FORTY_TWO_URL}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: env.FORTY_TWO_CLIENT_ID,
      client_secret: env.FORTY_TWO_CLIENT_SECRET,
      code,
      redirect_uri: env.FORTY_TWO_CALLBACK_URL,
    }),
  });
  if (!response.ok) throw new Error(`42 token exchange failed: ${response.status}`);

  const data = FortyTwoTokenSchema.parse(await response.json());
  return data.access_token;
}

export async function fetchFortyTwoProfile(accessToken: string): Promise<FortyTwoProfile> {
  const response = await fetch(`${FORTY_TWO_URL}/v2/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error(`42 profile fetch failed: ${response.status}`);

  return FortyTwoProfileSchema.parse(await response.json());
}

export async function saveFortyTwoPicture(
  pictureUrl: string,
  accessToken: string,
): Promise<string | null> {
  try {
    const response = await fetch(pictureUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      console.error(`42 picture download failed: ${response.status}`);
      return null;
    }

    const pictureBytes = await response.arrayBuffer();
    const picture = Buffer.from(pictureBytes);
    const savedPictureUrl = await saveProfilePictureBuffer(picture);
    return savedPictureUrl;
  } catch (error) {
    console.error('Could not save 42 picture:', error);
    return null;
  }
}

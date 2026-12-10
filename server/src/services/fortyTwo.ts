import z from 'zod';
import { saveProfilePictureBuffer } from '../utils/profilePicture';

export const FORTY_TWO_CDN_URL = 'https://cdn.intra.42.fr/';

export const FortyTwoProfileSchema = z.object({
  id: z.number(),
  login: z.string(),
  email: z.email(),
  first_name: z.string(),
  last_name: z.string(),
  image: z.object({ link: z.string().nullable() }),
});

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

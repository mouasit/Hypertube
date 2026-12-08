import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { PROFILE_PICTURE_MAX_BYTES } from '../../../common/schema/Fields.schema';
import { uploadsDir, uploadsUrlPrefix } from '../constants';

type ImageExtension = 'jpg' | 'png' | 'webp';

function decodeDataUrl(dataUrl: string): Buffer {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Buffer.from(base64, 'base64');
}

// The `data:image/...` label is chosen by the sender, so the first bytes of the
// file are the only thing that says what it really is.
function detectImageExtension(buffer: Buffer): ImageExtension | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function getProfilePictureError(
  dataUrl: string,
): 'imageTooLarge' | 'imageTypeNotAllowed' | null {
  const buffer = decodeDataUrl(dataUrl);
  if (buffer.length > PROFILE_PICTURE_MAX_BYTES) return 'imageTooLarge';
  if (!detectImageExtension(buffer)) return 'imageTypeNotAllowed';
  return null;
}

export async function saveProfilePicture(dataUrl: string): Promise<string> {
  const buffer = decodeDataUrl(dataUrl);
  return saveProfilePictureBuffer(buffer);
}

export async function saveProfilePictureBuffer(buffer: Buffer): Promise<string> {
  if (buffer.length > PROFILE_PICTURE_MAX_BYTES) throw new Error('profile picture too large');
  const extension = detectImageExtension(buffer);
  if (!extension) throw new Error('saveProfilePicture: not a JPG, PNG or WebP image');

  await mkdir(uploadsDir, { recursive: true });
  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadsDir, fileName), buffer);
  return `${uploadsUrlPrefix}/${fileName}`;
}

export async function deleteProfilePicture(url: string): Promise<void> {
  if (!url.startsWith(`${uploadsUrlPrefix}/`)) return;
  const fileName = path.basename(url);
  await unlink(path.join(uploadsDir, fileName)).catch(() => {});
}

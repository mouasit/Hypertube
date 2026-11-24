import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const UPLOADS_URL_PREFIX = '/uploads';

type ImageExtension = 'jpg' | 'png' | 'webp';

export function decodeDataUrl(dataUrl: string): Buffer {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Buffer.from(base64, 'base64');
}

// The `data:image/...` label is chosen by the sender, so the first bytes of the
// file are the only thing that says what it really is.
export function detectImageExtension(buffer: Buffer): ImageExtension | null {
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

export async function saveProfilePicture(
  buffer: Buffer,
  extension: ImageExtension,
): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(UPLOADS_DIR, fileName), buffer);
  return `${UPLOADS_URL_PREFIX}/${fileName}`;
}

export async function deleteProfilePicture(url: string): Promise<void> {
  const fileName = path.basename(url);
  await unlink(path.join(UPLOADS_DIR, fileName)).catch(() => {});
}

import { spawn } from 'node:child_process';
import { extname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { browserPlayableExtensions, ffmpegArgs } from '../../constants';
import type { Readable, Writable } from 'node:stream';

export function isBrowserPlayable({ videoPath }: { videoPath: string }): boolean {
  return browserPlayableExtensions.includes(extname(videoPath).toLowerCase());
}

export function getVideoContentType({ videoPath }: { videoPath: string }): string {
  return extname(videoPath).toLowerCase() === '.webm' ? 'video/webm' : 'video/mp4';
}

export async function streamConvertedVideo({
  input,
  output,
}: {
  input: Readable;
  output: Writable;
}): Promise<void> {
  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'pipe', 'inherit'] });
  ffmpeg.on('error', (error: Error) => console.log(`[ffmpeg] ${error.message}`));

  pipeline(input, ffmpeg.stdin).catch(() => {});
  try {
    await pipeline(ffmpeg.stdout, output);
  } finally {
    ffmpeg.kill();
  }
}

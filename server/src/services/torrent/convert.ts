import { spawn } from 'node:child_process';
import { extname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import z from 'zod';
import { logTorrent } from './utils';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import type { Readable, Writable } from 'node:stream';

export type VideoCodecs = {
  video: string | null; // e.g. "h264", "hevc" (null = unknown)
  audio: string | null; // e.g. "aac", "ac3", "dts" (null = unknown or no audio)
};

// what every browser plays as is: everything else (.mkv, .avi, .mov...) goes through ffmpeg
const BROWSER_PLAYABLE_EXTENSIONS: string[] = ['.mp4', '.m4v', '.webm'];
const COPYABLE_VIDEO_CODECS: string[] = ['h264']; // fine inside an mp4 for every browser: no re-encoding
const COPYABLE_AUDIO_CODECS: string[] = ['aac', 'mp3'];
const STDERR_KEEP_BYTES: number = 2000; // the end of ffmpeg's error output, for the logs

const FfprobeOutputSchema = z.object({
  streams: z.array(z.object({ codec_type: z.string(), codec_name: z.string().optional() })),
});

export function isBrowserPlayable({ videoPath }: { videoPath: string }): boolean {
  return BROWSER_PLAYABLE_EXTENSIONS.includes(extname(videoPath).toLowerCase());
}

export function getVideoContentType({ videoPath }: { videoPath: string }): string {
  return extname(videoPath).toLowerCase() === '.webm' ? 'video/webm' : 'video/mp4';
}

// true = this program runs (e.g. "ffmpeg -version"). false = not installed (or not in the PATH)
export function isProgramInstalled({ program }: { program: string }): Promise<boolean> {
  return new Promise((resolve) => {
    const child: ChildProcessWithoutNullStreams = spawn(program, ['-version']);
    child.on('error', () => resolve(false));
    child.on('close', (code: number | null) => resolve(code === 0));
  });
}

// the codecs of the video, read by ffprobe from its first bytes (the start of the file is enough)
export async function probeVideoCodecs({ head }: { head: Buffer }): Promise<VideoCodecs> {
  const ffprobe: ChildProcessWithoutNullStreams = spawn('ffprobe', [
    '-v',
    'error',
    '-show_streams',
    '-of',
    'json',
    '-i',
    'pipe:0',
  ]);
  const stdoutChunks: Buffer[] = [];
  ffprobe.stdout.on('data', (chunk: Buffer) => stdoutChunks.push(chunk));
  ffprobe.stdin.on('error', () => {}); // ffprobe can stop reading early (it has seen enough): not an error
  ffprobe.stdin.end(head);

  await new Promise<void>((resolve, reject) => {
    ffprobe.on('error', reject); // ffprobe not installed
    ffprobe.on('close', () => resolve());
  });

  const parsedOutput = FfprobeOutputSchema.safeParse(
    JSON.parse(Buffer.concat(stdoutChunks).toString('utf8') || '{}'),
  );
  if (!parsedOutput.success) return { video: null, audio: null };
  const { streams } = parsedOutput.data;
  return {
    video: streams.find((stream) => stream.codec_type === 'video')?.codec_name ?? null,
    audio: streams.find((stream) => stream.codec_type === 'audio')?.codec_name ?? null,
  };
}

// copy what the browser already understands (fast), re-encode only the rest (slow, CPU)
function getFfmpegArgs({
  isVideoCopied,
  isAudioCopied,
}: {
  isVideoCopied: boolean;
  isAudioCopied: boolean;
}): string[] {
  return [
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    'pipe:0', // input: the video bytes, in order, while they download
    '-map',
    '0:v:0', // the first video stream
    '-map',
    '0:a:0?', // the first audio stream, if there is one
    ...(isVideoCopied
      ? ['-c:v', 'copy']
      : ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']),
    ...(isAudioCopied ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-ac', '2', '-b:a', '160k']),
    // fragmented mp4: small self-contained parts, playable before the end exists (a normal mp4 needs its end)
    '-movflags',
    'frag_keyframe+empty_moov+default_base_moof',
    '-f',
    'mp4',
    'pipe:1', // output: to the browser
  ];
}

// input (the original video) → ffmpeg → output (the browser), as a playable mp4, while it downloads.
// signal aborted (the browser left) → ffmpeg is killed: no process left running for nobody
export async function streamConvertedVideo({
  input,
  output,
  codecs,
  signal,
}: {
  input: Readable;
  output: Writable;
  codecs: VideoCodecs;
  signal: AbortSignal;
}): Promise<void> {
  const isVideoCopied: boolean = COPYABLE_VIDEO_CODECS.includes(codecs.video ?? '');
  const isAudioCopied: boolean = COPYABLE_AUDIO_CODECS.includes(codecs.audio ?? '');
  const ffmpeg: ChildProcessWithoutNullStreams = spawn(
    'ffmpeg',
    getFfmpegArgs({ isVideoCopied, isAudioCopied }),
  );
  logTorrent(
    `ffmpeg started (pid ${ffmpeg.pid}): video ${codecs.video ?? '?'} → ${isVideoCopied ? 'copy' : 'h264'}, audio ${codecs.audio ?? 'none'} → ${isAudioCopied ? 'copy' : 'aac'}`,
  );

  let stderrTail: string = '';
  ffmpeg.stderr.on('data', (chunk: Buffer) => {
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-STDERR_KEEP_BYTES);
  });
  const exitCode: Promise<number | null> = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject); // ffmpeg not installed
    ffmpeg.on('close', (code: number | null) => resolve(code));
  });
  exitCode.catch(() => {}); // handled below: don't crash the server before we await it

  const handleAbortKillFfmpeg = (): void => {
    ffmpeg.kill('SIGKILL');
  };
  signal.addEventListener('abort', handleAbortKillFfmpeg, { once: true });

  // ffmpeg stopped reading (killed, or finished early): the input side just stops, that's normal
  pipeline(input, ffmpeg.stdin).catch(() => {});
  try {
    await pipeline(ffmpeg.stdout, output);
  } finally {
    signal.removeEventListener('abort', handleAbortKillFfmpeg);
    if (ffmpeg.exitCode === null) ffmpeg.kill('SIGKILL'); // the browser left mid-stream: stop converting
  }

  const code: number | null = await exitCode;
  if (code !== 0 && !signal.aborted)
    throw new Error(`ffmpeg failed (exit ${code}): ${stderrTail.trim() || 'no error output'}`);
  logTorrent(`ffmpeg done (pid ${ffmpeg.pid}, exit ${code})`);
}

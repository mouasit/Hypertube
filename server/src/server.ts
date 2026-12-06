import { mkdir } from 'node:fs/promises';
import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { startCleanup } from './services/cleanup';
import { isProgramInstalled } from './services/torrent/convert';

// a forgotten promise must not kill the whole server (and every movie being watched): log it
process.on('unhandledRejection', (reason: unknown) => {
  console.error('❌ Unhandled promise rejection:', reason);
});

async function startServer() {
  try {
    await connectDB();
  } catch (error) {
    console.error('❌ Could not connect to MongoDB:', error);
    process.exit(1);
  }

  // check what the movies need now, not when the first viewer arrives
  try {
    await mkdir(env.DOWNLOADS_PATH, { recursive: true });
  } catch (error) {
    console.error(`❌ Could not create DOWNLOADS_PATH (${env.DOWNLOADS_PATH}):`, error);
    process.exit(1);
  }
  for (const program of ['ffmpeg', 'ffprobe']) {
    if (!(await isProgramInstalled({ program })))
      console.warn(
        `⚠️ ${program} is not installed: .mkv/.avi/.mov movies won't play (.mp4 still will)`,
      );
  }

  startCleanup();

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  });
}

startServer();

import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { startCleanup } from './services/cleanup';

async function startServer() {
  try {
    await connectDB();
  } catch (error) {
    console.error('❌ Could not connect to MongoDB:', error);
    process.exit(1);
  }

  startCleanup();

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  });
}

startServer();

import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

async function startServer() {
  try {
    await connectDB();
  } catch (error) {
    console.error('❌ Could not connect to MongoDB:', error);
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
    console.warn(
      '⚠️  SECURITY GAP: PATCH /users/:id has no auth, anyone can edit any profile. Replace the id with the session user.',
    );
  });
}

startServer();

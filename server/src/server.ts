import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

async function startServer() {
  // Connecting first means the server never accepts a request it cannot serve:
  // a bad URI fails loudly at boot instead of as a 500 on someone's register.
  try {
    await connectDB();
  } catch (error) {
    console.error('❌ Could not connect to MongoDB:', error);
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  });
}

startServer();

import 'dotenv/config';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import authRoutes from './routes/auth.routes';
import moviesRoutes from './routes/movies.routes';

// import { authMiddleware } from './middlewares/auth.middleware';

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: ['http://129.0.0.1:5500', 'http://localhost:5173'],
  }),
);
app.use('/auth', authRoutes);
app.use('/movies', moviesRoutes);
// app.use('/api', authMiddleware);

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ message: 'invalidRequestBody' });
  }

  console.error('unhandled error:', error);
  return res.status(500).json({ message: 'somethingWentWrong' });
});

export default app;

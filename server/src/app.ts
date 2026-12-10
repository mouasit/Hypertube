import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import passport from './config/passport';
import { sessionMiddleware } from './config/session';
import { uploadsDir, uploadsUrlPrefix } from './constants';
import apiRoutes from './routes/api.routes';
import authRoutes from './routes/auth.routes';
import commentsRoutes from './routes/comments.routes';
import moviesRoutes from './routes/movies.routes';
import streamRoutes from './routes/stream.routes';
import subtitlesRoutes from './routes/subtitles.routes';
import usersRoutes from './routes/users.routes';

const app = express();
app.use(
  cors({
    origin: ['http://129.0.0.1:5500', 'http://localhost:5173'],
    credentials: true,
  }),
);
app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(['/auth/register', '/users'], express.json({ limit: '9mb' }));
app.use(express.json());
app.use(
  uploadsUrlPrefix,
  express.static(uploadsDir, {
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
);
app.use('/auth', authRoutes);
app.use('/movies', moviesRoutes);
app.use('/users', usersRoutes);
app.use('/api', apiRoutes);
app.use('/comments', commentsRoutes);
app.use('/stream', streamRoutes);
app.use('/subtitles', subtitlesRoutes);

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ message: 'invalidRequestBody' });
  }
  if (error instanceof Error && 'type' in error && error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'requestTooLarge' });
  }

  console.error('unhandled error:', error);
  return res.status(500).json({ message: 'somethingWentWrong' });
});

export default app;

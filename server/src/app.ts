import 'dotenv/config';
import cors from 'cors';
import express from 'express';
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

export default app;

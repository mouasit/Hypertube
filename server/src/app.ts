import express from 'express';
import authRoutes from './routes/auth.routes';
import cors from 'cors';

// import { authMiddleware } from './middlewares/auth.middleware';

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: ['http://129.0.0.1:5500'],
  }),
);
app.use('/auth', authRoutes);
// app.use('/api', authMiddleware);

export default app;

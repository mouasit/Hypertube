import express from 'express';
import authRoutes from './routes/auth.routes';
import { authMiddleware } from './middlewares/auth.middleware';

const app = express();

app.use(express.json());

app.use('/auth', authRoutes);
app.use('/api', authMiddleware);

export default app;

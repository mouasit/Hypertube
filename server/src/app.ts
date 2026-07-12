import express from 'express';
import { authMiddleware } from './middlewares/auth.middleware';
import authRoutes from './routes/auth.routes';

const app = express();

app.use(express.json());

app.use('/auth', authRoutes);
app.use('/api', authMiddleware);

export default app;

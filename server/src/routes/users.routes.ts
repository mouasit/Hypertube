import { Router } from 'express';
import { updateProfile } from '../controllers/users.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.patch('/:id', requireAuth, updateProfile);

export default router;

import { Router } from 'express';
import {
  confirmEmailChange,
  requestEmailChange,
  updateProfile,
} from '../controllers/users.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.post('/me/email', requireAuth, requestEmailChange);
router.post('/email/confirm', confirmEmailChange);
router.patch('/:id', requireAuth, updateProfile);

export default router;

import { Router } from 'express';
import { updateProfile } from '../controllers/users.controller';

const router = Router();

router.patch('/:id', updateProfile);

export default router;

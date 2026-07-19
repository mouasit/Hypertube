import { Router } from 'express';
import { authorizated42, authorization42, login, register } from '../controllers/auth.controller';

const router = Router();

// router.post('/login', login);
// router.post('/register', register);

router.get('/42', authorization42);
router.get('/callback', authorizated42);

export default router;

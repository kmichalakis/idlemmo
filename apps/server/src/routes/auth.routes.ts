import { Router } from 'express';
import { register, login, guestLogin } from '../controllers/auth.controller';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/guest', guestLogin);

export default router;

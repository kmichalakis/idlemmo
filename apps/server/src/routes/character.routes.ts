import { Router } from 'express';
import { createCharacter, getCharacters } from '../controllers/character.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.post('/', createCharacter);
router.get('/', getCharacters);

export default router;

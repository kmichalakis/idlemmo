
import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { startCraft, cancelCraft, collectCraft, getRecipes } from '../controllers/crafting.controller';

const router = Router();

router.get('/recipes', authenticateToken, getRecipes); // All recipes
router.post('/start', authenticateToken, startCraft);
router.post('/cancel', authenticateToken, cancelCraft);
router.post('/collect', authenticateToken, collectCraft);

export default router;

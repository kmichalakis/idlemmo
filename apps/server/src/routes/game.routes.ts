import { Router } from 'express';
import * as GameController from '../controllers/game.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// Game Actions
router.post('/action/start', authenticateToken, GameController.startAction);
router.post('/action/collect', authenticateToken, GameController.collectRewards);
router.post('/teleport', authenticateToken, GameController.teleport);

// Map
router.get('/map', authenticateToken, GameController.getMapLocations);
router.post('/move', authenticateToken, GameController.moveCharacter);
router.post('/item/use', authenticateToken, GameController.useItem);
router.post('/battle/start', authenticateToken, GameController.startBattle);
router.post('/discover', authenticateToken, GameController.discoverLocation);

export default router;

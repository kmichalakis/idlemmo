
import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import { getHome, createHome, buildFurniture, upgradeHome, finishUpgrade, removeFurniture } from '../controllers/home.controller';

const router = Router();

router.get('/', authenticateToken, getHome);
router.post('/create', authenticateToken, createHome);
router.post('/build', authenticateToken, buildFurniture);
router.post('/upgrade', authenticateToken, upgradeHome);
router.post('/finish-upgrade', authenticateToken, finishUpgrade);
router.post('/remove', authenticateToken, removeFurniture);

export default router;

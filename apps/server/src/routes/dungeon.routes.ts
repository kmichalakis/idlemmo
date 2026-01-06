import { Router } from 'express';
import { DungeonController } from '../controllers/dungeon.controller';

const router = Router();

router.post('/start', DungeonController.start);
router.post('/move', DungeonController.move);
router.post('/flee', DungeonController.flee);
router.post('/exit', DungeonController.exit);

export default router;

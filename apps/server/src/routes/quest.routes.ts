import { Router } from 'express';
import * as QuestController from '../controllers/quest.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/', QuestController.getQuests);
router.post('/accept', QuestController.acceptQuest);
router.post('/complete', QuestController.completeQuest);

export default router;

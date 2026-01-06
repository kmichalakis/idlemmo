
import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import * as WorkerController from '../controllers/worker.controller';

const router = Router();

router.get('/', authenticateToken, WorkerController.getWorkers);
router.post('/hire', authenticateToken, WorkerController.hireWorker);
router.post('/assign', authenticateToken, WorkerController.assignWorker);
router.post('/recall', authenticateToken, WorkerController.recallWorker);
router.post('/dismiss', authenticateToken, WorkerController.dismissWorker);
router.post('/collect', authenticateToken, WorkerController.collectWorkerRewards);

export const workerRoutes = router;

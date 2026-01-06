import { Router } from 'express';
import * as MerchantController from '../controllers/merchant.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.get('/items', MerchantController.getMerchantItems);
router.post('/buy', MerchantController.buyItem);

export default router;

import { Router } from 'express';
import * as InventoryController from '../controllers/inventory.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.post('/equip', InventoryController.equipItem);
router.post('/unequip', InventoryController.unequipItem);
router.post('/drop', InventoryController.dropItem);

export default router;

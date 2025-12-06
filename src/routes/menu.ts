import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { createMenuController, getMenuController, updateMenuController, deleteMenuController, createBulkMenuController } from '../controllers/menu.controller';

const router = Router();

// Create requires admin, get is open to authenticated users
router.post('/', authenticate, authorizeAdmin, createMenuController);
router.post('/bulk', authenticate, authorizeAdmin, createBulkMenuController);
router.get('/', authenticate, getMenuController);
router.put('/:id', authenticate, authorizeAdmin, updateMenuController);
router.delete('/:id', authenticate, authorizeAdmin, deleteMenuController);

export default router;


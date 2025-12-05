import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { createMenuController, getMenuController } from '../controllers/menu.controller';

const router = Router();

// Create requires admin, get is open to authenticated users
router.post('/', authenticate, authorizeAdmin, createMenuController);
router.get('/', authenticate, getMenuController);

export default router;


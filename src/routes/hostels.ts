import { Router } from 'express';
import { authenticate, authorizeSuperAdmin } from '../middleware/auth';
import { createHostelController, getAllHostelsController } from '../controllers/hostel.controller';

const router = Router();

// All routes require authentication and super admin role
router.use(authenticate);
router.use(authorizeSuperAdmin);

router.post('/', createHostelController);
router.get('/', getAllHostelsController);

export default router;


import { Router } from 'express';
import { authenticate, authorizeSuperAdmin } from '../middleware/auth';
import { createHostelController, getAllHostelsController, updateHostelStatusController, updateHostelController, deleteHostelController } from '../controllers/hostel.controller';

const router = Router();

// All routes require authentication and super admin role
router.use(authenticate);
router.use(authorizeSuperAdmin);

router.post('/', createHostelController);
router.get('/', getAllHostelsController);
router.put('/:id', updateHostelController);
router.patch('/:id/status', updateHostelStatusController);
router.delete('/:id', deleteHostelController);

export default router;


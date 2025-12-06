import { Router } from 'express';
import { authenticate, authorizeSuperAdmin } from '../middleware/auth';
import {
  createHostelAdminController,
  getAllHostelAdminsController,
  getSystemStatsController,
  createSuperAdminController,
  getAllSuperAdminsController,
  resetHostelAdminPasswordController,
  resetSuperAdminPasswordController,
  updateHostelAdminController,
  updateSuperAdminController,
  deleteHostelAdminController,
  deleteSuperAdminController,
} from '../controllers/admin.controller';

const router = Router();

// All routes require authentication and super admin role
router.use(authenticate);
router.use(authorizeSuperAdmin);

// Hostel Admin routes
router.post('/hostel-admin', createHostelAdminController);
router.get('/hostel-admins', getAllHostelAdminsController);
router.put('/hostel-admin/:id', updateHostelAdminController);
router.delete('/hostel-admin/:id', deleteHostelAdminController);
router.post('/hostel-admin/:id/reset-password', resetHostelAdminPasswordController);

// Super Admin routes
router.post('/super-admin', createSuperAdminController);
router.get('/super-admins', getAllSuperAdminsController);
router.put('/super-admin/:id', updateSuperAdminController);
router.delete('/super-admin/:id', deleteSuperAdminController);
router.post('/super-admin/:id/reset-password', resetSuperAdminPasswordController);

// Stats
router.get('/stats', getSystemStatsController);

export default router;


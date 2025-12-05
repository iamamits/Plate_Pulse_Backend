import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import {
  createStudentController,
  deleteStudentController,
  getStudentsController,
} from '../controllers/student.controller';

const router = Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorizeAdmin);

router.post('/', createStudentController);
router.get('/', getStudentsController);
router.delete('/:id', deleteStudentController);

export default router;


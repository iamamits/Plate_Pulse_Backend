import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import {
  createStudentController,
  deleteStudentController,
  getStudentsController,
  resetStudentPasswordController,
  suspendStudentController,
  updateStudentController,
  createBulkStudentsController,
  importExcelStudentsController,
  downloadTemplateController,
  uploadStudentPhotoController,
} from '../controllers/student.controller';

const router = Router();

// ✅ Multer configured properly (5MB limit + memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

// 🔒 All routes require auth + admin
router.use(authenticate);
router.use(authorizeAdmin);

// CRUD
router.post('/', createStudentController);
router.get('/', getStudentsController);
router.put('/:id', updateStudentController);
router.delete('/:id', deleteStudentController);

// Actions
router.post('/:id/reset-password', resetStudentPasswordController);
router.patch('/:id/suspend', suspendStudentController);

// Bulk operations
router.post('/bulk', createBulkStudentsController);
router.post('/import-excel', upload.single('file'), importExcelStudentsController);

// ⭐ Photo Upload Route — Cloudflare Works Here
router.post('/:id/photo', upload.single('photo'), uploadStudentPhotoController);

// Excel template download
router.get('/template', downloadTemplateController);

export default router;

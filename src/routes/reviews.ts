import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { createReviewController, getReviewsController, deleteReviewController, updateReviewController, checkReviewStatusController, getAbsentStudentsController } from '../controllers/review.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/', createReviewController);
router.get('/', getReviewsController);
router.get('/check', checkReviewStatusController);
router.get('/absent', getAbsentStudentsController);
router.put('/:id', updateReviewController);
router.delete('/:id', deleteReviewController);

export default router;


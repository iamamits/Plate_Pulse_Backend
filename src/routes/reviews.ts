import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createReviewController, getReviewsController } from '../controllers/review.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/', createReviewController);
router.get('/', getReviewsController);

export default router;


import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { analyzeSentimentController, getAnalyticsController, getFoodAnalysisController } from '../controllers/ai.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/sentiment', analyzeSentimentController);
router.get('/analytics', getAnalyticsController);
router.get('/food-analysis', getFoodAnalysisController);

export default router;


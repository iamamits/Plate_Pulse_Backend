import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  analyzeSentiment,
  generateInsights,
  getFoodAnalysis
} from '../services/ai.service';

import { getReviewsByHostel } from '../services/review.service';
import { z } from 'zod';

// Validation schema
const sentimentSchema = z.object({
  text: z.string().min(1, 'Text is required'),
});

/**
 * POST /ai/sentiment
 * Analyze sentiment of text
 */
export const analyzeSentimentController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = sentimentSchema.parse(req.body);
    const sentiment = await analyzeSentiment(validatedData.text);
    res.json({ sentiment, text: validatedData.text });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to analyze sentiment' });
  }
};

/**
 * GET /ai/analytics?hostel_id=
 * Get AI-generated insights for a hostel
 */
export const getAnalyticsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const hostel_id = (req.query.hostel_id as string) || req.user.hostel_id;

    if (!hostel_id) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // Hostel admin can only view analytics for their own hostel
    if (req.user.role === 1 && req.user.hostel_id !== hostel_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const reviews = await getReviewsByHostel(hostel_id);

    // Calculate statistics
    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;
    const avgSentiment = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + (r.sentiment || 0), 0) / totalReviews
      : 0;

    const positiveReviews = reviews.filter((r) => (r.sentiment || 0) > 0.3).length;
    const negativeReviews = reviews.filter((r) => (r.sentiment || 0) < -0.3).length;
    const neutralReviews = totalReviews - positiveReviews - negativeReviews;

    // Generate insights
    const insights = await generateInsights(hostel_id, reviews);

    res.json({
      hostel_id,
      statistics: {
        totalReviews,
        avgRating: parseFloat(avgRating.toFixed(2)),
        avgSentiment: parseFloat(avgSentiment.toFixed(3)),
        positiveReviews,
        negativeReviews,
        neutralReviews,
      },
      insights,
      recentReviews: reviews.slice(0, 10), // Last 10 reviews
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate analytics' });
  }
};

/**
 * GET /ai/food-analysis?hostel_id=
 * Get food item analysis (Hostel Admin only)
 */
export const getFoodAnalysisController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const hostel_id = (req.query.hostel_id as string) || req.user.hostel_id;

    if (!hostel_id) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // Hostel admin can only view analysis for their own hostel
    if (req.user.role === 1 && req.user.hostel_id !== hostel_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { getFoodAnalysis } = await import('../services/ai.service');
    const foodAnalysis = await getFoodAnalysis(hostel_id);

    res.json({ foodAnalysis });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to analyze food items' });
  }
};


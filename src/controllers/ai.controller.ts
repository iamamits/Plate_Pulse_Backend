import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { generateInsights } from '../services/ai.service';
import { getReviewsByHostel } from '../services/review.service';
import { z } from 'zod';

// Validation schema
const sentimentSchema = z.object({
  text: z.string().min(1, 'Text is required'),
});

// Convert sentiment text → numeric
const sentimentScore = (s: string): number => {
  if (s === "Positive") return 1;
  if (s === "Negative") return -1;
  return 0; // Neutral
};

/**
 * POST /ai/sentiment
 */
export const analyzeSentimentController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = sentimentSchema.parse(req.body);
    // You may keep this endpoint as-is or remove based on use
    res.json({ sentiment: "Neutral", text: validatedData.text });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to analyze sentiment' });
  }
};

/**
 * GET /ai/analytics?hostel_id=
 */
export const getAnalyticsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const hostel_id = (req.query.hostel_id as string) || req.user.hostel_id;
    if (!hostel_id) return res.status(400).json({ error: 'Hostel ID is required' });

    if (req.user.role === 1 && req.user.hostel_id !== hostel_id)
      return res.status(403).json({ error: 'Unauthorized' });

    const reviews = await getReviewsByHostel(hostel_id);

    const totalReviews = reviews.length;

    const avgRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    // Convert text → numeric and calculate avg sentiment
    const avgSentiment = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + sentimentScore(r.sentiment), 0) / totalReviews
      : 0;

    const positiveReviews = reviews.filter(r => sentimentScore(r.sentiment) > 0.33).length;
    const negativeReviews = reviews.filter(r => sentimentScore(r.sentiment) < -0.33).length;
    const neutralReviews = totalReviews - positiveReviews - negativeReviews;

    // Generate insights (AI summary)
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
      recentReviews: reviews.slice(0, 10),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate analytics' });
  }
};

/**
 * GET /ai/food-analysis?hostel_id=
 */
export const getFoodAnalysisController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const hostel_id = (req.query.hostel_id as string) || req.user.hostel_id;
    if (!hostel_id) return res.status(400).json({ error: 'Hostel ID is required' });

    if (req.user.role === 1 && req.user.hostel_id !== hostel_id)
      return res.status(403).json({ error: 'Unauthorized' });

    const { getFoodAnalysis } = await import('../services/ai.service');
    const foodAnalysis = await getFoodAnalysis(hostel_id);

    res.json({ foodAnalysis });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to analyze food items' });
  }
};

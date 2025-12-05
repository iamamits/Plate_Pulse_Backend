import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createReview, getReviewsByHostel, getReviewsByStudent } from '../services/review.service';
import { z } from 'zod';

// Validation schema
const createReviewSchema = z.object({
  hostel_id: z.string().uuid('Invalid hostel ID'),
  meal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  rating: z.number().int().min(1).max(5, 'Rating must be between 1 and 5'),
  text: z.string().min(10, 'Review text must be at least 10 characters'),
});

/**
 * POST /reviews
 * Create a new review (Student only)
 */
export const createReviewController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const validatedData = createReviewSchema.parse(req.body);

    // Students can only create reviews for their own hostel
    if (req.user.role === 2 && req.user.hostel_id !== validatedData.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot review other hostels' });
    }

    const review = await createReview(
      req.user.id,
      validatedData.hostel_id,
      new Date(validatedData.meal_date),
      validatedData.rating,
      validatedData.text
    );

    res.status(201).json({ message: 'Review submitted successfully', review });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create review' });
  }
};

/**
 * GET /reviews?hostel_id=
 * Get reviews (Students see their own, Admins see hostel reviews)
 */
export const getReviewsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const hostel_id = req.query.hostel_id as string;

    // Students see their own reviews
    if (req.user.role === 2) {
      const reviews = await getReviewsByStudent(req.user.id);
      return res.json({ reviews });
    }

    // Admins see hostel reviews
    const targetHostelId = hostel_id || req.user.hostel_id;
    if (!targetHostelId) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // Hostel admin can only view reviews from their own hostel
    if (req.user.role === 1 && req.user.hostel_id !== targetHostelId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const reviews = await getReviewsByHostel(targetHostelId);
    res.json({ reviews });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch reviews' });
  }
};


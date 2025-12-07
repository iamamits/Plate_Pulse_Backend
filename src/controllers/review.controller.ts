import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  createReview,
  getReviewsByHostel,
  getReviewsByStudent,
  deleteReview,
  updateReview,
  hasStudentReviewed,
  getStudentsWithoutReview,
  getReviewByStudentAndDate
} from '../services/review.service';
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

    // Super Admin should NOT see reviews
    if (req.user.role === 0) {
      return res.status(403).json({ error: 'Unauthorized: Super Admin cannot access reviews' });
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

/**
 * DELETE /reviews/:id
 * Delete a review (Hostel Admin for moderation, or Student for own review)
 */
export const deleteReviewController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Students can delete their own reviews, admins can delete any review in their hostel
    if (req.user.role === 2) {
      // Student deleting own review
      await deleteReview(id, undefined, req.user.id);
    } else if (req.user.role === 1) {
      // Admin deleting review in their hostel
      await deleteReview(id, req.user.hostel_id || '');
    } else {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({ message: 'Review deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete review' });
  }
};

/**
 * PUT /reviews/:id
 * Update a review (Student only - own review)
 */
export const updateReviewController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 2) {
      return res.status(403).json({ error: 'Unauthorized: Only students can update their own reviews' });
    }

    const { id } = req.params;
    const validatedData = createReviewSchema.pick({ rating: true, text: true }).parse(req.body);

    const review = await updateReview(id, req.user.id, validatedData.rating, validatedData.text);
    res.json({ message: 'Review updated successfully', review });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update review' });
  }
};

/**
 * GET /reviews/check?meal_date=
 * Check if student has reviewed for a specific date
 */
export const checkReviewStatusController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 2) {
      return res.status(403).json({ error: 'Unauthorized: Only students can check review status' });
    }

    const meal_date = req.query.meal_date as string;
    if (!meal_date) {
      return res.status(400).json({ error: 'Meal date is required' });
    }

    const hasReviewed = await hasStudentReviewed(req.user.id, new Date(meal_date));
    let review = null;
    if (hasReviewed) {
      review = await getReviewByStudentAndDate(req.user.id, new Date(meal_date));
    }

    res.json({ hasReviewed, review });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to check review status' });
  }
};

/**
 * GET /reviews/absent?meal_date=
 * Get students who haven't reviewed for a specific date (Hostel Admin only)
 */
export const getAbsentStudentsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can view absent students' });
    }

    const meal_date = req.query.meal_date as string || new Date().toISOString().split('T')[0];
    const absentStudents = await getStudentsWithoutReview(req.user.hostel_id || '', new Date(meal_date));

    res.json({ meal_date, absentStudents, count: absentStudents.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch absent students' });
  }
};

import  pool  from '../config/database';
import { analyzeSentiment } from './ai.service';

export interface Review {
  id: string;
  student_id: string;
  hostel_id: string;
  meal_date: Date;
  rating: number;
  text: string;
  sentiment: number;
}

/**
 * Create a new review with AI sentiment analysis
 */
export const createReview = async (
  student_id: string,
  hostel_id: string,
  meal_date: Date,
  rating: number,
  text: string
): Promise<Review> => {
  // Analyze sentiment using AI
  const sentiment = await analyzeSentiment(text);

  const result = await pool.query(
    'INSERT INTO reviews (student_id, hostel_id, meal_date, rating, text, sentiment) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, student_id, hostel_id, meal_date, rating, text, sentiment',
    [student_id, hostel_id, meal_date, rating, text, sentiment]
  );

  return result.rows[0];
};

/**
 * Get reviews for a hostel
 */
export const getReviewsByHostel = async (hostel_id: string): Promise<Review[]> => {
  const result = await pool.query(
    `SELECT r.id, r.student_id, r.hostel_id, r.meal_date, r.rating, r.text, r.sentiment,
            u.name as student_name
     FROM reviews r
     JOIN users u ON r.student_id = u.id
     WHERE r.hostel_id = $1
     ORDER BY r.meal_date DESC, r.id DESC`,
    [hostel_id]
  );
  return result.rows;
};

/**
 * Get reviews by student
 */
export const getReviewsByStudent = async (student_id: string): Promise<Review[]> => {
  const result = await pool.query(
    'SELECT id, student_id, hostel_id, meal_date, rating, text, sentiment FROM reviews WHERE student_id = $1 ORDER BY meal_date DESC',
    [student_id]
  );
  return result.rows;
};

/**
 * Delete a review (Hostel Admin only - for moderation, or Student - own review)
 */
export const deleteReview = async (reviewId: string, adminHostelId?: string, studentId?: string): Promise<void> => {
  // Get review details
  const review = await pool.query('SELECT student_id, hostel_id FROM reviews WHERE id = $1', [reviewId]);

  if (review.rows.length === 0) {
    throw new Error('Review not found');
  }

  // If student is deleting, verify ownership
  if (studentId) {
    if (review.rows[0].student_id !== studentId) {
      throw new Error('Unauthorized: You can only delete your own reviews');
    }
  } else if (adminHostelId) {
    // If admin is deleting, verify hostel ownership
    if (review.rows[0].hostel_id !== adminHostelId) {
      throw new Error('Unauthorized: Review does not belong to your hostel');
    }
  } else {
    throw new Error('Unauthorized: Admin or student ID required');
  }

  // Delete review
  await pool.query('DELETE FROM reviews WHERE id = $1', [reviewId]);
};

/**
 * Update a review (Student only - own review)
 */
export const updateReview = async (
  reviewId: string,
  studentId: string,
  rating: number,
  text: string
): Promise<Review> => {
  // Verify review belongs to student
  const review = await pool.query('SELECT student_id, hostel_id, meal_date FROM reviews WHERE id = $1', [reviewId]);

  if (review.rows.length === 0) {
    throw new Error('Review not found');
  }

  if (review.rows[0].student_id !== studentId) {
    throw new Error('Unauthorized: You can only update your own reviews');
  }

  // Analyze sentiment using AI
  const sentiment = await analyzeSentiment(text);

  // Update review
  const result = await pool.query(
    'UPDATE reviews SET rating = $1, text = $2, sentiment = $3 WHERE id = $4 RETURNING id, student_id, hostel_id, meal_date, rating, text, sentiment',
    [rating, text, sentiment, reviewId]
  );

  return result.rows[0];
};

/**
 * Check if student has reviewed for a specific date
 */
export const hasStudentReviewed = async (student_id: string, meal_date: Date): Promise<boolean> => {
  const result = await pool.query(
    'SELECT id FROM reviews WHERE student_id = $1 AND meal_date = $2',
    [student_id, meal_date]
  );
  return result.rows.length > 0;
};

/**
 * Get students who haven't reviewed for a specific date
 */
export const getStudentsWithoutReview = async (hostel_id: string, meal_date: Date): Promise<any[]> => {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM users u
     WHERE u.hostel_id = $1
       AND u.role = 2
       AND u.id NOT IN (
         SELECT r.student_id
         FROM reviews r
         WHERE r.hostel_id = $1
           AND r.meal_date = $2
       )
     ORDER BY u.name`,
    [hostel_id, meal_date]
  );
  return result.rows;
};

/**
 * Get review by student and date
 */
export const getReviewByStudentAndDate = async (student_id: string, meal_date: Date): Promise<Review | null> => {
  const result = await pool.query(
    'SELECT id, student_id, hostel_id, meal_date, rating, text, sentiment FROM reviews WHERE student_id = $1 AND meal_date = $2',
    [student_id, meal_date]
  );
  return result.rows[0] || null;
};


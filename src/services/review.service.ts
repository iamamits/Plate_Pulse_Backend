import { pool } from '../config/database';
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


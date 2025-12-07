import pool from '../config/database';

export interface Review {
  id: string;
  student_id: string;
  hostel_id: string;
  meal_date: Date;
  rating: number;
  text: string;
  sentiment: "Positive" | "Neutral" | "Negative";
}

/**
 * Create Review (Sentiment based on Rating)
 */
export const createReview = async (
  student_id: string,
  hostel_id: string,
  meal_date: Date,
  rating: number,
  text: string
): Promise<Review> => {

  let sentiment: "Positive" | "Neutral" | "Negative";
  if (rating >= 4) sentiment = "Positive";
  else if (rating <= 2) sentiment = "Negative";
  else sentiment = "Neutral";

  const result = await pool.query(
    `INSERT INTO reviews (student_id, hostel_id, meal_date, rating, text, sentiment)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, student_id, hostel_id, meal_date, rating, text, sentiment`,
    [student_id, hostel_id, meal_date, rating, text, sentiment]
  );

  return result.rows[0];
};


/**
 * Get Reviews by Hostel
 */
export const getReviewsByHostel = async (hostel_id: string): Promise<Review[]> => {
  const result = await pool.query(
    `SELECT r.id, r.student_id, r.hostel_id, r.meal_date, r.rating, r.text,
            u.name as student_name
     FROM reviews r
     JOIN users u ON r.student_id = u.id
     WHERE r.hostel_id = $1
     ORDER BY r.meal_date DESC, r.id DESC`,
    [hostel_id]
  );

  return result.rows.map((r) => {
    let sentiment: "Positive" | "Neutral" | "Negative";

    if (r.rating >= 4) sentiment = "Positive";
    else if (r.rating <= 2) sentiment = "Negative";
    else sentiment = "Neutral";

    r.sentiment = sentiment;
    return r;
  });
};



/**
 * Get Reviews by Student
 */
export const getReviewsByStudent = async (student_id: string): Promise<Review[]> => {
  const result = await pool.query(
    `SELECT id, student_id, hostel_id, meal_date, rating, text, sentiment
     FROM reviews
     WHERE student_id = $1
     ORDER BY meal_date DESC`,
    [student_id]
  );
  return result.rows;
};


/**
 * Delete Review
 */
export const deleteReview = async (
  reviewId: string,
  adminHostelId?: string,
  studentId?: string
): Promise<void> => {

  const review = await pool.query(
    `SELECT student_id, hostel_id FROM reviews WHERE id = $1`,
    [reviewId]
  );

  if (review.rows.length === 0) throw new Error('Review not found');

  if (studentId) {
    if (review.rows[0].student_id !== studentId) {
      throw new Error('Unauthorized: Only delete your own review');
    }
  } else if (adminHostelId) {
    if (review.rows[0].hostel_id !== adminHostelId) {
      throw new Error('Unauthorized: Review not in your hostel');
    }
  } else throw new Error('Unauthorized request');

  await pool.query(`DELETE FROM reviews WHERE id = $1`, [reviewId]);
};


/**
 * Update Review (Student Only)
 */
export const updateReview = async (
  reviewId: string,
  studentId: string,
  rating: number,
  text: string
): Promise<Review> => {

  const review = await pool.query(
    `SELECT student_id FROM reviews WHERE id = $1`,
    [reviewId]
  );

  if (review.rows.length === 0) throw new Error('Review not found');
  if (review.rows[0].student_id !== studentId)
    throw new Error('Unauthorized: Can only edit your own review');

  let sentiment: "Positive" | "Neutral" | "Negative";
  if (rating >= 4) sentiment = "Positive";
  else if (rating <= 2) sentiment = "Negative";
  else sentiment = "Neutral";

  const result = await pool.query(
    `UPDATE reviews
     SET rating = $1, text = $2, sentiment = $3
     WHERE id = $4
     RETURNING id, student_id, hostel_id, meal_date, rating, text, sentiment`,
    [rating, text, sentiment, reviewId]
  );

  return result.rows[0];
};


/**
 * Check if student reviewed for date
 */
export const hasStudentReviewed = async (
  student_id: string,
  meal_date: Date
): Promise<boolean> => {
  const result = await pool.query(
    `SELECT id FROM reviews WHERE student_id = $1 AND meal_date = $2`,
    [student_id, meal_date]
  );
  return result.rows.length > 0;
};


/**
 * Students without review for date
 */
export const getStudentsWithoutReview = async (
  hostel_id: string,
  meal_date: Date
): Promise<any[]> => {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM users u
     WHERE u.hostel_id = $1
       AND u.role = 2
       AND u.id NOT IN (
         SELECT r.student_id FROM reviews r WHERE r.hostel_id = $1 AND r.meal_date = $2
       )
     ORDER BY u.name`,
    [hostel_id, meal_date]
  );
  return result.rows;
};


/**
 * Get Review by student and date
 */
export const getReviewByStudentAndDate = async (
  student_id: string,
  meal_date: Date
): Promise<Review | null> => {
  const result = await pool.query(
    `SELECT id, student_id, hostel_id, meal_date, rating, text, sentiment
     FROM reviews WHERE student_id = $1 AND meal_date = $2`,
    [student_id, meal_date]
  );
  return result.rows[0] || null;
};

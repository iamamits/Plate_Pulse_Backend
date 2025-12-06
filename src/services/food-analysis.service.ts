import pool from '../config/database';

// Common food items to search for in reviews
const FOOD_KEYWORDS = [
  'rice', 'dal', 'curry', 'roti', 'chapati', 'naan', 'bread', 'vegetable', 'chicken', 'fish', 
  'paneer', 'sabzi', 'soup', 'salad', 'pasta', 'pizza', 'burger', 'sandwich', 'dosa', 'idli',
  'sambar', 'rasam', 'biryani', 'pulao', 'fried rice', 'noodles', 'paratha', 'poori', 'samosa',
  'pakora', 'sweet', 'dessert', 'ice cream', 'juice', 'tea', 'coffee', 'milk', 'yogurt', 'lassi'
];

export interface FoodAnalysis {
  foodItem: string;
  mentionCount: number;
  averageRating: number;
  averageSentiment: number;
  totalReviews: number;
  positiveReviews: number;
  negativeReviews: number;
}

/**
 * Extract food items mentioned in reviews and calculate statistics
 */
export const analyzeFoodItems = async (hostel_id: string): Promise<FoodAnalysis[]> => {
  // Get all reviews for the hostel
  const reviews = await pool.query(
    `SELECT rating, text, sentiment FROM reviews WHERE hostel_id = $1`,
    [hostel_id]
  );

  const foodStats: Map<string, { ratings: number[]; sentiments: number[]; positive: number; negative: number }> = new Map();

  // Process each review
  reviews.rows.forEach((review: any) => {
    const text = review.text.toLowerCase();
    const rating = review.rating;
    const sentiment = review.sentiment || 0;

    // Check which food items are mentioned
    FOOD_KEYWORDS.forEach((food) => {
      if (text.includes(food.toLowerCase())) {
        if (!foodStats.has(food)) {
          foodStats.set(food, { ratings: [], sentiments: [], positive: 0, negative: 0 });
        }
        const stats = foodStats.get(food)!;
        stats.ratings.push(rating);
        stats.sentiments.push(sentiment);
        if (sentiment > 0.3) stats.positive++;
        if (sentiment < -0.3) stats.negative++;
      }
    });
  });

  // Convert to array and calculate averages
  const analysis: FoodAnalysis[] = Array.from(foodStats.entries()).map(([foodItem, stats]) => {
    const avgRating = stats.ratings.length > 0
      ? stats.ratings.reduce((sum, r) => sum + r, 0) / stats.ratings.length
      : 0;
    const avgSentiment = stats.sentiments.length > 0
      ? stats.sentiments.reduce((sum, s) => sum + s, 0) / stats.sentiments.length
      : 0;

    return {
      foodItem: foodItem.charAt(0).toUpperCase() + foodItem.slice(1),
      mentionCount: stats.ratings.length,
      averageRating: parseFloat(avgRating.toFixed(2)),
      averageSentiment: parseFloat(avgSentiment.toFixed(3)),
      totalReviews: stats.ratings.length,
      positiveReviews: stats.positive,
      negativeReviews: stats.negative,
    };
  });

  // Sort by average rating (worst first)
  return analysis.sort((a, b) => a.averageRating - b.averageRating);
};


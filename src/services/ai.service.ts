import axios from 'axios';

const HUGGINGFACE_API_URL = 'https://api-inference.huggingface.co/models';

/**
 * Analyze sentiment of review text using HuggingFace
 * Returns sentiment score from -1 (negative) to +1 (positive)
 */
export const analyzeSentiment = async (reviewText: string): Promise<number> => {
  try {
    const apiKey = process.env.HUGGINGFACE_API_KEY;
    if (!apiKey) {
      throw new Error('HuggingFace API key not configured');
    }

    // Using a sentiment analysis model (e.g., cardiffnlp/twitter-roberta-base-sentiment-latest)
    const model = 'cardiffnlp/twitter-roberta-base-sentiment-latest';

    const response = await axios.post(
      `${HUGGINGFACE_API_URL}/${model}`,
      { inputs: reviewText },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    // Parse response - model returns array of labels with scores
    const predictions = response.data[0];
    if (!predictions || predictions.length === 0) {
      // Fallback: simple keyword-based sentiment
      return calculateSimpleSentiment(reviewText);
    }

    // Map sentiment labels to scores
    // Labels: LABEL_0 (negative), LABEL_1 (neutral), LABEL_2 (positive)
    let sentimentScore = 0;
    for (const pred of predictions) {
      const label = pred.label;
      const score = pred.score;

      if (label === 'LABEL_2' || label === 'POSITIVE') {
        sentimentScore += score; // Positive
      } else if (label === 'LABEL_0' || label === 'NEGATIVE') {
        sentimentScore -= score; // Negative
      }
      // Neutral (LABEL_1) doesn't affect score
    }

    // Normalize to -1 to +1 range
    return Math.max(-1, Math.min(1, sentimentScore));
  } catch (error: any) {
    console.error('HuggingFace API error:', error.message);
    // Fallback to simple sentiment analysis
    return calculateSimpleSentiment(reviewText);
  }
};

/**
 * Simple keyword-based sentiment fallback
 */
const calculateSimpleSentiment = (text: string): number => {
  const lowerText = text.toLowerCase();
  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'delicious', 'love', 'best', 'wonderful', 'fantastic'];
  const negativeWords = ['bad', 'terrible', 'awful', 'disgusting', 'hate', 'worst', 'horrible', 'poor', 'disappointed'];

  let score = 0;
  positiveWords.forEach((word) => {
    if (lowerText.includes(word)) score += 0.2;
  });
  negativeWords.forEach((word) => {
    if (lowerText.includes(word)) score -= 0.2;
  });

  return Math.max(-1, Math.min(1, score));
};

/**
 * Generate insights for a hostel based on reviews
 */
export const generateInsights = async (hostelId: string, reviews: any[]): Promise<string> => {
  if (reviews.length === 0) {
    return 'No reviews available for this hostel yet.';
  }

  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const avgSentiment = reviews.reduce((sum, r) => sum + (r.sentiment || 0), 0) / reviews.length;

  const insights = [];
  insights.push(`Average Rating: ${avgRating.toFixed(1)}/5`);
  insights.push(`Sentiment Score: ${avgSentiment > 0 ? 'Positive' : avgSentiment < 0 ? 'Negative' : 'Neutral'}`);

  // Find most common complaints/praises
  const positiveReviews = reviews.filter((r) => r.sentiment > 0.3);
  const negativeReviews = reviews.filter((r) => r.sentiment < -0.3);

  if (positiveReviews.length > 0) {
    insights.push(`Students appreciate: ${positiveReviews.length} positive reviews`);
  }
  if (negativeReviews.length > 0) {
    insights.push(`Areas for improvement: ${negativeReviews.length} negative reviews`);
  }

  return insights.join('. ') + '.';
};

/**
 * Auto-generate reply to review
 */
export const autoReplyToReview = async (reviewText: string, sentiment: number): Promise<string> => {
  if (sentiment > 0.3) {
    return "Thank you for your positive feedback! We're glad you enjoyed your meal. We'll continue to maintain this quality.";
  } else if (sentiment < -0.3) {
    return "Thank you for your feedback. We're sorry to hear about your experience. We'll work on improving this and appreciate your patience.";
  } else {
    return "Thank you for your feedback. We value your input and will use it to improve our services.";
  }
};

/**
 * Get food analysis for a hostel
 */
export const getFoodAnalysis = async (hostel_id: string) => {
  const { analyzeFoodItems } = await import('./food-analysis.service');
  return await analyzeFoodItems(hostel_id);
};


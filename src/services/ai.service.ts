import axios from "axios";
export const mapRatingToSentiment = (rating: number, aiSentiment: number): number => {
  if (rating >= 4) return Math.max(aiSentiment, 0.6);     // force strong positive
  if (rating === 3) return 0;                             // force neutral
  if (rating <= 2) return Math.min(aiSentiment, -0.6);    // force strong negative
  return aiSentiment;
};

const HUGGINGFACE_API_URL = "https://api-inference.huggingface.co/models";

/**
 * Sentiment Analysis using HuggingFace + fallback
 */
export const analyzeSentiment = async (reviewText: string): Promise<number> => {
  try {
    const apiKey = process.env.HUGGINGFACE_API_KEY;
    if (!apiKey) throw new Error("HuggingFace API key not configured");

    const model = "cardiffnlp/twitter-roberta-base-sentiment-latest";

    const res = await axios.post(
      `${HUGGINGFACE_API_URL}/${model}`,
      { inputs: reviewText },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    let predictions = res.data;

    // SUPPORT BOTH RESPONSES:
    // CASE-1: [[{label,score}, {...}]]
    if (Array.isArray(predictions) && Array.isArray(predictions[0])) {
      predictions = predictions[0];
    }

    // CASE-2: invalid → fallback
    if (!Array.isArray(predictions)) {
      return calculateSimpleSentiment(reviewText);
    }

    let sentimentScore = 0;
    for (const pred of predictions) {
      if (pred.label === "LABEL_2" || pred.label === "POSITIVE") {
        sentimentScore += pred.score;
      }
      if (pred.label === "LABEL_0" || pred.label === "NEGATIVE") {
        sentimentScore -= pred.score;
      }
    }

    // Normalization
    sentimentScore = Math.max(-1, Math.min(1, sentimentScore));

    // Edge-case fallback
    if (sentimentScore === 0) {
      return calculateSimpleSentiment(reviewText);
    }

    return sentimentScore;
  } catch (error: any) {
    console.error("AI Sentiment Error:", error.message);
    return calculateSimpleSentiment(reviewText);
  }
};

/**
 * Fallback Simple Sentiment Scorer
 * returns: -1 to +1
 */
const calculateSimpleSentiment = (text: string): number => {
  const t = text.toLowerCase();

  const positiveWords = [
    "good", "great", "excellent", "amazing",
    "delicious", "love", "best", "wonderful", "fantastic"
  ];

  const negativeWords = [
    "bad", "terrible", "awful", "disgusting",
    "hate", "worst", "horrible", "poor", "disappointed"
  ];

  let score = 0;

  positiveWords.forEach(w => { if (t.includes(w)) score += 0.2; });
  negativeWords.forEach(w => { if (t.includes(w)) score -= 0.2; });

  return Math.max(-1, Math.min(1, score));
};
export const generateInsights = async (hostelId: string, reviews: any[]): Promise<string> => {
  if (reviews.length === 0) {
    return 'No reviews available for this hostel yet.';
  }

  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const avgSentiment = reviews.reduce((sum, r) => sum + (Number(r.sentiment) || 0), 0) / reviews.length;

  return `Average Rating ${avgRating.toFixed(2)}. Sentiment ${
    avgSentiment > 0.3
      ? 'Positive'
      : avgSentiment < -0.3
      ? 'Negative'
      : 'Neutral'
  }.`;
};

export const getFoodAnalysis = async (hostel_id: string) => {
  const { analyzeFoodItems } = await import('./food-analysis.service');
  return await analyzeFoodItems(hostel_id);
};

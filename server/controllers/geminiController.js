import {
  generateCoachingInsights,
  explainProblemRecommendation,
} from '../services/gemini/geminiService.js';
import {
  CodeforcesProfile,
  Analytics,
  Recommendation,
  Problem,
} from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

/**
 * @desc    Get personalized AI coaching insights for user
 * @route   GET /api/ai/insights
 * @access  Private
 */
export const getCoachingInsights = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [profile, analytics, recommendation] = await Promise.all([
      CodeforcesProfile.findOne({ userId }),
      Analytics.findOne({ userId }),
      Recommendation.findOne({ userId }).sort({ date: -1 }),
    ]);

    const insights = await generateCoachingInsights({
      user: req.user,
      profile,
      analytics,
      recommendations: recommendation,
    });

    return sendSuccess(res, insights, 'AI coaching insights generated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get AI hint and rationale for a problem
 * @route   POST /api/ai/explain-problem
 * @access  Private
 */
export const explainProblem = async (req, res, next) => {
  try {
    const { problemId } = req.body;

    if (!problemId) {
      return sendError(res, 'problemId is required in request body', 400);
    }

    const problem = await Problem.findOne({ problemId });
    if (!problem) {
      return sendError(res, `Problem with ID '${problemId}' not found in catalog`, 404);
    }

    const explanation = await explainProblemRecommendation(problem, {
      userId: req.user._id,
    });

    return sendSuccess(res, explanation, 'Problem explanation generated successfully');
  } catch (error) {
    next(error);
  }
};

export default {
  getCoachingInsights,
  explainProblem,
};

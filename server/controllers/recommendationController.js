import { generateRecommendations } from '../services/recommendation/recommendationEngine.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

/**
 * @desc    Get user's daily recommendations (POTD + 5 practice problems)
 * @route   GET /api/recommendations/daily
 * @access  Private
 */
export const getDailyRecommendation = async (req, res, next) => {
  try {
    const recommendation = await generateRecommendations(req.user._id, false);
    return sendSuccess(res, recommendation, 'Daily recommendations retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get 5 personalized practice problems
 * @route   GET /api/recommendations/practice
 * @access  Private
 */
export const getPracticeProblems = async (req, res, next) => {
  try {
    const recommendation = await generateRecommendations(req.user._id, false);
    return sendSuccess(
      res,
      {
        practiceProblems: recommendation.practiceProblems,
        date: recommendation.date,
      },
      'Practice problems retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Force refresh recommendations for current day
 * @route   POST /api/recommendations/refresh
 * @access  Private
 */
export const refreshRecommendations = async (req, res, next) => {
  try {
    const freshRecommendation = await generateRecommendations(req.user._id, true);
    return sendSuccess(
      res,
      freshRecommendation,
      'Recommendations refreshed and recalibrated successfully'
    );
  } catch (error) {
    next(error);
  }
};

export default {
  getDailyRecommendation,
  getPracticeProblems,
  refreshRecommendations,
};

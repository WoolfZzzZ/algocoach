import {
  getUserAnalytics,
  computeUserAnalytics,
} from '../services/analytics/analyticsService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

/**
 * @desc    Get user competitive programming performance analytics
 * @route   GET /api/analytics
 * @access  Private
 */
export const getAnalytics = async (req, res, next) => {
  try {
    const analytics = await getUserAnalytics(req.user._id);
    return sendSuccess(res, analytics, 'User analytics retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get tag statistics and weaknesses for user
 * @route   GET /api/analytics/tags
 * @access  Private
 */
export const getTagAnalytics = async (req, res, next) => {
  try {
    const analytics = await getUserAnalytics(req.user._id);

    return sendSuccess(
      res,
      {
        weakTags: analytics.weakTags || [],
        strongTags: analytics.strongTags || [],
        solvedByTag: analytics.solvedByTag || {},
      },
      'Tag analytics retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger re-computation of analytics from stored submissions
 * @route   POST /api/analytics/compute
 * @access  Private
 */
export const recomputeAnalytics = async (req, res, next) => {
  try {
    const freshAnalytics = await computeUserAnalytics(req.user._id);
    return sendSuccess(res, freshAnalytics, 'Analytics recomputed successfully');
  } catch (error) {
    next(error);
  }
};

export default {
  getAnalytics,
  getTagAnalytics,
  recomputeAnalytics,
};

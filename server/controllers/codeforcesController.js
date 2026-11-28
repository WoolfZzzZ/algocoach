import { syncCodeforcesUser, fetchUserInfo } from '../services/codeforces/codeforcesService.js';
import { CodeforcesProfile, Submission } from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

/**
 * @desc    Connect or link Codeforces handle to user account
 * @route   POST /api/codeforces/connect
 * @access  Private
 */
export const connectHandle = async (req, res, next) => {
  try {
    const { handle } = req.body;

    if (!handle || typeof handle !== 'string' || handle.trim() === '') {
      return sendError(res, 'Please provide a valid Codeforces handle', 400);
    }

    const cleanHandle = handle.trim();

    // Perform full profile and submissions synchronization
    const syncResult = await syncCodeforcesUser(req.user._id, cleanHandle);

    return sendSuccess(
      res,
      syncResult,
      `Successfully linked Codeforces handle '${cleanHandle}' and synchronized submissions`,
      200
    );
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('Codeforces API:')) {
      return sendError(res, error.message, 400);
    }
    next(error);
  }
};

/**
 * @desc    Get current user's Codeforces profile
 * @route   GET /api/codeforces/profile
 * @access  Private
 */
export const getProfile = async (req, res, next) => {
  try {
    const profile = await CodeforcesProfile.findOne({ userId: req.user._id });

    if (!profile) {
      return sendError(
        res,
        'No Codeforces profile linked yet. Please connect your Codeforces handle first.',
        404
      );
    }

    return sendSuccess(res, profile, 'Codeforces profile retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Re-synchronize submissions for currently connected handle
 * @route   POST /api/codeforces/sync
 * @access  Private
 */
export const syncSubmissions = async (req, res, next) => {
  try {
    const profile = await CodeforcesProfile.findOne({ userId: req.user._id });
    const handle = profile ? profile.handle : req.user.codeforcesHandle;

    if (!handle) {
      return sendError(
        res,
        'No Codeforces handle associated with this account. Please connect a handle first.',
        400
      );
    }

    const syncResult = await syncCodeforcesUser(req.user._id, handle);

    return sendSuccess(
      res,
      syncResult,
      `Submissions for handle '${handle}' successfully updated and deduplicated.`
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user submissions with pagination and optional filtering
 * @route   GET /api/codeforces/submissions
 * @access  Private
 */
export const getSubmissions = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const query = { userId: req.user._id };

    if (req.query.verdict) {
      query.verdict = req.query.verdict.toUpperCase();
    }

    if (req.query.tag) {
      query.tags = req.query.tag;
    }

    const [submissions, totalCount] = await Promise.all([
      Submission.find(query)
        .sort({ creationTimeSeconds: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(query),
    ]);

    return sendSuccess(
      res,
      {
        submissions,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit) || 1,
          totalSubmissions: totalCount,
          limit,
        },
      },
      'Submissions fetched successfully'
    );
  } catch (error) {
    next(error);
  }
};

export default {
  connectHandle,
  getProfile,
  syncSubmissions,
  getSubmissions,
};

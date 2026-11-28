import { Submission, Analytics, CodeforcesProfile } from '../../models/index.js';

/**
 * Compute comprehensive analytics and weakness analysis for a user
 * @param {string} userId
 * @returns {Promise<object>} Analytics document
 */
export const computeUserAnalytics = async (userId) => {
  // 1. Fetch CF Profile for rating benchmarks
  const profile = await CodeforcesProfile.findOne({ userId });
  const currentRating = profile ? profile.rating : 0;
  const maxRating = profile ? profile.maxRating : 0;

  // 2. Fetch all user submissions
  const submissions = await Submission.find({ userId }).lean();

  if (submissions.length === 0) {
    const emptyAnalytics = await Analytics.findOneAndUpdate(
      { userId },
      {
        $set: {
          currentRating,
          maxRating,
          totalSubmissions: 0,
          totalSolved: 0,
          acceptanceRate: 0,
          solvedByRating: {},
          solvedByTag: {},
          verdictDistribution: {},
          weakTags: [],
          strongTags: [],
          recommendedDifficultyMin: currentRating > 0 ? Math.max(800, currentRating - 100) : 800,
          recommendedDifficultyMax: currentRating > 0 ? currentRating + 200 : 1200,
          lastAnalyzedAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );
    return emptyAnalytics;
  }

  // 3. Track metrics
  const totalSubmissions = submissions.length;
  let acceptedSubmissions = 0;
  const verdictDistribution = {};
  const solvedProblemsSet = new Set();
  const solvedByRating = {};
  const solvedByTag = {};

  // For weakness/strength detection:
  // tagStats: tag -> { attempts: number, solvedCount: number, failedCount: number }
  const tagStats = {};

  for (const sub of submissions) {
    // Verdict distribution
    const v = sub.verdict || 'OTHER';
    verdictDistribution[v] = (verdictDistribution[v] || 0) + 1;

    const isAccepted = v === 'OK';
    if (isAccepted) {
      acceptedSubmissions++;
    }

    // Process problems
    const problemId = sub.problemId;
    const isNewSolve = isAccepted && !solvedProblemsSet.has(problemId);

    if (isAccepted) {
      solvedProblemsSet.add(problemId);
    }

    // Rating breakdown (count unique solved problems per rating)
    if (isNewSolve && sub.rating) {
      const rKey = String(sub.rating);
      solvedByRating[rKey] = (solvedByRating[rKey] || 0) + 1;
    }

    // Tag breakdown and stats
    const tags = Array.isArray(sub.tags) ? sub.tags : [];
    for (const tag of tags) {
      if (!tag) continue;

      if (!tagStats[tag]) {
        tagStats[tag] = { attempts: 0, solves: 0, failures: 0 };
      }
      tagStats[tag].attempts++;
      if (isAccepted) {
        tagStats[tag].solves++;
      } else {
        tagStats[tag].failures++;
      }

      if (isNewSolve) {
        solvedByTag[tag] = (solvedByTag[tag] || 0) + 1;
      }
    }
  }

  const totalSolved = solvedProblemsSet.size;
  const acceptanceRate =
    totalSubmissions > 0
      ? Number(((acceptedSubmissions / totalSubmissions) * 100).toFixed(1))
      : 0;

  // 4. Identify Weak and Strong Tags
  const weakTags = [];
  const strongTags = [];

  for (const [tag, stats] of Object.entries(tagStats)) {
    const failureRate =
      stats.attempts > 0 ? Number((stats.failures / stats.attempts).toFixed(2)) : 0;
    const successRate =
      stats.attempts > 0 ? Number((stats.solves / stats.attempts).toFixed(2)) : 0;

    // Weak tag criterion: at least 2 attempts and failure rate >= 0.40
    if (stats.attempts >= 2 && failureRate >= 0.4) {
      weakTags.push({
        tag,
        attempts: stats.attempts,
        solved: stats.solves,
        failureRate,
      });
    }

    // Strong tag criterion: at least 3 solves and success rate >= 0.60
    if (stats.solves >= 2 && successRate >= 0.6) {
      strongTags.push({
        tag,
        attempts: stats.attempts,
        solved: stats.solves,
        successRate,
      });
    }
  }

  // Sort weak tags by failure rate descending, then by attempts
  weakTags.sort((a, b) => b.failureRate - a.failureRate || b.attempts - a.attempts);
  // Sort strong tags by success rate descending, then by solved
  strongTags.sort((a, b) => b.successRate - a.successRate || b.solved - a.solved);

  // 5. Recommended Difficulty Range
  let recommendedDifficultyMin = 800;
  let recommendedDifficultyMax = 1200;

  if (currentRating > 0) {
    recommendedDifficultyMin = Math.max(800, currentRating - 100);
    recommendedDifficultyMax = currentRating + 250;
  } else {
    // If unrated, compute average rating of solved problems
    const solvedRatings = submissions
      .filter((s) => s.verdict === 'OK' && s.rating)
      .map((s) => s.rating);
    if (solvedRatings.length > 0) {
      const avgRating = Math.round(
        solvedRatings.reduce((sum, r) => sum + r, 0) / solvedRatings.length
      );
      recommendedDifficultyMin = Math.max(800, avgRating - 100);
      recommendedDifficultyMax = avgRating + 200;
    }
  }

  // 6. Upsert into Analytics collection
  const analyticsDoc = await Analytics.findOneAndUpdate(
    { userId },
    {
      $set: {
        currentRating,
        maxRating,
        totalSubmissions,
        totalSolved,
        acceptanceRate,
        solvedByRating,
        solvedByTag,
        verdictDistribution,
        weakTags,
        strongTags,
        recommendedDifficultyMin,
        recommendedDifficultyMax,
        lastAnalyzedAt: new Date(),
      },
    },
    { new: true, upsert: true }
  );

  return analyticsDoc;
};

/**
 * Get or compute analytics for a user
 * @param {string} userId
 * @returns {Promise<object>} Analytics document
 */
export const getUserAnalytics = async (userId) => {
  let analytics = await Analytics.findOne({ userId });
  if (!analytics) {
    analytics = await computeUserAnalytics(userId);
  }
  return analytics;
};

export default {
  computeUserAnalytics,
  getUserAnalytics,
};

import axios from 'axios';
import { User, CodeforcesProfile, Problem, Submission } from '../../models/index.js';

const CF_API_BASE = 'https://codeforces.com/api';
const CF_TIMEOUT_MS = 12000;

const cfClient = axios.create({
  baseURL: CF_API_BASE,
  timeout: CF_TIMEOUT_MS,
  headers: {
    'User-Agent': 'AlgoCoach-Platform/1.0',
    Accept: 'application/json',
  },
});

/**
 * Fetch Codeforces user information by handle
 * @param {string} handle
 * @returns {Promise<object>} User info object from Codeforces
 */
export const fetchUserInfo = async (handle) => {
  if (!handle || typeof handle !== 'string') {
    throw new Error('Valid Codeforces handle must be provided');
  }

  const cleanHandle = handle.trim();

  try {
    const response = await cfClient.get('/user.info', {
      params: { handles: cleanHandle },
    });

    if (response.data.status !== 'OK' || !response.data.result || response.data.result.length === 0) {
      throw new Error(`Codeforces handle '${cleanHandle}' not found`);
    }

    return response.data.result[0];
  } catch (error) {
    if (error.response && error.response.data && error.response.data.comment) {
      throw new Error(`Codeforces API: ${error.response.data.comment}`);
    }
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      throw new Error('Codeforces API request timed out. Please try again later.');
    }
    throw new Error(`Failed to query Codeforces API: ${error.message}`);
  }
};

/**
 * Fetch user submissions from Codeforces API
 * @param {string} handle
 * @param {number} count Number of submissions to fetch (default: 150)
 * @returns {Promise<Array>} List of submissions
 */
export const fetchUserSubmissions = async (handle, count = 150) => {
  if (!handle) {
    throw new Error('Valid Codeforces handle is required');
  }

  try {
    const response = await cfClient.get('/user.status', {
      params: {
        handle: handle.trim(),
        from: 1,
        count: Math.min(count, 500),
      },
    });

    if (response.data.status !== 'OK' || !Array.isArray(response.data.result)) {
      throw new Error(`Unable to fetch submissions for handle '${handle}'`);
    }

    return response.data.result;
  } catch (error) {
    if (error.response && error.response.data && error.response.data.comment) {
      throw new Error(`Codeforces API: ${error.response.data.comment}`);
    }
    throw new Error(`Failed to fetch Codeforces submissions: ${error.message}`);
  }
};

/**
 * Connect or synchronize Codeforces account for a user:
 * 1. Validates and caches CF profile
 * 2. Ingests and stores canonical problems
 * 3. Enforces strict deduplication on submissions via bulkWrite upsert
 * @param {string} userId
 * @param {string} handle
 * @returns {Promise<object>} Sync summary
 */
export const syncCodeforcesUser = async (userId, handle) => {
  // 1. Fetch live Codeforces profile
  const cfUser = await fetchUserInfo(handle);

  // 2. Upsert CodeforcesProfile in database
  const profileData = {
    userId,
    handle: cfUser.handle,
    rating: cfUser.rating || 0,
    maxRating: cfUser.maxRating || 0,
    rank: cfUser.rank || 'unrated',
    maxRank: cfUser.maxRank || 'unrated',
    avatar: cfUser.avatar || '',
    titlePhoto: cfUser.titlePhoto || '',
    organization: cfUser.organization || '',
    country: cfUser.country || '',
    city: cfUser.city || '',
    contribution: cfUser.contribution || 0,
    friendOfCount: cfUser.friendOfCount || 0,
    registrationTimeSeconds: cfUser.registrationTimeSeconds || 0,
    lastOnlineTimeSeconds: cfUser.lastOnlineTimeSeconds || 0,
    lastFetchedAt: new Date(),
  };

  const profile = await CodeforcesProfile.findOneAndUpdate(
    { userId },
    { $set: profileData },
    { new: true, upsert: true }
  );

  // 3. Update User's codeforcesHandle
  await User.findByIdAndUpdate(userId, {
    codeforcesHandle: cfUser.handle,
  });

  // 4. Fetch recent submissions
  const rawSubmissions = await fetchUserSubmissions(cfUser.handle, 200);

  // 5. Ingest canonical problems and prepare bulk operations
  const problemOps = [];
  const submissionOps = [];
  const seenProblems = new Set();

  for (const sub of rawSubmissions) {
    if (!sub.problem || !sub.problem.contestId || !sub.problem.index) {
      continue;
    }

    const problemId = `${sub.problem.contestId}-${sub.problem.index}`;

    if (!seenProblems.has(problemId)) {
      seenProblems.add(problemId);
      problemOps.push({
        updateOne: {
          filter: { problemId },
          update: {
            $set: {
              contestId: sub.problem.contestId,
              index: sub.problem.index,
              name: sub.problem.name,
              type: sub.problem.type || 'PROGRAMMING',
              points: sub.problem.points || null,
              rating: sub.problem.rating || null,
              tags: sub.problem.tags || [],
              url: `https://codeforces.com/problemset/problem/${sub.problem.contestId}/${sub.problem.index}`,
            },
          },
          upsert: true,
        },
      });
    }

    // Prepare submission with strict deduplication
    submissionOps.push({
      updateOne: {
        filter: {
          userId,
          cfSubmissionId: sub.id,
        },
        update: {
          $setOnInsert: {
            userId,
            cfSubmissionId: sub.id,
            contestId: sub.contestId || sub.problem.contestId,
            problemId,
            problemName: sub.problem.name,
            rating: sub.problem.rating || null,
            tags: sub.problem.tags || [],
            programmingLanguage: sub.programmingLanguage || '',
            verdict: sub.verdict || 'OTHER',
            passedTestCount: sub.passedTestCount || 0,
            timeConsumedMillis: sub.timeConsumedMillis || 0,
            memoryConsumedBytes: sub.memoryConsumedBytes || 0,
            creationTimeSeconds: sub.creationTimeSeconds,
            submissionDate: new Date(sub.creationTimeSeconds * 1000),
          },
        },
        upsert: true,
      },
    });
  }

  // Execute bulk operations safely
  if (problemOps.length > 0) {
    await Problem.bulkWrite(problemOps, { ordered: false });
  }

  let upsertedSubmissionsCount = 0;
  if (submissionOps.length > 0) {
    const res = await Submission.bulkWrite(submissionOps, { ordered: false });
    upsertedSubmissionsCount = res.upsertedCount || 0;
  }

  const totalUserSubmissions = await Submission.countDocuments({ userId });

  return {
    profile,
    submissionsProcessed: rawSubmissions.length,
    newSubmissionsInserted: upsertedSubmissionsCount,
    totalStoredSubmissions: totalUserSubmissions,
  };
};

export default {
  fetchUserInfo,
  fetchUserSubmissions,
  syncCodeforcesUser,
};

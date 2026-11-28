import cron from 'node-cron';
import { ENV } from '../config/env.js';
import { User } from '../models/index.js';
import { syncCodeforcesUser } from '../services/codeforces/codeforcesService.js';
import { computeUserAnalytics } from '../services/analytics/analyticsService.js';
import { generateRecommendations } from '../services/recommendation/recommendationEngine.js';

let cronTask = null;

/**
 * Execute synchronization pipeline for a single user
 * @param {object} user
 */
export const syncSingleUser = async (user) => {
  if (!user.codeforcesHandle) return null;

  try {
    console.log(`[Cron] Syncing Codeforces data for user: ${user.name} (${user.codeforcesHandle})...`);

    // 1. Ingest new submissions & deduplicate
    const syncResult = await syncCodeforcesUser(user._id, user.codeforcesHandle);

    // 2. Refresh performance metrics & weakness analysis
    const analytics = await computeUserAnalytics(user._id);

    // 3. Recalibrate daily recommendations
    const recommendations = await generateRecommendations(user._id, true);

    return {
      userId: user._id,
      handle: user.codeforcesHandle,
      success: true,
      newSubmissions: syncResult.newSubmissionsInserted,
      totalSolved: analytics.totalSolved,
      potd: recommendations.problemOfTheDay.name,
    };
  } catch (error) {
    console.error(`[Cron Error] Failed syncing user ${user._id} (${user.codeforcesHandle}): ${error.message}`);
    return {
      userId: user._id,
      handle: user.codeforcesHandle,
      success: false,
      error: error.message,
    };
  }
};

/**
 * Run daily synchronization for all users with linked Codeforces accounts
 */
export const runDailySyncForAllUsers = async () => {
  console.log(`\n========================================================`);
  console.log(`[Cron Job Started] Daily Synchronization & Recommendations`);
  console.log(`Time: ${new Date().toISOString()}`);
  console.log(`========================================================\n`);

  const users = await User.find({ codeforcesHandle: { $ne: null } });
  console.log(`[Cron] Found ${users.length} active users with connected Codeforces handles.`);

  const results = [];
  for (const user of users) {
    const res = await syncSingleUser(user);
    if (res) results.push(res);
  }

  console.log(`[Cron Job Finished] Processed ${results.length} accounts.\n`);
  return results;
};

/**
 * Initialize background cron schedule
 */
export const initializeCronJobs = () => {
  const schedule = ENV.CRON_SCHEDULE || '0 2 * * *';

  if (!cron.validate(schedule)) {
    console.error(`[Cron] Invalid cron expression: "${schedule}". Using fallback "0 2 * * *"`);
  }

  cronTask = cron.schedule(schedule, async () => {
    try {
      await runDailySyncForAllUsers();
    } catch (err) {
      console.error('[Cron Execution Error]:', err);
    }
  });

  console.log(`⏰ [Cron] Daily synchronization task scheduled with expression: "${schedule}"`);
  return cronTask;
};

/**
 * Stop running cron jobs
 */
export const stopCronJobs = () => {
  if (cronTask) {
    cronTask.stop();
    console.log('[Cron] Daily synchronization task stopped.');
  }
};

export default {
  syncSingleUser,
  runDailySyncForAllUsers,
  initializeCronJobs,
  stopCronJobs,
};

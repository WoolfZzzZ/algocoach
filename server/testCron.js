import { connectDB, disconnectDB } from './config/db.js';
import { User, CodeforcesProfile, Submission, Analytics, Recommendation } from './models/index.js';
import { runDailySyncForAllUsers, initializeCronJobs, stopCronJobs } from './jobs/dailySyncJob.js';

const runCronTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 9: CRON AUTOMATION & IDEMPOTENT SYNC TESTS     ');
  console.log('========================================================\n');

  try {
    await connectDB();

    const testEmail = 'cron_tester@algocoach.dev';
    const testHandle = 'tourist';

    // Cleanup prior
    const prior = await User.findOne({ email: testEmail });
    if (prior) {
      await CodeforcesProfile.deleteMany({ userId: prior._id });
      await Submission.deleteMany({ userId: prior._id });
      await Analytics.deleteMany({ userId: prior._id });
      await Recommendation.deleteMany({ userId: prior._id });
      await User.deleteOne({ _id: prior._id });
    }

    // 1. Create user with handle
    console.log('[Test 1] Creating test user with linked handle...');
    const user = await User.create({
      name: 'Cron Automation Tester',
      email: testEmail,
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890',
      codeforcesHandle: testHandle,
    });
    console.log(`✓ Test user created with ID: ${user._id}`);

    // 2. Run the daily sync job manually
    console.log('\n[Test 2] Executing runDailySyncForAllUsers()...');
    const syncResults = await runDailySyncForAllUsers();

    if (!Array.isArray(syncResults) || syncResults.length === 0) {
      throw new Error('Daily sync did not return results for active user!');
    }

    const userResult = syncResults.find((r) => String(r.userId) === String(user._id));
    if (!userResult || !userResult.success) {
      throw new Error(`Sync failed for user: ${JSON.stringify(userResult)}`);
    }

    console.log(`✓ User sync succeeded:`, userResult);

    // Verify database state after sync
    const [subCount, analytics, rec] = await Promise.all([
      Submission.countDocuments({ userId: user._id }),
      Analytics.findOne({ userId: user._id }),
      Recommendation.findOne({ userId: user._id }),
    ]);

    console.log(`✓ Stored submissions: ${subCount}`);
    console.log(`✓ Stored analytics totalSolved: ${analytics?.totalSolved || 0}`);
    console.log(`✓ Stored daily POTD: ${rec?.problemOfTheDay?.name}`);

    if (subCount === 0 || !analytics || !rec) {
      throw new Error('Cron pipeline did not populate all required models!');
    }

    // 3. Test cron scheduler initialization and teardown
    console.log('\n[Test 3] Testing cron task registration & teardown...');
    const task = initializeCronJobs();
    if (!task) {
      throw new Error('Failed to initialize cron task!');
    }
    console.log('✓ Cron task initialized successfully.');
    stopCronJobs();
    console.log('✓ Cron task stopped cleanly.');

    // Cleanup
    await CodeforcesProfile.deleteMany({ userId: user._id });
    await Submission.deleteMany({ userId: user._id });
    await Analytics.deleteMany({ userId: user._id });
    await Recommendation.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    console.log('\n✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 9 CRON AUTOMATION CHECKS PASSED!             ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Cron Test Failed:', error);
    process.exit(1);
  } finally {
    await disconnectDB();
  }
};

runCronTests();

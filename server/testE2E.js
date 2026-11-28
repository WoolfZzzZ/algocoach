import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, CodeforcesProfile, Submission, Analytics, Recommendation, Problem } from './models/index.js';
import { runDailySyncForAllUsers } from './jobs/dailySyncJob.js';

const runE2ETests = async () => {
  console.log('================================================================');
  console.log('   STAGE 11 & 12: COMPREHENSIVE END-TO-END INTEGRATION TESTS    ');
  console.log('================================================================\n');

  let server;
  const testPort = 5057;

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[E2E Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api`;
    const testEmail = 'e2e_grandmaster@algocoach.dev';
    const testPassword = 'Password123!';
    const testHandle = 'tourist';

    // Cleanup any prior artifacts
    const prior = await User.findOne({ email: testEmail });
    if (prior) {
      await CodeforcesProfile.deleteMany({ userId: prior._id });
      await Submission.deleteMany({ userId: prior._id });
      await Analytics.deleteMany({ userId: prior._id });
      await Recommendation.deleteMany({ userId: prior._id });
      await User.deleteOne({ _id: prior._id });
    }

    const fetchJson = async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      const data = await res.json();
      return { status: res.status, body: data };
    };

    // 1. Health check
    console.log('[Test 1] Health Check (GET /api/health)...');
    const health = await fetchJson(`${baseUrl}/health`);
    if (health.status !== 200 || health.body.data.status !== 'healthy') {
      throw new Error(`Health check failed: ${JSON.stringify(health.body)}`);
    }
    console.log(`✓ Backend Service Healthy: DB=${health.body.data.database.status}, Port=${health.body.data.port}`);

    // 2. User Registration
    console.log('\n[Test 2] User Registration (POST /api/auth/register)...');
    const regRes = await fetchJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'E2E Grandmaster',
        email: testEmail,
        password: testPassword,
      }),
    });
    if (regRes.status !== 201 || !regRes.body.data.token) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
    }
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    console.log(`✓ User Registered. Token acquired for User ID: ${userId}`);

    // 3. Connect Codeforces Handle & Sync Submissions
    console.log(`\n[Test 3] Connecting Handle '${testHandle}' (POST /api/codeforces/connect)...`);
    const connectRes = await fetchJson(`${baseUrl}/codeforces/connect`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ handle: testHandle }),
    });
    if (connectRes.status !== 200 || !connectRes.body.success) {
      throw new Error(`Codeforces connect failed: ${JSON.stringify(connectRes.body)}`);
    }
    console.log(`✓ Handle '${connectRes.body.data.profile.handle}' connected. Rating: ${connectRes.body.data.profile.rating}. Submissions stored: ${connectRes.body.data.totalStoredSubmissions}`);

    // 4. Strict Deduplication Verification on Re-Sync
    console.log('\n[Test 4] Re-syncing Codeforces Submissions (POST /api/codeforces/sync)...');
    const syncRes = await fetchJson(`${baseUrl}/codeforces/sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (syncRes.status !== 200 || syncRes.body.data.newSubmissionsInserted !== 0) {
      throw new Error(`Strict Deduplication check failed: newSubmissionsInserted was ${syncRes.body.data.newSubmissionsInserted}, expected 0!`);
    }
    console.log(`✓ Deduplication Verified: 0 duplicates inserted on re-sync.`);

    // 5. Query Submissions
    console.log('\n[Test 5] Querying Submissions (GET /api/codeforces/submissions)...');
    const subsRes = await fetchJson(`${baseUrl}/codeforces/submissions?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (subsRes.status !== 200 || subsRes.body.data.submissions.length === 0) {
      throw new Error('No submissions returned.');
    }
    console.log(`✓ Retrieved ${subsRes.body.data.submissions.length} submissions. Total: ${subsRes.body.data.pagination.totalSubmissions}`);

    // 6. Analytics & Weakness Detection
    console.log('\n[Test 6] Computing Analytics (POST /api/analytics/compute)...');
    const analyticsRes = await fetchJson(`${baseUrl}/analytics/compute`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (analyticsRes.status !== 200 || !analyticsRes.body.success) {
      throw new Error(`Analytics compute failed: ${JSON.stringify(analyticsRes.body)}`);
    }
    const aData = analyticsRes.body.data;
    console.log(`✓ Analytics Computed: Total Solved=${aData.totalSolved}, AC Rate=${aData.acceptanceRate}%, Weak Tags=${aData.weakTags.length}, Strong Tags=${aData.strongTags.length}`);

    // 7. Daily Recommendations
    console.log('\n[Test 7] Fetching Daily Recommendations (GET /api/recommendations/daily)...');
    const recRes = await fetchJson(`${baseUrl}/recommendations/daily`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (recRes.status !== 200 || !recRes.body.data.problemOfTheDay) {
      throw new Error(`Daily recommendations failed: ${JSON.stringify(recRes.body)}`);
    }
    const recData = recRes.body.data;
    console.log(`✓ POTD: ${recData.problemOfTheDay.name} (${recData.problemOfTheDay.problemId}) Rating: ${recData.problemOfTheDay.rating}`);
    console.log(`✓ 5 Practice Problems calibrated:`, recData.practiceProblems.map((p) => `${p.name} [${p.rating || 'U'}]`).join(', '));
    if (recData.practiceProblems.length !== 5) {
      throw new Error(`Expected 5 practice problems, got ${recData.practiceProblems.length}`);
    }

    // 8. AI Coaching Insights
    console.log('\n[Test 8] Requesting AI Coaching Insights (GET /api/ai/insights)...');
    const aiRes = await fetchJson(`${baseUrl}/ai/insights`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (aiRes.status !== 200 || !aiRes.body.data.summary) {
      throw new Error(`AI Insights failed: ${JSON.stringify(aiRes.body)}`);
    }
    console.log(`✓ AI Insights (Engine: ${aiRes.body.data.source || 'default'}):`);
    console.log(`  "${aiRes.body.data.summary}"`);

    // 9. AI Problem Explanation
    console.log('\n[Test 9] Explaining POTD (POST /api/ai/explain-problem)...');
    const potdId = recData.problemOfTheDay.problemId;
    const expRes = await fetchJson(`${baseUrl}/ai/explain-problem`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ problemId: potdId }),
    });
    if (expRes.status !== 200 || !expRes.body.data.approachHint) {
      throw new Error(`Problem explanation failed: ${JSON.stringify(expRes.body)}`);
    }
    console.log(`✓ Hint: ${expRes.body.data.approachHint}`);

    // 10. Automated Cron Execution
    console.log('\n[Test 10] Triggering Automated Daily Sync Cron Pipeline...');
    const cronResults = await runDailySyncForAllUsers();
    console.log(`✓ Cron Pipeline executed for ${cronResults.length} accounts.`);

    // 11. Security & Edge Case Guard: 401 on missing token
    console.log('\n[Test 11] Security Guard: Protected endpoint without token...');
    const unauthRes = await fetchJson(`${baseUrl}/analytics`);
    if (unauthRes.status !== 401) {
      throw new Error(`Security breach: unauthenticated request was allowed with status ${unauthRes.status}`);
    }
    console.log(`✓ Protected routes securely reject unauthenticated requests with 401.`);

    // Cleanup
    const userToClean = await User.findById(userId);
    if (userToClean) {
      await CodeforcesProfile.deleteMany({ userId });
      await Submission.deleteMany({ userId });
      await Analytics.deleteMany({ userId });
      await Recommendation.deleteMany({ userId });
      await User.deleteOne({ _id: userId });
    }
    console.log('\n✓ E2E test cleanup complete.\n');

    console.log('================================================================');
    console.log(' ALL 11 END-TO-END INTEGRATION TESTS PASSED WITH 100% SUCCESS!  ');
    console.log('================================================================\n');
  } catch (error) {
    console.error('E2E Test Suite Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runE2ETests();

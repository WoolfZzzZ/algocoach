import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Submission, Analytics } from './models/index.js';

const runAnalyticsTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 6: PERFORMANCE ANALYTICS & WEAKNESS TESTS      ');
  console.log('========================================================\n');

  let server;
  const testPort = 5054;

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api`;
    const testEmail = 'analytics_tester@algocoach.dev';
    const testPassword = 'Password123!';

    // Clean prior
    const prior = await User.findOne({ email: testEmail });
    if (prior) {
      await Submission.deleteMany({ userId: prior._id });
      await Analytics.deleteMany({ userId: prior._id });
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

    // 1. Authenticate user
    console.log('[Test 1] Authenticating test user...');
    const regRes = await fetchJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Analytics Tester',
        email: testEmail,
        password: testPassword,
      }),
    });
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    console.log(`✓ Test user authenticated: ${userId}`);

    // 2. Seed realistic submissions
    console.log('\n[Test 2] Seeding mock submissions for analytics...');
    const now = Math.floor(Date.now() / 1000);
    const mockSubs = [
      // DP: 3 solves, 0 fails -> Strong tag
      { userId, cfSubmissionId: 7001, problemId: '101-A', problemName: 'DP Easy', rating: 1200, tags: ['dp'], verdict: 'OK', creationTimeSeconds: now - 500 },
      { userId, cfSubmissionId: 7002, problemId: '102-B', problemName: 'DP Medium', rating: 1400, tags: ['dp'], verdict: 'OK', creationTimeSeconds: now - 400 },
      { userId, cfSubmissionId: 7003, problemId: '103-C', problemName: 'DP Hard', rating: 1600, tags: ['dp'], verdict: 'OK', creationTimeSeconds: now - 300 },
      // Graphs: 1 solve, 4 fails -> Weak tag!
      { userId, cfSubmissionId: 7004, problemId: '201-A', problemName: 'Graph 1', rating: 1400, tags: ['graphs'], verdict: 'WRONG_ANSWER', creationTimeSeconds: now - 250 },
      { userId, cfSubmissionId: 7005, problemId: '201-A', problemName: 'Graph 1', rating: 1400, tags: ['graphs'], verdict: 'TIME_LIMIT_EXCEEDED', creationTimeSeconds: now - 200 },
      { userId, cfSubmissionId: 7006, problemId: '202-B', problemName: 'Graph 2', rating: 1500, tags: ['graphs'], verdict: 'WRONG_ANSWER', creationTimeSeconds: now - 150 },
      { userId, cfSubmissionId: 7007, problemId: '203-C', problemName: 'Graph 3', rating: 1300, tags: ['graphs'], verdict: 'OK', creationTimeSeconds: now - 100 },
      // Greedy: 2 solves, 0 fails
      { userId, cfSubmissionId: 7008, problemId: '301-A', problemName: 'Greedy 1', rating: 1100, tags: ['greedy'], verdict: 'OK', creationTimeSeconds: now - 50 },
      { userId, cfSubmissionId: 7009, problemId: '302-B', problemName: 'Greedy 2', rating: 1200, tags: ['greedy'], verdict: 'OK', creationTimeSeconds: now - 10 },
    ];
    await Submission.insertMany(mockSubs);
    console.log(`✓ Seeded ${mockSubs.length} mock submissions.`);

    // 3. Compute analytics
    console.log('\n[Test 3] Computing analytics via POST /api/analytics/compute...');
    const compRes = await fetchJson(`${baseUrl}/analytics/compute`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (compRes.status !== 200 || !compRes.body.success) {
      throw new Error(`Compute failed: ${JSON.stringify(compRes.body)}`);
    }

    const data = compRes.body.data;
    console.log(`✓ Total Submissions: ${data.totalSubmissions} (Expected: 9)`);
    console.log(`✓ Total Solved Unique Problems: ${data.totalSolved} (Expected: 6)`);
    console.log(`✓ Acceptance Rate: ${data.acceptanceRate}%`);
    console.log(`✓ Solved by Rating:`, data.solvedByRating);
    console.log(`✓ Weak Tags Detected:`, data.weakTags);
    console.log(`✓ Strong Tags Detected:`, data.strongTags);

    if (data.totalSubmissions !== 9 || data.totalSolved !== 6) {
      throw new Error('Analytics totals mismatch!');
    }

    const graphWeakTag = data.weakTags.find((t) => t.tag === 'graphs');
    if (!graphWeakTag || graphWeakTag.failureRate < 0.5) {
      throw new Error("Weakness detection failed: 'graphs' should be flagged as weak tag!");
    }
    console.log(`✓ Weakness detection verified: 'graphs' correctly classified with ${(graphWeakTag.failureRate * 100).toFixed(0)}% failure rate.`);

    // 4. Test GET /api/analytics/tags
    console.log('\n[Test 4] Querying tag analytics via GET /api/analytics/tags...');
    const tagsRes = await fetchJson(`${baseUrl}/analytics/tags`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (tagsRes.status !== 200 || !tagsRes.body.data.weakTags) {
      throw new Error(`Tag query failed: ${JSON.stringify(tagsRes.body)}`);
    }
    console.log(`✓ Tag analytics verified: ${tagsRes.body.data.weakTags.length} weak tags, ${tagsRes.body.data.strongTags.length} strong tags.`);

    // Cleanup
    await Submission.deleteMany({ userId });
    await Analytics.deleteMany({ userId });
    await User.deleteOne({ _id: userId });
    console.log('\n✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 6 ANALYTICS CHECKS PASSED SUCCESSFULLY!      ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Analytics Test Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runAnalyticsTests();

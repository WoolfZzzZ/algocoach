import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Problem, Submission, Recommendation } from './models/index.js';

const runRecommendationTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 7: RECOMMENDATION ENGINE & FILTERING TESTS     ');
  console.log('========================================================\n');

  let server;
  const testPort = 5055;

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api`;
    const testEmail = 'rec_tester@algocoach.dev';
    const testPassword = 'Password123!';

    // Clean prior
    const prior = await User.findOne({ email: testEmail });
    if (prior) {
      await Submission.deleteMany({ userId: prior._id });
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

    // 1. Authenticate user
    console.log('[Test 1] Authenticating test user...');
    const regRes = await fetchJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Recommendation Tester',
        email: testEmail,
        password: testPassword,
      }),
    });
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    console.log(`✓ Test user authenticated: ${userId}`);

    // 2. Seed a pool of problems
    console.log('\n[Test 2] Seeding candidate problem set...');
    const seedProblems = [
      { problemId: '8001-A', contestId: 8001, index: 'A', name: 'Solved Problem Alpha', rating: 1200, tags: ['dp'], url: 'http://cf.com' },
      { problemId: '8002-B', contestId: 8002, index: 'B', name: 'Candidate DP Hard', rating: 1400, tags: ['dp'], url: 'http://cf.com' },
      { problemId: '8003-C', contestId: 8003, index: 'C', name: 'Candidate Graphs Intro', rating: 1200, tags: ['graphs'], url: 'http://cf.com' },
      { problemId: '8004-D', contestId: 8004, index: 'D', name: 'Candidate Greedy Classic', rating: 1100, tags: ['greedy'], url: 'http://cf.com' },
      { problemId: '8005-E', contestId: 8005, index: 'E', name: 'Candidate Data Structures', rating: 1350, tags: ['data structures'], url: 'http://cf.com' },
      { problemId: '8006-F', contestId: 8006, index: 'F', name: 'Candidate Trees Traversal', rating: 1400, tags: ['trees'], url: 'http://cf.com' },
      { problemId: '8007-G', contestId: 8007, index: 'G', name: 'Candidate Math Combinatorics', rating: 1500, tags: ['math'], url: 'http://cf.com' },
    ];

    for (const p of seedProblems) {
      await Problem.findOneAndUpdate({ problemId: p.problemId }, { $set: p }, { upsert: true });
    }
    console.log(`✓ Seeded ${seedProblems.length} test problems in Problem collection.`);

    // 3. Mark problem 8001-A as SOLVED by the user
    console.log('\n[Test 3] Recording 8001-A as solved...');
    await Submission.create({
      userId,
      cfSubmissionId: 991100,
      contestId: 8001,
      problemId: '8001-A',
      problemName: 'Solved Problem Alpha',
      rating: 1200,
      tags: ['dp'],
      verdict: 'OK',
      creationTimeSeconds: Math.floor(Date.now() / 1000),
    });
    console.log('✓ Marked 8001-A as solved.');

    // 4. Request daily recommendations
    console.log('\n[Test 4] Querying GET /api/recommendations/daily...');
    const recRes = await fetchJson(`${baseUrl}/recommendations/daily`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (recRes.status !== 200 || !recRes.body.success) {
      throw new Error(`Recommendation query failed: ${JSON.stringify(recRes.body)}`);
    }

    const recData = recRes.body.data;
    console.log(`✓ Date: ${recData.date}`);
    console.log(`✓ POTD: ${recData.problemOfTheDay.name} (${recData.problemOfTheDay.problemId}) Score: ${recData.problemOfTheDay.score}`);
    console.log(`✓ Practice Problems Count: ${recData.practiceProblems.length} (Expected: 5)`);

    if (recData.practiceProblems.length !== 5) {
      throw new Error('Must return exactly 5 practice problems!');
    }

    // 5. Check Solved Exclusion Guarantee
    const allRecommendedIds = [
      recData.problemOfTheDay.problemId,
      ...recData.practiceProblems.map((p) => p.problemId),
    ];
    console.log('✓ All recommended IDs:', allRecommendedIds);

    if (allRecommendedIds.includes('8001-A')) {
      throw new Error('FAILED: Solved problem 8001-A was recommended!');
    }
    console.log('✓ Solved Problem Exclusion GUARANTEED: 8001-A was completely excluded.');

    // 6. Test GET /api/recommendations/practice
    console.log('\n[Test 5] Querying GET /api/recommendations/practice...');
    const pracRes = await fetchJson(`${baseUrl}/recommendations/practice`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (pracRes.status !== 200 || pracRes.body.data.practiceProblems.length !== 5) {
      throw new Error(`Practice problems endpoint failed: ${JSON.stringify(pracRes.body)}`);
    }
    console.log('✓ Practice problems endpoint returned 5 items.');

    // Cleanup
    await Submission.deleteMany({ userId });
    await Recommendation.deleteMany({ userId });
    await User.deleteOne({ _id: userId });
    for (const p of seedProblems) {
      await Problem.deleteOne({ problemId: p.problemId });
    }
    console.log('\n✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 7 RECOMMENDATION CHECKS PASSED!             ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Recommendation Test Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runRecommendationTests();

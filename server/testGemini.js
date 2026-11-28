import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, Problem } from './models/index.js';

const runGeminiTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 8: GEMINI AI SERVICE & RESILIENCE TESTS        ');
  console.log('========================================================\n');

  let server;
  const testPort = 5056;

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api`;
    const testEmail = 'ai_tester@algocoach.dev';
    const testPassword = 'Password123!';

    // Clean prior
    const prior = await User.findOne({ email: testEmail });
    if (prior) {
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
        name: 'AI Coaching Candidate',
        email: testEmail,
        password: testPassword,
        codeforcesHandle: 'tourist',
      }),
    });
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    console.log(`✓ Test user authenticated: ${userId}`);

    // 2. Seed a test problem
    await Problem.findOneAndUpdate(
      { problemId: '9001-A' },
      {
        $set: {
          contestId: 9001,
          index: 'A',
          name: 'Dynamic Tree Centroid',
          rating: 1800,
          tags: ['trees', 'dp', 'dfs and similar'],
          url: 'https://codeforces.com',
        },
      },
      { upsert: true }
    );

    // 3. Test GET /api/ai/insights
    console.log('\n[Test 2] Querying GET /api/ai/insights...');
    const insightsRes = await fetchJson(`${baseUrl}/ai/insights`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (insightsRes.status !== 200 || !insightsRes.body.success) {
      throw new Error(`AI insights failed: ${JSON.stringify(insightsRes.body)}`);
    }

    const insights = insightsRes.body.data;
    console.log(`✓ AI Insights Source: ${insights.source || 'default'}`);
    console.log(`✓ Summary: ${insights.summary}`);
    console.log(`✓ Weakness Advice: ${insights.weaknessAdvice}`);
    console.log(`✓ Actionable Tip: ${insights.actionableTip}`);

    if (!insights.summary || !insights.actionableTip) {
      throw new Error('AI insights did not return required fields!');
    }

    // 4. Test POST /api/ai/explain-problem
    console.log('\n[Test 3] Querying POST /api/ai/explain-problem...');
    const explainRes = await fetchJson(`${baseUrl}/ai/explain-problem`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ problemId: '9001-A' }),
    });

    if (explainRes.status !== 200 || !explainRes.body.success) {
      throw new Error(`Problem explanation failed: ${JSON.stringify(explainRes.body)}`);
    }

    const exp = explainRes.body.data;
    console.log(`✓ Explained Problem: ${exp.name} (${exp.problemId})`);
    console.log(`✓ Approach Hint: ${exp.approachHint}`);
    console.log(`✓ Growth Rationale: ${exp.growthRationale}`);

    if (!exp.approachHint || !exp.growthRationale) {
      throw new Error('Problem explanation missing required hint or rationale!');
    }

    // Cleanup
    await User.deleteOne({ _id: userId });
    await Problem.deleteOne({ problemId: '9001-A' });
    console.log('\n✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 8 GEMINI SERVICE CHECKS PASSED!             ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Gemini Test Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runGeminiTests();

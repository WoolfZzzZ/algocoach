import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User, CodeforcesProfile, Submission, Problem } from './models/index.js';

const runCodeforcesTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 5: CODEFORCES INTEGRATION & DEDUPLICATION TEST ');
  console.log('========================================================\n');

  let server;
  const testPort = 5053;

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api`;
    const testEmail = 'cf_tester@algocoach.dev';
    const testPassword = 'Password123!';
    const testHandle = 'tourist'; // Well-known public active handle

    // Clean prior test artifacts
    const priorUser = await User.findOne({ email: testEmail });
    if (priorUser) {
      await CodeforcesProfile.deleteMany({ userId: priorUser._id });
      await Submission.deleteMany({ userId: priorUser._id });
      await User.deleteOne({ _id: priorUser._id });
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
        name: 'CF Integration Tester',
        email: testEmail,
        password: testPassword,
      }),
    });

    if (regRes.status !== 201 || !regRes.body.data.token) {
      throw new Error(`Failed to create test user: ${JSON.stringify(regRes.body)}`);
    }
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    console.log(`✓ Test user authenticated. Token active.`);

    // 2. Connect Codeforces handle
    console.log(`[Test 2] Connecting Codeforces handle '${testHandle}' (POST /api/codeforces/connect)...`);
    const connectRes = await fetchJson(`${baseUrl}/codeforces/connect`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ handle: testHandle }),
    });

    if (connectRes.status !== 200 || !connectRes.body.success) {
      throw new Error(`Handle connection failed: ${JSON.stringify(connectRes.body)}`);
    }

    const syncData = connectRes.body.data;
    console.log(`✓ Profile synced: Handle=${syncData.profile.handle}, Rating=${syncData.profile.rating}, Rank=${syncData.profile.rank}`);
    console.log(`✓ Submissions processed: ${syncData.submissionsProcessed}, Stored: ${syncData.totalStoredSubmissions}`);

    if (syncData.totalStoredSubmissions === 0) {
      throw new Error('Expected submissions to be stored in database, but got 0.');
    }

    // 3. Test re-sync idempotency and duplicate prevention
    console.log('\n[Test 3] Testing Re-Sync Deduplication (POST /api/codeforces/sync)...');
    const syncRes = await fetchJson(`${baseUrl}/codeforces/sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (syncRes.status !== 200 || !syncRes.body.success) {
      throw new Error(`Sync failed: ${JSON.stringify(syncRes.body)}`);
    }

    console.log(`✓ Re-sync processed ${syncRes.body.data.submissionsProcessed} submissions.`);
    console.log(`✓ New Submissions inserted on re-sync: ${syncRes.body.data.newSubmissionsInserted} (Expected: 0)`);
    if (syncRes.body.data.newSubmissionsInserted !== 0) {
      throw new Error('Strict Deduplication FAILED: duplicate submissions were inserted on re-sync!');
    }
    console.log('✓ Strict deduplication verified! No duplicate submissions stored.');

    // 4. Test querying submissions
    console.log('\n[Test 4] Querying Submissions (GET /api/codeforces/submissions?page=1&limit=5)...');
    const subsRes = await fetchJson(`${baseUrl}/codeforces/submissions?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (subsRes.status !== 200 || !subsRes.body.success) {
      throw new Error(`Query failed: ${JSON.stringify(subsRes.body)}`);
    }
    console.log(`✓ Retrieved ${subsRes.body.data.submissions.length} submissions.`);
    console.log(`✓ First problem: ${subsRes.body.data.submissions[0].problemName} (${subsRes.body.data.submissions[0].problemId}), Verdict: ${subsRes.body.data.submissions[0].verdict}`);

    // Cleanup
    await CodeforcesProfile.deleteMany({ userId });
    await Submission.deleteMany({ userId });
    await User.deleteOne({ _id: userId });
    console.log('\n✓ Test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 5 CODEFORCES CHECKS PASSED SUCCESSFULLY!     ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Codeforces Test Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runCodeforcesTests();

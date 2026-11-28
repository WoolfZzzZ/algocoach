import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';

const runAuthTests = async () => {
  console.log('========================================================');
  console.log('   STAGE 4: AUTHENTICATION API & JWT VERIFICATION       ');
  console.log('========================================================\n');

  let server;
  const testPort = 5052; // Dedicated test port

  try {
    await connectDB();

    server = await new Promise((resolve) => {
      const s = app.listen(testPort, () => {
        console.log(`[Test Server] Running on http://127.0.0.1:${testPort}`);
        resolve(s);
      });
    });

    const baseUrl = `http://127.0.0.1:${testPort}/api/auth`;
    const testEmail = 'auth_tester@algocoach.dev';
    const testPassword = 'Password123!';

    // Clean any prior test user
    await User.deleteMany({ email: testEmail });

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

    // 1. Test Registration
    console.log('[Test 1] Testing User Registration (POST /api/auth/register)...');
    const regRes = await fetchJson(`${baseUrl}/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Grandmaster Test',
        email: testEmail,
        password: testPassword,
        codeforcesHandle: 'tourist',
      }),
    });

    if (regRes.status !== 201 || !regRes.body.success || !regRes.body.data.token) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
    }
    console.log(`✓ Registration succeeded. Token generated. User ID: ${regRes.body.data.user.id}`);

    // 2. Test Duplicate Registration Prevention
    console.log('[Test 2] Testing Duplicate Registration Prevention...');
    const dupRes = await fetchJson(`${baseUrl}/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicate Attempt',
        email: testEmail,
        password: testPassword,
      }),
    });
    if (dupRes.status !== 400 || dupRes.body.success) {
      throw new Error(`Duplicate registration was not rejected properly: ${dupRes.status}`);
    }
    console.log('✓ Duplicate registration correctly rejected with 400 Bad Request.');

    // 3. Test Invalid Password Login
    console.log('[Test 3] Testing Bad Password Login (POST /api/auth/login)...');
    const badLoginRes = await fetchJson(`${baseUrl}/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: 'WrongPassword!',
      }),
    });
    if (badLoginRes.status !== 401 || badLoginRes.body.success) {
      throw new Error(`Bad password login was not rejected: ${badLoginRes.status}`);
    }
    console.log('✓ Invalid password correctly rejected with 401 Unauthorized.');

    // 4. Test Successful Login
    console.log('[Test 4] Testing Valid User Login...');
    const loginRes = await fetchJson(`${baseUrl}/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    if (loginRes.status !== 200 || !loginRes.body.success || !loginRes.body.data.token) {
      throw new Error(`Valid login failed: ${JSON.stringify(loginRes.body)}`);
    }
    const token = loginRes.body.data.token;
    console.log('✓ Login succeeded. Auth token verified.');

    // 5. Test Protected Route without token
    console.log('[Test 5] Testing Protected Route without Token (GET /api/auth/me)...');
    const noTokenRes = await fetchJson(`${baseUrl}/me`);
    if (noTokenRes.status !== 401 || noTokenRes.body.success) {
      throw new Error(`Protected route allowed unauthenticated request: ${noTokenRes.status}`);
    }
    console.log('✓ Protected route correctly blocked unauthenticated request with 401.');

    // 6. Test Protected Route with valid token
    console.log('[Test 6] Testing Protected Route with Bearer Token...');
    const authRes = await fetchJson(`${baseUrl}/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (authRes.status !== 200 || !authRes.body.success || authRes.body.data.user.email !== testEmail) {
      throw new Error(`Protected route failed with valid token: ${JSON.stringify(authRes.body)}`);
    }
    console.log(`✓ Protected route accessed successfully! Hello ${authRes.body.data.user.name}.`);

    // Cleanup
    await User.deleteMany({ email: testEmail });
    console.log('✓ Auth test cleanup complete.\n');

    console.log('========================================================');
    console.log(' ALL STAGE 4 AUTHENTICATION CHECKS PASSED SUCCESSFULLY! ');
    console.log('========================================================\n');
  } catch (error) {
    console.error('Auth Test Failed:', error);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  }
};

runAuthTests();

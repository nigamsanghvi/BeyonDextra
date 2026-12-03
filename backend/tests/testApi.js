/**
 * Automated CLI API Test Runner for BeyonDextra MERN REST Endpoints
 * Tests:
 * 1. Healthcheck (GET)
 * 2. User Registration (POST)
 * 3. Invalid Registration (POST 400 Bad Request)
 * 4. User Login (POST)
 * 5. Invalid Login (POST 401 Unauthorized)
 * 6. Protected Profile (GET with Bearer JWT)
 * 7. Courses Fetching & Query Filtering (GET)
 * 8. Community Threads (GET)
 * 9. Accessibility Settings Update (PATCH)
 * 10. Leaderboard (GET)
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000/api';

async function runTests() {
  console.log(`\n==============================================`);
  console.log(`🧪 Running BeyonDextra Automated API Test Suite`);
  console.log(`📡 Target API: ${BASE_URL}`);
  console.log(`==============================================\n`);

  let passed = 0;
  let failed = 0;
  let authToken = '';

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`  ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ ${name}: ${err.message}`);
      failed++;
    }
  };

  // Test 1: Healthcheck
  await test('GET /health - Server Healthcheck', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (data.status !== 'OK') throw new Error('Expected status to be OK');
  });

  // Test 2: Invalid Registration (400)
  await test('POST /auth/register - Invalid inputs (400 Bad Request)', async () => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'incomplete' }),
    });
    if (res.status !== 400) throw new Error(`Expected status 400, got ${res.status}`);
  });

  // Test 3: Login User (200)
  await test('POST /auth/login - Valid login (200 OK & JWT issuance)', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'learner@beyondextra.com',
        password: 'password123',
      }),
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!data.data?.token) throw new Error('JWT token not returned in response');
    authToken = data.data.token;
  });

  // Test 4: Invalid Password (401)
  await test('POST /auth/login - Invalid password (401 Unauthorized)', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'learner@beyondextra.com',
        password: 'wrong_password',
      }),
    });
    if (res.status !== 401) throw new Error(`Expected status 401, got ${res.status}`);
  });

  // Test 5: Protected Profile
  await test('GET /auth/me - Protected route with Bearer Token (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  });

  // Test 6: Protected Profile without Token (401)
  await test('GET /auth/me - Accessing protected route without token (401 Unauthorized)', async () => {
    const res = await fetch(`${BASE_URL}/auth/me`);
    if (res.status !== 401) throw new Error(`Expected status 401, got ${res.status}`);
  });

  // Test 7: Courses GET with query parameters
  await test('GET /courses - Query filtering & pagination (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/courses?category=Web Development&sort=rating&page=1&limit=5`, { headers: { Authorization: `Bearer ${authToken}` } });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (typeof data.total !== 'number') throw new Error('Expected total count field');
  });

  // Test 8: Community GET
  await test('GET /community - Fetch forum threads (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/community`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  });

  // Test 9: Patch Accessibility Settings
  await test('PATCH /users/accessibility - Update accessibility preferences (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/users/accessibility`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ highContrast: true, largeText: true }),
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  });

  // Test 10: Leaderboard GET
  await test('GET /users/leaderboard - Gamification leaderboard (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/users/leaderboard`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  });

  // Test 11: Personalized Dashboard Insights GET
  await test('GET /users/dashboard-insights - Recommendations & progress (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/users/dashboard-insights`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.data?.recommendations)) throw new Error('Expected recommendations array');
  });

  // Test 12: Role-Based Authorization (Learner blocked from Instructor/Admin routes)
  await test('GET /courses/instructor/mine - Learner blocked with 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/courses/instructor/mine`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status !== 403) throw new Error(`Expected status 403, got ${res.status}`);
  });

  await test('GET /admin/overview - Learner blocked with 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/admin/overview`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status !== 403) throw new Error(`Expected status 403, got ${res.status}`);
  });

  // Test 13: Instructor Role Login & Managed Courses
  await test('GET /courses/instructor/mine - Instructor allowed (200 OK)', async () => {
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'instructor@beyondextra.com', password: 'password123' }),
    });
    const loginData = await loginRes.json();
    const instToken = loginData.data?.token;
    if (!instToken) throw new Error('Instructor login failed');
    const res = await fetch(`${BASE_URL}/courses/instructor/mine`, {
      headers: { Authorization: `Bearer ${instToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
  });

  // Test 14: Community Pagination
  await test('GET /community?page=1&limit=5 - Pagination metadata returned (200 OK)', async () => {
    const res = await fetch(`${BASE_URL}/community?page=1&limit=5`);
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (typeof data.totalPages !== 'number') throw new Error('Expected totalPages field');
  });

  console.log(`\n==============================================`);
  console.log(`📊 Summary: ${passed} Passed, ${failed} Failed`);
  console.log(`==============================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err.message);
  process.exit(1);
});

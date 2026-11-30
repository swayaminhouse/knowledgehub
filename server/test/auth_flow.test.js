const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../src/app');

// Helper to launch ephemeral server and execute requests
async function request(server, path, options = {}) {
  const port = server.address().port;
  const url = `http://localhost:${port}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => null);
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, headers: res.headers, setCookie, body: data };
}

test('Complete Auth Flow: Register -> Login -> Cookie Auth -> JWT Auth -> Refresh -> Logout', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const testEmail = `auth_test_${Date.now()}@example.com`;
    const password = 'SecurePassword123!';

    // 1. Register User
    const regRes = await request(server, '/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Auth Flow User',
        email: testEmail,
        password,
      }),
    });

    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.body.success, true);
    assert.ok(regRes.body.data.token, 'Token must be returned on register');
    assert.ok(regRes.setCookie, 'Set-Cookie header must be present on register');
    // Ensure on HTTP localhost, sameSite is not 'none' without secure
    assert.ok(
      !regRes.setCookie.includes('SameSite=None') || regRes.setCookie.includes('Secure'),
      'SameSite=None must only be set when Secure is present'
    );

    // 2. Login
    const loginRes = await request(server, '/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password,
      }),
    });

    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.body.success, true);
    assert.ok(loginRes.body.data.token, 'Token must be returned on login');
    assert.ok(loginRes.setCookie, 'Set-Cookie header must be present on login');

    const token = loginRes.body.data.token;
    const cookieHeader = loginRes.setCookie.split(';')[0]; // knowledgehub.sid=...

    // 3. Protected endpoint (/api/v1/auth/me) with Cookie ONLY
    const meCookieRes = await request(server, '/api/v1/auth/me', {
      method: 'GET',
      headers: {
        Cookie: cookieHeader,
      },
    });
    assert.strictEqual(meCookieRes.status, 200);
    assert.strictEqual(meCookieRes.body.data.user.email, testEmail);

    // 4. Protected endpoint (/api/v1/auth/me) with Authorization: Bearer <token> ONLY
    const meTokenRes = await request(server, '/api/v1/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    assert.strictEqual(meTokenRes.status, 200);
    assert.strictEqual(meTokenRes.body.data.user.email, testEmail);

    // 5. Protected resources endpoint (/api/v1/resources) with Authorization header
    const resourcesRes = await request(server, '/api/v1/resources', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    assert.strictEqual(resourcesRes.status, 200);
    assert.strictEqual(resourcesRes.body.success, true);

    // 6. Token Refresh (/api/v1/auth/refresh)
    const refreshRes = await request(server, '/api/v1/auth/refresh', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    assert.strictEqual(refreshRes.status, 200);
    assert.strictEqual(refreshRes.body.success, true);
    assert.ok(refreshRes.body.data.token, 'New refreshed token must be returned');

    // 7. Logout
    const logoutRes = await request(server, '/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        Cookie: cookieHeader,
        Authorization: `Bearer ${token}`,
      },
    });
    assert.strictEqual(logoutRes.status, 200);

    // 8. Subsequent access without token or cookie must return 401
    const unauthRes = await request(server, '/api/v1/auth/me', {
      method: 'GET',
    });
    assert.strictEqual(unauthRes.status, 401);
    assert.strictEqual(unauthRes.body.message, 'Please log in to continue.');

    // 9. Invalid token returns 401
    const invalidTokenRes = await request(server, '/api/v1/auth/me', {
      method: 'GET',
      headers: {
        Authorization: 'Bearer invalid.jwt.token',
      },
    });
    assert.strictEqual(invalidTokenRes.status, 401);
  } finally {
    server.close();
  }
});

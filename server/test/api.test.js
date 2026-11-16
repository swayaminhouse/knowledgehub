const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

// Helper to make mock requests against app
async function request(path, options = {}) {
  const http = require('http');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;

  const url = `http://localhost:${port}${path}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, body: data };
  } finally {
    server.close();
  }
}

test('GET /api/v1/health should return online status', async () => {
  const res = await request('/api/v1/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.service, 'KnowledgeHub API');
});

test('POST /api/v1/auth/register should register a user', async () => {
  const testEmail = `test_${Date.now()}@example.com`;
  const res = await request('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Learner',
      email: testEmail,
      password: 'password123',
    }),
  });

  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.success, true);
  assert.ok(res.body.data.token);
  assert.strictEqual(res.body.data.user.email, testEmail);
});

test('Protected routes should reject unauthenticated requests', async () => {
  const res = await request('/api/v1/resources');
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.success, false);
});

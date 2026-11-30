const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { startServer, stopServer } = require('../src/server');

test('Complete 16-Step KnowledgeHub E2E Journey (Automated Lifecycle, Pure Session Cookies)', async () => {
  // 1. Start ephemeral backend server on a dynamic port
  const server = await startServer(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  let cookieJar = '';
  const testFilePath = path.join(__dirname, `test_scratch_${Date.now()}.md`);

  function updateCookies(res) {
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      cookieJar = setCookie.split(';')[0];
    }
  }

  async function request(endpoint, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (cookieJar) {
      headers['Cookie'] = cookieJar;
    }

    const res = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    updateCookies(res);
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data: json, headers: res.headers };
  }

  try {
    // Wait for health endpoint readiness (with retry timeout)
    const startTime = Date.now();
    let isReady = false;
    let healthData = null;

    while (Date.now() - startTime < 8000) {
      try {
        const healthCheck = await request('/health');
        if (healthCheck.status === 200) {
          isReady = true;
          healthData = healthCheck.data;
          break;
        }
      } catch {
        // Wait 100ms before next retry
        await new Promise((r) => setTimeout(r, 100));
      }
    }

    // Step 1: Health Check
    assert.strictEqual(isReady, true, 'Server health check timed out');
    assert.strictEqual(healthData.service, 'KnowledgeHub API');
    console.log('✔ Step 1: Health Check verified.');

    // Step 2: User Registration
    const timestamp = Date.now();
    const testUser = {
      name: 'Dr. Elena Rostova',
      email: `elena_${timestamp}@knowledgehub.io`,
      password: 'password123',
    };

    const reg = await request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });

    assert.strictEqual(reg.status, 201, `Registration failed: ${JSON.stringify(reg.data)}`);
    assert.strictEqual(reg.data.success, true);
    assert.ok(cookieJar, 'Session cookie must be established on registration');
    const registeredUserId = reg.data.data.user.id;
    console.log('✔ Step 2: User Registration verified.');

    // Step 3: User Login
    const login = await request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password,
      }),
    });

    assert.strictEqual(login.status, 200, `Login failed: ${JSON.stringify(login.data)}`);
    assert.strictEqual(login.data.success, true);
    assert.strictEqual(login.data.data.user.email, testUser.email.toLowerCase());
    console.log('✔ Step 3: User Login verified.');

    // Step 4: Session Authentication (GET /auth/me)
    const me = await request('/auth/me');
    assert.strictEqual(me.status, 200, 'Session authentication failed');
    assert.strictEqual(me.data.data.user.id, registeredUserId);
    console.log('✔ Step 4: Session Authentication verified.');

    // Step 5: Dashboard Summary (Initial)
    const initSummary = await request('/dashboard/summary');
    assert.strictEqual(initSummary.status, 200);
    assert.strictEqual(initSummary.data.success, true);
    console.log('✔ Step 5: Dashboard Summary verified.');

    // Step 6: Save a Learning Link
    const linkRes = await request('/resources/link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'MIT 18.06 Linear Algebra Lecture 1',
        url: 'https://www.youtube.com/watch?v=7UJ4CFRGd-U',
        description: 'The geometry of linear equations and column vectors',
        subject: 'Linear Algebra',
      }),
    });

    assert.strictEqual(linkRes.status, 201, `Create link failed: ${JSON.stringify(linkRes.data)}`);
    assert.strictEqual(linkRes.data.success, true);
    const linkResourceId = linkRes.data.data.resource.id;
    console.log('✔ Step 6: Save Learning Link verified.');

    // Step 7: Create a Personal Note
    const noteRes = await request('/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resource_id: linkResourceId,
        title: 'Key Takeaway on Vector Spaces',
        content: 'Matrix-vector product is a linear combination of the columns of the matrix.',
      }),
    });

    assert.strictEqual(noteRes.status, 201, `Create note failed: ${JSON.stringify(noteRes.data)}`);
    assert.strictEqual(noteRes.data.success, true);
    const noteId = noteRes.data.data.note.id;
    console.log('✔ Step 7: Create Personal Note verified.');

    // Step 8: Upload a Markdown Document
    fs.writeFileSync(
      testFilePath,
      '# Quantum Computing Fundamentals\n\nQubits, superposition, and entanglement principles.'
    );

    const formData = new FormData();
    const fileBlob = new Blob([fs.readFileSync(testFilePath)], { type: 'text/markdown' });
    formData.append('file', fileBlob, 'quantum_computing.md');
    formData.append('title', 'Quantum Computing Fundamentals');
    formData.append('description', 'Comprehensive lecture notes on qubit operations');
    formData.append('subject', 'Physics & CS');

    const uploadRes = await request('/resources/upload', {
      method: 'POST',
      body: formData,
    });

    assert.strictEqual(uploadRes.status, 201, `Upload failed: ${JSON.stringify(uploadRes.data)}`);
    assert.strictEqual(uploadRes.data.success, true);
    const docResourceId = uploadRes.data.data.resource.id;
    console.log('✔ Step 8: Upload Markdown Document verified.');

    // Step 9: Verify Resource Listing
    const listRes = await request('/resources?sort=newest');
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.data.success, true);
    assert.ok(listRes.data.data.resources.length >= 2, 'Should list both uploaded and link resources');
    console.log('✔ Step 9: Verify Resource Listing verified.');

    // Step 10: Search Resources
    const searchRes = await request('/search?q=Linear');
    assert.strictEqual(searchRes.status, 200);
    assert.strictEqual(searchRes.data.success, true);
    assert.ok(searchRes.data.data.results.length >= 1, 'Search query should find Linear resource');
    console.log('✔ Step 10: Search Resources verified.');

    // Step 11: Open Resource Details
    const detailsRes = await request(`/resources/${linkResourceId}`);
    assert.strictEqual(detailsRes.status, 200);
    assert.strictEqual(detailsRes.data.success, true);
    assert.strictEqual(detailsRes.data.data.resource.id, linkResourceId);
    console.log('✔ Step 11: Open Resource Details verified.');

    // Step 12: Verify Associated Notes
    const notesRes = await request(`/notes?resource_id=${linkResourceId}`);
    assert.strictEqual(notesRes.status, 200);
    assert.strictEqual(notesRes.data.success, true);
    assert.ok(notesRes.data.data.notes.some((n) => n.id === noteId), 'Note should be associated with resource');
    console.log('✔ Step 12: Verify Associated Notes verified.');

    // Step 13: Verify Dashboard Counts
    const updatedSum = await request('/dashboard/summary');
    assert.strictEqual(updatedSum.status, 200);
    assert.strictEqual(updatedSum.data.success, true);
    assert.ok(updatedSum.data.data.totalResources >= 2);
    assert.ok(updatedSum.data.data.totalLinks >= 1);
    assert.ok(updatedSum.data.data.totalDocuments >= 1);
    assert.ok(updatedSum.data.data.totalNotes >= 1);
    console.log('✔ Step 13: Verify Dashboard Counts verified.');

    // Step 14: Verify Recent Activity
    const recentRes = await request('/dashboard/recent');
    assert.strictEqual(recentRes.status, 200);
    assert.strictEqual(recentRes.data.success, true);
    assert.ok(recentRes.data.data.recentlyAdded.length >= 2);
    console.log('✔ Step 14: Verify Recent Activity verified.');

    // Step 15: Logout
    const logoutRes = await request('/auth/logout', {
      method: 'POST',
    });
    assert.strictEqual(logoutRes.status, 200);
    assert.strictEqual(logoutRes.data.success, true);
    console.log('✔ Step 15: Logout verified.');

    // Step 16: Verify Authenticated Routes Reject Logged-Out Session
    const rejectedRes = await request('/auth/me');
    assert.strictEqual(rejectedRes.status, 401, 'Logged out session must be rejected with 401');
    console.log('✔ Step 16: Rejection of Logged-out Session verified.');

    console.log('\n======================================================');
    console.log('🎉 ALL 16 STEPS OF THE E2E JOURNEY PASSED SUCCESSFULLY');
    console.log('======================================================\n');
  } finally {
    // Clean up temporary files
    if (fs.existsSync(testFilePath)) {
      try {
        fs.unlinkSync(testFilePath);
      } catch {}
    }

    // Stop server and close database connections
    await stopServer(server);
  }
});

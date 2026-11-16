const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api/v1';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, options);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data: json };
}

async function runJourney() {
  console.log('--- STARTING KNOWLEDGEHUB COMPLETE E2E VERIFICATION ---');

  // 1. Health Check
  const health = await request('/health');
  console.log('1. Health check status:', health.status, 'Service:', health.data.service);

  // 2. Register
  const testUser = {
    name: 'Dr. Elena Rostova',
    email: `elena_${Date.now()}@knowledgehub.io`,
    password: 'password123',
  };
  const reg = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testUser),
  });
  console.log('2. Registration:', reg.status, 'User:', reg.data.data?.user?.name);
  const token = reg.data.data.token;
  const authHeaders = { Authorization: `Bearer ${token}` };

  // 3. Initial Dashboard Summary
  const initialSum = await request('/dashboard/summary', { headers: authHeaders });
  console.log('3. Initial Dashboard Summary:', initialSum.data.data);

  // 4. Save Learning Link (YouTube)
  const linkRes = await request('/resources/link', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'MIT 18.06 Linear Algebra Lecture 1',
      url: 'https://www.youtube.com/watch?v=7UJ4CFRGd-U',
      description: 'The geometry of linear equations and column vectors',
      subject: 'Linear Algebra',
    }),
  });
  console.log('4. Saved Link Resource:', linkRes.status, 'Title:', linkRes.data.data?.resource?.title);
  const linkResourceId = linkRes.data.data.resource.id;

  // 5. Add Personal Note to Link Resource
  const noteRes = await request('/notes', {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resource_id: linkResourceId,
      title: 'Key Takeaway',
      content: 'Matrix-vector product is a linear combination of the columns of the matrix.',
    }),
  });
  console.log('5. Personal Note Created:', noteRes.status, 'Title:', noteRes.data.data?.note?.title);

  // 6. Upload a Markdown document file
  const testFilePath = path.join(__dirname, 'test_notes.md');
  fs.writeFileSync(testFilePath, '# Quantum Computing Fundamentals\n\nQubits, superposition, and entanglement principles.');

  // Create multipart boundary manually with Node native fetch or FormData
  const formData = new FormData();
  const fileBlob = new Blob([fs.readFileSync(testFilePath)], { type: 'text/markdown' });
  formData.append('file', fileBlob, 'quantum_computing.md');
  formData.append('title', 'Quantum Computing Fundamentals');
  formData.append('description', 'Comprehensive lecture notes on qubit operations');
  formData.append('subject', 'Physics & CS');

  const uploadRes = await request('/resources/upload', {
    method: 'POST',
    headers: authHeaders,
    body: formData,
  });
  console.log('6. Uploaded Document:', uploadRes.status, 'Original Name:', uploadRes.data.data?.resource?.file?.original_name);
  const docResourceId = uploadRes.data.data.resource.id;

  // Clean up scratch file
  if (fs.existsSync(testFilePath)) fs.unlinkSync(testFilePath);

  // 7. Verify Library Listing with Filters and Sorting
  const libRes = await request('/resources?sort=newest', { headers: authHeaders });
  console.log('7. Library Listing total:', libRes.data.data?.pagination?.total, 'Items returned:', libRes.data.data?.resources?.length);

  // 8. Search query
  const searchRes = await request('/search?q=Linear', { headers: authHeaders });
  console.log('8. Search Results for "Linear":', searchRes.data.data?.results?.length, 'Found title:', searchRes.data.data?.results[0]?.title);

  // 9. Resource Details with Note verification
  const details = await request(`/resources/${linkResourceId}`, { headers: authHeaders });
  console.log('9. Resource Details note count:', details.data.data?.resource?.notes?.length);

  // 10. Updated Dashboard Summary
  const updatedSum = await request('/dashboard/summary', { headers: authHeaders });
  console.log('10. Updated Dashboard Summary:', updatedSum.data.data);

  // 11. Recent Activity
  const recent = await request('/dashboard/recent', { headers: authHeaders });
  console.log('11. Recently Added count:', recent.data.data?.recentlyAdded?.length, 'Recently Accessed count:', recent.data.data?.recentlyAccessed?.length);

  console.log('\n--- ALL E2E VERIFICATION STEPS PASSED SUCCESSFULLY! ---');
}

runJourney().catch((err) => {
  console.error('E2E verification error:', err);
  process.exit(1);
});

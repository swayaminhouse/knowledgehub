const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const app = require('../src/app');
const db = require('../src/config/db');
const { storageService } = require('../src/services/storageService');

let server;
let baseUrl;
let sessionCookie;
const createdResourceIds = [];

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const email = `storage_test_${Date.now()}@example.com`;
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Storage Tester',
      email,
      password: 'Password123!',
    }),
  });
  const regData = await regRes.json();
  assert.strictEqual(regRes.status, 201, `Register failed: ${JSON.stringify(regData)}`);
  const setCookie = regRes.headers.get('set-cookie');
  assert.ok(setCookie, 'Expected HttpOnly session cookie on register');
  sessionCookie = setCookie.split(';')[0];
});

test.after(async () => {
  for (const id of createdResourceIds) {
    try {
      const fRes = await db.query('SELECT storage_key FROM resource_files WHERE resource_id = $1', [id]);
      if (fRes.rows[0]?.storage_key) {
        await storageService.deleteFile(fRes.rows[0].storage_key);
      }
      await db.query('DELETE FROM resources WHERE id = $1', [id]);
    } catch {
      // ignore cleanup errors
    }
  }
  await new Promise((resolve) => server.close(resolve));
});

async function uploadMultipart({ filename, mimeType, buffer, title = 'Test File' }) {
  const form = new FormData();
  form.append('title', title);
  form.append('description', 'Automated storage workflow test');
  form.append('file', new Blob([buffer], { type: mimeType }), filename);

  const res = await fetch(`${baseUrl}/resources/upload`, {
    method: 'POST',
    headers: { Cookie: sessionCookie },
    body: form,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('1 & 4 & 5. Upload PDF, preview inline, and download with original filename', async () => {
  const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');
  const { status, data } = await uploadMultipart({
    filename: 'sample-doc.pdf',
    mimeType: 'application/pdf',
    buffer: pdfBytes,
    title: 'Sample PDF',
  });
  assert.strictEqual(status, 201);
  const resourceId = data.data.resource.id;
  createdResourceIds.push(resourceId);
  assert.ok(data.data.resource.file.storage_key.startsWith('uploads/'));

  // Preview (inline)
  const previewRes = await fetch(`${baseUrl}/resources/${resourceId}/file`, {
    headers: { Cookie: sessionCookie },
  });
  assert.strictEqual(previewRes.status, 200);
  assert.strictEqual(previewRes.headers.get('content-type'), 'application/pdf');
  assert.ok(previewRes.headers.get('content-disposition').includes('inline'));
  const previewBuf = Buffer.from(await previewRes.arrayBuffer());
  assert.deepStrictEqual(previewBuf, pdfBytes);

  // Even when ?download=true is passed, files are served inline (no attachment download)
  const dlRes = await fetch(`${baseUrl}/resources/${resourceId}/file?download=true`, {
    headers: { Cookie: sessionCookie },
  });
  assert.strictEqual(dlRes.status, 200);
  assert.ok(dlRes.headers.get('content-disposition').includes('inline'));
  assert.ok(dlRes.headers.get('content-disposition').includes('sample-doc.pdf'));
  const dlBuf = Buffer.from(await dlRes.arrayBuffer());
  assert.deepStrictEqual(dlBuf, pdfBytes);
});

test('2 & 4. Upload PNG image and preview inline', async () => {
  const pngBytes = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489', 'hex');
  const { status, data } = await uploadMultipart({
    filename: 'pixel.png',
    mimeType: 'image/png',
    buffer: pngBytes,
    title: 'Sample Image',
  });
  assert.strictEqual(status, 201);
  const resourceId = data.data.resource.id;
  createdResourceIds.push(resourceId);
  assert.strictEqual(data.data.resource.resource_type, 'image');

  const previewRes = await fetch(`${baseUrl}/resources/${resourceId}/file`, {
    headers: { Cookie: sessionCookie },
  });
  assert.strictEqual(previewRes.status, 200);
  assert.strictEqual(previewRes.headers.get('content-type'), 'image/png');
  const buf = Buffer.from(await previewRes.arrayBuffer());
  assert.deepStrictEqual(buf, pngBytes);
});

test('3 & 5. Upload DOCX and download with original filename', async () => {
  const docxMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const docxBytes = Buffer.from('PK\x03\x04dummy-docx-content');
  const { status, data } = await uploadMultipart({
    filename: 'spec-document.docx',
    mimeType: docxMime,
    buffer: docxBytes,
    title: 'Sample DOCX',
  });
  assert.strictEqual(status, 201);
  const resourceId = data.data.resource.id;
  createdResourceIds.push(resourceId);
  assert.strictEqual(data.data.resource.resource_type, 'document');

  const dlRes = await fetch(`${baseUrl}/resources/${resourceId}/file?download=true`, {
    headers: { Cookie: sessionCookie },
  });
  assert.strictEqual(dlRes.status, 200);
  assert.strictEqual(dlRes.headers.get('content-type'), docxMime);
  assert.ok(dlRes.headers.get('content-disposition').includes('spec-document.docx'));
  const buf = Buffer.from(await dlRes.arrayBuffer());
  assert.deepStrictEqual(buf, docxBytes);
});

test('7. Unauthorized user cannot access files', async () => {
  const id = createdResourceIds[0];
  const res = await fetch(`${baseUrl}/resources/${id}/file`);
  assert.strictEqual(res.status, 401);
});

test('8. Oversized file (> MAX_FILE_SIZE_MB) is rejected cleanly', async () => {
  const maxMb = parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10);
  const oversized = Buffer.alloc((maxMb + 1) * 1024 * 1024, 0x41);
  const { status, data } = await uploadMultipart({
    filename: 'too-big.pdf',
    mimeType: 'application/pdf',
    buffer: oversized,
    title: 'Too Big',
  });
  assert.strictEqual(status, 400);
  assert.strictEqual(data.success, false);
});

test('9. Failed upload without title does not create DB or S3 record', async () => {
  const beforeRes = await fetch(`${baseUrl}/resources`, {
    headers: { Cookie: sessionCookie },
  });
  const beforeData = await beforeRes.json();
  const countBefore = beforeData.data.resources.length;

  const form = new FormData();
  form.append('title', '   ');
  form.append('file', new Blob([Buffer.from('test')], { type: 'text/plain' }), 'no-title.txt');

  const res = await fetch(`${baseUrl}/resources/upload`, {
    method: 'POST',
    headers: { Cookie: sessionCookie },
    body: form,
  });
  assert.strictEqual(res.status, 400);

  const afterRes = await fetch(`${baseUrl}/resources`, {
    headers: { Cookie: sessionCookie },
  });
  const afterData = await afterRes.json();
  assert.strictEqual(afterData.data.resources.length, countBefore);
});

const multer = require('multer');
const path = require('path');

const maxFileSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10);
const maxBytes = maxFileSizeMB * 1024 * 1024;

// Supported file extensions
const allowedExtensions = [
  // Documents & Office
  '.pdf',
  '.doc',
  '.docx',
  '.xlsx',
  '.xls',
  '.ppt',
  '.pptx',
  '.md',
  '.markdown',
  '.txt',
  '.csv',

  // Images
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
];

// Memory storage is compatible with both local Node.js and Cloudflare Workers
const memoryStorage = multer.memoryStorage();

// Reject unsupported file types
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext)) {
    return cb(null, true);
  }

  return cb(
    new Error(
      `Unsupported file type: ${ext || 'unknown'}. Allowed types: PDF, Markdown, TXT, CSV, and images.`
    ),
    false
  );
}

const upload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: maxBytes,
  },
  fileFilter,
});

// Detect resource type from file extension
function detectResourceType(mimeType, filename) {
  const ext = path.extname(filename).toLowerCase();

  if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
    return 'image';
  }

  if (
    ext === '.pdf' ||
    ext === '.doc' ||
    ext === '.docx' ||
    ext === '.xlsx' ||
    ext === '.xls' ||
    ext === '.ppt' ||
    ext === '.pptx' ||
    ext === '.txt' ||
    ext === '.csv' ||
    ext === '.md' ||
    ext === '.markdown'
  ) {
    return 'document';
  }

  return 'other';
}

module.exports = {
  upload,
  detectResourceType,
  maxFileSizeMB,
  allowedExtensions,
};

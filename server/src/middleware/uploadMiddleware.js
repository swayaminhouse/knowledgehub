const multer = require('multer');
const path = require('path');
const os = require('os');

const maxFileSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10);
const maxBytes = maxFileSizeMB * 1024 * 1024;

// Only supported file extensions
const allowedExtensions = [
  // PDF
  '.pdf',

  // Images
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',

  // Text and CSV
  '.txt',
  '.csv',
];

// Use temporary directory for uploads
const tempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, os.tmpdir());
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      `kh_upload_${Date.now()}_${Math.random().toString(36).substring(7)}${ext}`
    );
  },
});

// Reject every file type that is not supported
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext)) {
    return cb(null, true);
  }

  return cb(
    new Error(
      `Unsupported file type: ${ext || 'unknown'}. Only PDF, images, TXT, and CSV files are allowed.`
    ),
    false
  );
}

const upload = multer({
  storage: tempStorage,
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

  if (ext === '.pdf' || ext === '.txt' || ext === '.csv') {
    return 'document';
  }

  return 'other';
}

module.exports = {
  upload,
  detectResourceType,
  maxFileSizeMB,
};
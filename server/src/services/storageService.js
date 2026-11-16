const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Base Storage Provider Interface
class StorageProvider {
  async saveFile(file) {
    throw new Error('saveFile not implemented');
  }
  async getFilePath(storageKey) {
    throw new Error('getFilePath not implemented');
  }
  async deleteFile(storageKey) {
    throw new Error('deleteFile not implemented');
  }
  async fileExists(storageKey) {
    throw new Error('fileExists not implemented');
  }
}

// Local Filesystem Storage Implementation
class LocalStorageProvider extends StorageProvider {
  constructor(baseDir = 'uploads') {
    super();
    this.baseDir = path.resolve(process.cwd(), baseDir);
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async saveFile(file) {
    // Generate safe unique storage key: timestamp-uuid-sanitized_name
    const ext = path.extname(file.originalname);
    const sanitizedBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `${Date.now()}-${uuidv4()}-${sanitizedBase}${ext}`;
    const destinationPath = path.join(this.baseDir, storageKey);

    if (file.path) {
      // Safely move across different drives (C: to H:) using copyFile + unlink
      await fs.promises.copyFile(file.path, destinationPath);
      await fs.promises.unlink(file.path).catch(() => {});
    } else if (file.buffer) {
      await fs.promises.writeFile(destinationPath, file.buffer);
    } else {
      throw new Error('Invalid file object provided to storage provider');
    }

    return {
      storageKey,
      size: file.size,
      mimeType: file.mimetype,
      originalName: file.originalname,
      destinationPath,
    };
  }

  async getFilePath(storageKey) {
    // Prevent path traversal attacks
    const safeKey = path.basename(storageKey);
    const resolvedPath = path.join(this.baseDir, safeKey);
    if (fs.existsSync(resolvedPath)) {
      return resolvedPath;
    }
    return null;
  }

  async deleteFile(storageKey) {
    const filePath = await this.getFilePath(storageKey);
    if (filePath && fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      return true;
    }
    return false;
  }

  async fileExists(storageKey) {
    const filePath = await this.getFilePath(storageKey);
    return !!filePath;
  }
}

// S3-Compatible Storage Provider (Ready for AWS S3 / Cloudflare R2 / MinIO)
class S3StorageProvider extends StorageProvider {
  constructor(config = {}) {
    super();
    this.bucket = config.bucket;
    // Reserved for @aws-sdk/client-s3 implementation
  }

  async saveFile(file) {
    throw new Error('S3 storage provider not configured. Please use local storage provider for MVP.');
  }

  async getFilePath(storageKey) {
    throw new Error('S3 storage provider not configured.');
  }

  async deleteFile(storageKey) {
    throw new Error('S3 storage provider not configured.');
  }

  async fileExists(storageKey) {
    throw new Error('S3 storage provider not configured.');
  }
}

// Factory to select active storage provider
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
const activeProvider = new LocalStorageProvider(uploadDir);

module.exports = {
  storageService: activeProvider,
  LocalStorageProvider,
  S3StorageProvider,
};

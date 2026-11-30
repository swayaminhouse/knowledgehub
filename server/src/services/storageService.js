const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { AsyncLocalStorage } = require('node:async_hooks');
const { v4: uuidv4 } = require('uuid');

const storageContext = new AsyncLocalStorage();

// Base Storage Provider Interface
class StorageProvider {
  async saveFile(file) {
    throw new Error('saveFile not implemented');
  }
  async getFileStream(storageKey) {
    throw new Error('getFileStream not implemented');
  }
  async deleteFile(storageKey) {
    throw new Error('deleteFile not implemented');
  }
  async fileExists(storageKey) {
    throw new Error('fileExists not implemented');
  }
}

// Local Filesystem Storage Provider
class LocalStorageProvider extends StorageProvider {
  constructor(baseDir = 'uploads') {
    super();
    this.baseDir = path.resolve(process.cwd(), baseDir);
    if (!fs.existsSync(this.baseDir)) {
      try {
        fs.mkdirSync(this.baseDir, { recursive: true });
      } catch (err) {
        console.warn('[Storage] Could not create uploads directory:', err.message);
      }
    }
  }

  async saveFile(file) {
    const ext = path.extname(file.originalname);
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `${Date.now()}-${uuidv4()}-${sanitizedBase}${ext}`;
    const destinationPath = path.join(this.baseDir, storageKey);

    if (file.path) {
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
    const safeKey = path.basename(storageKey);
    const resolvedPath = path.join(this.baseDir, safeKey);
    if (fs.existsSync(resolvedPath)) {
      return resolvedPath;
    }
    return null;
  }

  async getFileStream(storageKey) {
    const filePath = await this.getFilePath(storageKey);
    if (!filePath || !fs.existsSync(filePath)) {
      return null;
    }

    return {
      filePath,
      stream: fs.createReadStream(filePath),
      size: fs.statSync(filePath).size,
    };
  }

  async deleteFile(storageKey) {
    const filePath = await this.getFilePath(storageKey);
    if (filePath && fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath).catch(() => {});
      return true;
    }
    return false;
  }

  async fileExists(storageKey) {
    const filePath = await this.getFilePath(storageKey);
    return !!filePath;
  }
}

// Cloudflare R2 Storage Provider
class R2StorageProvider extends StorageProvider {
  constructor(getBucket) {
    super();
    this.getBucket = getBucket;
  }

  async saveFile(file) {
    const bucket = this.getBucket();
    if (!bucket) {
      throw new Error('Cloudflare R2 bucket is not available in the current context.');
    }

    const ext = path.extname(file.originalname);
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `${Date.now()}-${uuidv4()}-${sanitizedBase}${ext}`;

    const content =
      file.buffer ||
      (file.path ? await fs.promises.readFile(file.path) : null);

    if (!content) {
      throw new Error('Invalid file content provided for Cloudflare R2 storage.');
    }

    await bucket.put(storageKey, content, {
      httpMetadata: {
        contentType: file.mimetype || 'application/octet-stream',
      },
      customMetadata: {
        originalName: file.originalname,
      },
    });

    if (file.path && fs.existsSync(file.path)) {
      await fs.promises.unlink(file.path).catch(() => {});
    }

    return {
      storageKey,
      size: file.size,
      mimeType: file.mimetype,
      originalName: file.originalname,
    };
  }

  async getFileStream(storageKey) {
    const bucket = this.getBucket();
    if (!bucket) return null;

    const safeKey = path.basename(storageKey);
    const object = await bucket.get(safeKey);
    if (!object) return null;

    let stream;
    if (typeof Readable.fromWeb === 'function' && object.body) {
      stream = Readable.fromWeb(object.body);
    } else {
      const buffer = Buffer.from(await object.arrayBuffer());
      stream = Readable.from(buffer);
    }

    return {
      stream,
      size: object.size,
      mimeType: object.httpMetadata?.contentType || 'application/octet-stream',
    };
  }

  async deleteFile(storageKey) {
    const bucket = this.getBucket();
    if (!bucket) return false;

    const safeKey = path.basename(storageKey);
    await bucket.delete(safeKey);
    return true;
  }

  async fileExists(storageKey) {
    const bucket = this.getBucket();
    if (!bucket) return false;

    const safeKey = path.basename(storageKey);
    const head = await bucket.head(safeKey);
    return !!head;
  }
}

// Request context wrapper for Cloudflare Workers
function runWithStorage(bucket, callback) {
  if (!bucket) {
    throw new Error('Missing STORAGE_BUCKET binding.');
  }

  return storageContext.run({ bucket }, callback);
}

const uploadDir = process.env.UPLOAD_DIR || 'uploads';
const localProvider = new LocalStorageProvider(uploadDir);
const r2Provider = new R2StorageProvider(() => storageContext.getStore()?.bucket);

function getActiveProvider() {
  if (storageContext.getStore()?.bucket) {
    return r2Provider;
  }
  return localProvider;
}

const storageService = {
  saveFile: (file) => getActiveProvider().saveFile(file),
  getFileStream: (storageKey) => getActiveProvider().getFileStream(storageKey),
  getFilePath: async (storageKey) => {
    const provider = getActiveProvider();
    if (typeof provider.getFilePath === 'function') {
      return provider.getFilePath(storageKey);
    }
    return null;
  },
  deleteFile: (storageKey) => getActiveProvider().deleteFile(storageKey),
  fileExists: (storageKey) => getActiveProvider().fileExists(storageKey),
};

module.exports = {
  storageService,
  LocalStorageProvider,
  R2StorageProvider,
  runWithStorage,
};

const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { AsyncLocalStorage } = require('node:async_hooks');
const { v4: uuidv4 } = require('uuid');
<<<<<<< HEAD
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
=======
>>>>>>> origin/main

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

<<<<<<< HEAD
// S3-Compatible Storage Provider (Neon Object Storage / AWS S3)
class S3StorageProvider extends StorageProvider {
  constructor(options = {}) {
    super();
    this.bucket = options.bucket;
    this.endpoint = options.endpoint;
    this.region = options.region;
    this._client = null;
  }

  getClient() {
    if (!this._client) {
      const endpoint =
        this.endpoint ||
        process.env.AWS_ENDPOINT_URL_S3 ||
        process.env.AWS_ENDPOINT_URL;
      const region =
        this.region || process.env.AWS_REGION || 'ap-southeast-1';
      const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
      const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
      const credentials =
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined;

      this._client = new S3Client({
        forcePathStyle: true,
        endpoint,
        region,
        ...(credentials ? { credentials } : {}),
      });
    }
    return this._client;
  }

  getBucket() {
    return process.env.AWS_S3_BUCKET || this.bucket || 'assets';
  }

  async saveFile(file) {
    const client = this.getClient();
    const bucket = this.getBucket();

    const ext = path.extname(file.originalname);
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `uploads/${Date.now()}-${uuidv4()}-${sanitizedBase}${ext}`;

    const content =
      file.buffer ||
      (file.path ? await fs.promises.readFile(file.path) : null);

    if (!content) {
      throw new Error('Invalid file content provided for S3 storage.');
    }

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: storageKey,
        Body: content,
        ContentType: file.mimetype || 'application/octet-stream',
        Metadata: {
          originalName: encodeURIComponent(file.originalname || ''),
        },
      })
    );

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
    const client = this.getClient();
    const bucket = this.getBucket();

    try {
      const response = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: storageKey,
        })
      );

      let stream;
      if (response.Body && typeof response.Body.pipe === 'function') {
        stream = response.Body;
      } else if (typeof Readable.fromWeb === 'function' && response.Body) {
        stream = Readable.fromWeb(response.Body);
      } else if (response.Body) {
        const chunks = [];
        for await (const chunk of response.Body) {
          chunks.push(chunk);
        }
        stream = Readable.from(Buffer.concat(chunks));
      }

      return {
        stream,
        size: response.ContentLength,
        mimeType: response.ContentType || 'application/octet-stream',
      };
    } catch (err) {
      if (
        err.name === 'NoSuchKey' ||
        err.name === 'NotFound' ||
        err.$metadata?.httpStatusCode === 404
      ) {
        return null;
      }
      throw err;
    }
  }

  async getSignedUrl(storageKey, expiresIn = 3600) {
    const client = this.getClient();
    const bucket = this.getBucket();

    return await getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: storageKey,
      }),
      { expiresIn }
    );
  }

  async deleteFile(storageKey) {
    const client = this.getClient();
    const bucket = this.getBucket();

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: storageKey,
        })
      );
      return true;
    } catch (err) {
      console.warn('[Storage:S3] Delete failed:', err.message);
      return false;
    }
  }

  async fileExists(storageKey) {
    const client = this.getClient();
    const bucket = this.getBucket();

    try {
      await client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: storageKey,
        })
      );
      return true;
    } catch (err) {
      if (
        err.name === 'NoSuchKey' ||
        err.name === 'NotFound' ||
        err.$metadata?.httpStatusCode === 404
      ) {
        return false;
      }
      throw err;
    }
  }
}

=======
>>>>>>> origin/main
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
<<<<<<< HEAD
const s3Provider = new S3StorageProvider();
=======
>>>>>>> origin/main

function getActiveProvider() {
  if (storageContext.getStore()?.bucket) {
    return r2Provider;
  }
<<<<<<< HEAD
  if (
    (process.env.AWS_ENDPOINT_URL_S3 || process.env.AWS_ENDPOINT_URL) &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY
  ) {
    return s3Provider;
  }
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
  getSignedUrl: async (storageKey, expiresIn) => {
    const provider = getActiveProvider();
    if (typeof provider.getSignedUrl === 'function') {
      return provider.getSignedUrl(storageKey, expiresIn);
    }
    return null;
  },
=======
>>>>>>> origin/main
  deleteFile: (storageKey) => getActiveProvider().deleteFile(storageKey),
  fileExists: (storageKey) => getActiveProvider().fileExists(storageKey),
};

module.exports = {
  storageService,
  LocalStorageProvider,
  R2StorageProvider,
<<<<<<< HEAD
  S3StorageProvider,
=======
>>>>>>> origin/main
  runWithStorage,
};

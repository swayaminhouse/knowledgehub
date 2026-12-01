const path = require('path');
const { Readable } = require('stream');
const { v4: uuidv4 } = require('uuid');
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

/**
 * S3-Compatible Storage Provider for Neon Object Storage.
 * Compatible with both Node.js and Cloudflare Workers (nodejs_compat).
 */
class S3StorageProvider {
  constructor(options = {}) {
    this.bucket = options.bucket;
    this.endpoint = options.endpoint;
    this.region = options.region;
    this._client = null;
    this._clientConfigKey = null;
  }

  getClient() {
    const endpoint =
      this.endpoint ||
      process.env.AWS_ENDPOINT_URL_S3 ||
      process.env.AWS_ENDPOINT_URL;
    const region =
      this.region || process.env.AWS_REGION || 'ap-southeast-1';
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      const err = new Error(
        'Neon Object Storage is not configured. Missing AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, or AWS_SECRET_ACCESS_KEY.'
      );
      err.status = 500;
      throw err;
    }

    const configKey = `${endpoint}|${region}|${accessKeyId}|${secretAccessKey}`;
    if (!this._client || this._clientConfigKey !== configKey) {
      this._client = new S3Client({
        forcePathStyle: true,
        endpoint,
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this._clientConfigKey = configKey;
    }

    return this._client;
  }

  getBucket() {
    return process.env.AWS_S3_BUCKET || this.bucket || 'assets';
  }

  buildStorageKey(originalName = 'file') {
    const ext = path.extname(originalName).toLowerCase();
    const sanitizedBase =
      path
        .basename(originalName, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 80) || 'file';
    return `uploads/${Date.now()}-${uuidv4()}-${sanitizedBase}${ext}`;
  }

  async saveFile(file) {
    if (!file || !file.buffer) {
      throw new Error('Invalid file buffer provided for Neon Object Storage.');
    }

    const client = this.getClient();
    const bucket = this.getBucket();
    const storageKey = this.buildStorageKey(file.originalname);
    const mimeType = file.mimetype || 'application/octet-stream';

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: storageKey,
        Body: file.buffer,
        ContentType: mimeType,
        ContentLength: file.buffer.length,
        Metadata: {
          originalName: encodeURIComponent(file.originalname || 'file'),
        },
      })
    );

    return {
      storageKey,
      size: file.size ?? file.buffer.length,
      mimeType,
      originalName: file.originalname,
    };
  }

  async getFileStream(storageKey) {
    if (!storageKey) return null;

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

    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: storageKey,
      }),
      { expiresIn }
    );
  }

  async deleteFile(storageKey) {
    if (!storageKey) return false;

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
    if (!storageKey) return false;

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

const s3Provider = new S3StorageProvider();

const storageService = {
  saveFile: (file) => s3Provider.saveFile(file),
  getFileStream: (storageKey) => s3Provider.getFileStream(storageKey),
  getSignedUrl: (storageKey, expiresIn) =>
    s3Provider.getSignedUrl(storageKey, expiresIn),
  deleteFile: (storageKey) => s3Provider.deleteFile(storageKey),
  fileExists: (storageKey) => s3Provider.fileExists(storageKey),
};

module.exports = {
  storageService,
  S3StorageProvider,
};

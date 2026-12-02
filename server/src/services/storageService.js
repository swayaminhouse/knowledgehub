const path = require('path');
const { Readable } = require('stream');
const { v4: uuidv4 } = require('uuid');
const { AwsClient } = require('aws4fetch');

/**
 * S3-Compatible Storage Provider for Neon Object Storage using aws4fetch.
 * 100% compatible with Cloudflare Workers (no NodeHttpHandler / AWS SDK runtimeConfig issues)
 * and Node.js 18+.
 */
class S3StorageProvider {
  constructor(options = {}) {
    this.bucket = options.bucket;
    this.endpoint = options.endpoint;
    this.region = options.region;
    this._client = null;
    this._clientConfigKey = null;
  }

  getConfig() {
    const endpoint = (
      this.endpoint ||
      process.env.AWS_ENDPOINT_URL_S3 ||
      process.env.AWS_ENDPOINT_URL ||
      ''
    ).replace(/\/+$/, '');
    const region = this.region || process.env.AWS_REGION || 'ap-southeast-1';
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    const bucket = process.env.AWS_S3_BUCKET || this.bucket || 'assets';

    if (!endpoint || !accessKeyId || !secretAccessKey) {
      const err = new Error(
        'Neon Object Storage is not configured. Missing AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, or AWS_SECRET_ACCESS_KEY.'
      );
      err.status = 500;
      throw err;
    }

    return { endpoint, region, accessKeyId, secretAccessKey, bucket };
  }

  getClient() {
    const { endpoint, region, accessKeyId, secretAccessKey, bucket } =
      this.getConfig();

    const configKey = `${endpoint}|${region}|${accessKeyId}|${secretAccessKey}`;
    if (!this._client || this._clientConfigKey !== configKey) {
      this._client = new AwsClient({
        accessKeyId,
        secretAccessKey,
        region,
        service: 's3',
      });
      this._clientConfigKey = configKey;
    }

    return { client: this._client, endpoint, bucket };
  }

  getObjectUrl(endpoint, bucket, storageKey) {
    const encodedKey = storageKey
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/');
    return `${endpoint}/${encodeURIComponent(bucket)}/${encodedKey}`;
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

    const { client, endpoint, bucket } = this.getClient();
    const storageKey = this.buildStorageKey(file.originalname);
    const mimeType = file.mimetype || 'application/octet-stream';
    const url = this.getObjectUrl(endpoint, bucket, storageKey);

    const res = await client.fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(file.buffer.length),
        'x-amz-meta-originalname': encodeURIComponent(
          file.originalname || 'file'
        ),
      },
      body: file.buffer,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `Failed to upload file to Neon Object Storage (${res.status}): ${errText}`
      );
    }

    return {
      storageKey,
      size: file.size ?? file.buffer.length,
      mimeType,
      originalName: file.originalname,
    };
  }

  async getFileStream(storageKey) {
    if (!storageKey) return null;

    const { client, endpoint, bucket } = this.getClient();
    const url = this.getObjectUrl(endpoint, bucket, storageKey);

    const res = await client.fetch(url, { method: 'GET' });
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `Failed to retrieve file from Neon Object Storage (${res.status}): ${errText}`
      );
    }

    let stream;
    if (typeof Readable.fromWeb === 'function' && res.body) {
      stream = Readable.fromWeb(res.body);
    } else {
      const buffer = Buffer.from(await res.arrayBuffer());
      stream = Readable.from(buffer);
    }

    const contentLength = res.headers.get('content-length');
    return {
      stream,
      size: contentLength ? Number(contentLength) : undefined,
      mimeType: res.headers.get('content-type') || 'application/octet-stream',
    };
  }

  async getSignedUrl(storageKey, expiresIn = 3600) {
    const { client, endpoint, bucket } = this.getClient();
    const url = new URL(this.getObjectUrl(endpoint, bucket, storageKey));
    url.searchParams.set('X-Amz-Expires', String(expiresIn));

    const signed = await client.sign(url.toString(), {
      method: 'GET',
      aws: { signQuery: true },
    });
    return signed.url;
  }

  async deleteFile(storageKey) {
    if (!storageKey) return false;

    const { client, endpoint, bucket } = this.getClient();
    const url = this.getObjectUrl(endpoint, bucket, storageKey);

    try {
      const res = await client.fetch(url, { method: 'DELETE' });
      return res.ok || res.status === 404;
    } catch (err) {
      console.warn('[Storage:S3] Delete failed:', err.message);
      return false;
    }
  }

  async fileExists(storageKey) {
    if (!storageKey) return false;

    const { client, endpoint, bucket } = this.getClient();
    const url = this.getObjectUrl(endpoint, bucket, storageKey);

    const res = await client.fetch(url, { method: 'HEAD' });
    if (res.status === 404) return false;
    if (!res.ok) {
      throw new Error(
        `Failed to check file existence in Neon Object Storage (${res.status})`
      );
    }
    return true;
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

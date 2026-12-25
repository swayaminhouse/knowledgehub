import { createServer } from 'node:https';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import dbModule from './src/config/db.js';

const { runWithHyperdrive, closeRequestHyperdriveClient } = dbModule;

let appPromise;

async function getApp() {
  if (!appPromise) {
    appPromise = import('./src/app.js').then((appModule) => {
      return appModule.default || appModule;
    });
  }

  return appPromise;
}

const server = createServer(async (req, res) => {
  try {
    if (env.HYPERDRIVE?.connectionString) {
      process.env.HYPERDRIVE_CONNECTION_STRING =
        env.HYPERDRIVE.connectionString;
    }

    if (env.SESSION_SECRET) {
      process.env.SESSION_SECRET = env.SESSION_SECRET;
    }

    if (env.JWT_SECRET) {
      process.env.JWT_SECRET = env.JWT_SECRET;
    }

    if (env.CLIENT_URL) {
      process.env.CLIENT_URL = env.CLIENT_URL;
    }

    if (env.AWS_ENDPOINT_URL_S3) {
      process.env.AWS_ENDPOINT_URL_S3 = env.AWS_ENDPOINT_URL_S3;
    }

    if (env.AWS_ACCESS_KEY_ID) {
      process.env.AWS_ACCESS_KEY_ID = env.AWS_ACCESS_KEY_ID;
    }

    if (env.AWS_SECRET_ACCESS_KEY) {
      process.env.AWS_SECRET_ACCESS_KEY =
        env.AWS_SECRET_ACCESS_KEY;
    }

    if (env.AWS_REGION) {
      process.env.AWS_REGION = env.AWS_REGION;
    }

    if (env.AWS_S3_BUCKET) {
      process.env.AWS_S3_BUCKET = env.AWS_S3_BUCKET;
    }

    const app = await getApp();
    if (env.HYPERDRIVE?.connectionString) {
      runWithHyperdrive(env.HYPERDRIVE.connectionString, () => {
        let cleanedUp = false;
        const cleanup = () => {
          if (cleanedUp) return;
          cleanedUp = true;
          closeRequestHyperdriveClient().catch(() => {});
        };
        res.once('finish', cleanup);
        res.once('close', cleanup);
        app(req, res);
      });
    } else {
      app(req, res);
    }
  } catch (error) {
    console.error('Worker request error:', error);

    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'application/json',
      });
    }

    res.end(JSON.stringify({
      success: false,
      message: 'Internal server error',
    }));
  }
});

export default httpServerHandler(server);
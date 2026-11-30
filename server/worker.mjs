import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

import appModule from './src/app.js';
import dbModule from './src/config/db.js';
import storageModule from './src/services/storageService.js';

const app = appModule.default || appModule;
const db = dbModule.default || dbModule;
const storage = storageModule.default || storageModule;

// Wrap every request with Hyperdrive and R2 storage contexts BEFORE Express routes execute
const server = createServer((req, res) => {
  try {
    const sessionSecret =
      env.SESSION_SECRET || 'knowledgehub_super_secret_session_key_2026';
    process.env.SESSION_SECRET = sessionSecret;
    process.env.JWT_SECRET = env.JWT_SECRET || sessionSecret;
    process.env.COOKIE_SECURE = env.COOKIE_SECURE || 'true';
    if (env.CLIENT_URL) process.env.CLIENT_URL = env.CLIENT_URL;

    const runExpress = () => {
      if (env.STORAGE_BUCKET && storage.runWithStorage) {
        return storage.runWithStorage(env.STORAGE_BUCKET, () => app(req, res));
      }
      return app(req, res);
    };

    if (env.HYPERDRIVE?.connectionString) {
      return db.runWithHyperdrive(env.HYPERDRIVE.connectionString, runExpress);
    }

    return runExpress();
  } catch (err) {
    console.error('[Worker Server Error]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: err.message || 'Internal Server Error' }));
  }
});

export default httpServerHandler(server);

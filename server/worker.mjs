import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';

import appModule from './src/app.js';
import dbModule from './src/config/db.js';
import storageModule from './src/services/storageService.js';

const app = appModule.default || appModule;
const db = dbModule.default || dbModule;
const storage = storageModule.default || storageModule;

let handler = null;

export default {
  async fetch(request, env, ctx) {
    try {
      if (!env.SESSION_SECRET) {
        throw new Error('SESSION_SECRET Worker secret is missing.');
      }

      if (!env.HYPERDRIVE?.connectionString) {
        throw new Error('HYPERDRIVE binding is missing.');
      }

      process.env.SESSION_SECRET = env.SESSION_SECRET;
      process.env.JWT_SECRET = env.JWT_SECRET || env.SESSION_SECRET;
      process.env.COOKIE_SECURE = env.COOKIE_SECURE || 'true';
      if (env.CLIENT_URL) process.env.CLIENT_URL = env.CLIENT_URL;

      if (!handler) {
        const server = createServer((req, res) => {
          app(req, res);
        });

        handler = httpServerHandler(server);
      }

      const runWithDb = () =>
        db.runWithHyperdrive(env.HYPERDRIVE.connectionString, () =>
          handler(request, env, ctx)
        );

      if (env.STORAGE_BUCKET && storage.runWithStorage) {
        return await storage.runWithStorage(env.STORAGE_BUCKET, runWithDb);
      }

      return await runWithDb();
    } catch (error) {
      console.error('KnowledgeHub Worker error:', error);

      return new Response(
        JSON.stringify({
          success: false,
          message: 'Internal server error',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }
  },
};

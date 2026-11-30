import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';

import appModule from './src/app.js';
import dbModule from './src/config/db.js';
import storageModule from './src/services/storageService.js';

const app = appModule.default || appModule;
const db = dbModule.default || dbModule;
const storage = storageModule.default || storageModule;

const server = createServer((req, res) => {
  app(req, res);
});

const nodeHandler = httpServerHandler(server);

export default {
  async fetch(request, env, ctx) {
    try {
      const sessionSecret =
        env.SESSION_SECRET || 'knowledgehub_super_secret_session_key_2026';
      process.env.SESSION_SECRET = sessionSecret;
      process.env.JWT_SECRET = env.JWT_SECRET || sessionSecret;
      process.env.COOKIE_SECURE = env.COOKIE_SECURE || 'true';
      if (env.CLIENT_URL) process.env.CLIENT_URL = env.CLIENT_URL;

      const connectionString = env.HYPERDRIVE?.connectionString;
      if (!connectionString) {
        throw new Error(
          'HYPERDRIVE binding is missing or not configured. Check Hyperdrive ID in wrangler.jsonc.'
        );
      }

      const runWithDb = () =>
        db.runWithHyperdrive(connectionString, () =>
          nodeHandler.fetch(request, env, ctx)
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
          message: error.message || 'Internal server error',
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

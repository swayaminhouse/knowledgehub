
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';

const require = createRequire(import.meta.url);

let handler = null;
let db = null;

export default {
  async fetch(request, env, ctx) {
    try {
      if (!env.SESSION_SECRET) {
        throw new Error('SESSION_SECRET Worker secret is missing.');
      }

      if (!env.HYPERDRIVE?.connectionString) {
        throw new Error('HYPERDRIVE binding is missing.');
      }

      // Initialize the Express application after receiving Worker secrets.
      if (!handler) {
        process.env.SESSION_SECRET = env.SESSION_SECRET;
        process.env.COOKIE_SECURE = 'true';
        process.env.CLIENT_URL = 'https://knowledgemanagement.pages.dev';

        const app = require('./src/app.js');
        db = require('./src/config/db.js');

        const server = createServer((req, res) => {
          app(req, res);
        });

        handler = httpServerHandler(server);
      }

      return await db.runWithHyperdrive(
        env.HYPERDRIVE.connectionString,
        () => handler(request, env, ctx)
      );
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

import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import appModule from './src/app.js';

const app = appModule.default || appModule;

const server = createServer((req, res) => {
  if (env.HYPERDRIVE?.connectionString) {
    process.env.HYPERDRIVE_CONNECTION_STRING = env.HYPERDRIVE.connectionString;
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

  app(req, res);
});

export default httpServerHandler(server);

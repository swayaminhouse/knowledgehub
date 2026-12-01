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
<<<<<<< HEAD
  if (env.AWS_ENDPOINT_URL_S3) {
    process.env.AWS_ENDPOINT_URL_S3 = env.AWS_ENDPOINT_URL_S3;
  }
  if (env.AWS_ACCESS_KEY_ID) {
    process.env.AWS_ACCESS_KEY_ID = env.AWS_ACCESS_KEY_ID;
  }
  if (env.AWS_SECRET_ACCESS_KEY) {
    process.env.AWS_SECRET_ACCESS_KEY = env.AWS_SECRET_ACCESS_KEY;
  }
  if (env.AWS_REGION) {
    process.env.AWS_REGION = env.AWS_REGION;
  }
  if (env.AWS_S3_BUCKET) {
    process.env.AWS_S3_BUCKET = env.AWS_S3_BUCKET;
  }
=======
>>>>>>> origin/main

  app(req, res);
});

export default httpServerHandler(server);

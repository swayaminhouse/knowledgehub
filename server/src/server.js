const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = require('./app');
const { initDatabase, closeDatabase } = require('./config/db');

const PORT = Number(process.env.PORT) || 5002;

async function startServer(port = PORT) {
  try {
    await initDatabase();

    return new Promise((resolve, reject) => {
      const server = app.listen(port, () => {
        const activePort = server.address().port;
        console.log('\n=================================================');
        console.log(`🚀 KnowledgeHub API Server running on port ${activePort}`);
        console.log(`📡 Base API URL: http://localhost:${activePort}/api/v1`);
        console.log(`🩺 Health check: http://localhost:${activePort}/api/v1/health`);
        console.log('=================================================\n');
        resolve(server);
      });

      server.once('error', reject);
    });
  } catch (error) {
    console.error('Fatal error starting KnowledgeHub server:', error);
    throw error;
  }
}

async function stopServer(server) {
  if (!server) return;

  return new Promise((resolve, reject) => {
    server.close(async (error) => {
      try {
        await closeDatabase();
      } catch (dbError) {
        console.error('[DB] Error closing database connection:', dbError.message);
      }

      if (error) {
        return reject(error);
      }
      resolve();
    });
  });
}

// Graceful shutdown handling for standalone processes
if (require.main === module) {
  startServer()
    .then((server) => {
      const shutdown = (signal) => {
        console.log(`${signal} received. Closing HTTP server...`);
        stopServer(server).finally(() => {
          process.exit(0);
        });
      };

      process.once('SIGTERM', () => shutdown('SIGTERM'));
      process.once('SIGINT', () => shutdown('SIGINT'));
    })
    .catch(() => {
      process.exit(1);
    });
}

module.exports = { app, startServer, stopServer };

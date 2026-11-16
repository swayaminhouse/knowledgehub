const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const app = require('./app');
const { initDatabase } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Attempt database connection & auto-migration
    await initDatabase();
                                                                                                                              
    const server = app.listen(PORT, () => {
      console.log(`\n=================================================`);
      console.log(`🚀 KnowledgeHub API Server running on port ${PORT}`);
      console.log(`📡 Base API URL: http://localhost:${PORT}/api/v1`);
      console.log(`🩺 Health check: http://localhost:${PORT}/api/v1/health`);
      console.log(`=================================================\n`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('HTTP server closed');
      });
    });
  } catch (error) {
    console.error('Fatal error starting KnowledgeHub server:', error);
    process.exit(1);
  }
}

startServer();

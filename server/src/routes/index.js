const express = require('express');
const router = express.Router();
const authRoutes = require('./authRoutes');
const resourceRoutes = require('./resourceRoutes');
const noteRoutes = require('./noteRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const searchRoutes = require('./searchRoutes');
const { checkDatabaseHealth } = require('../config/db');
const faqRoutes = require('./faqRoutes');

// Health check endpoint
router.get('/health', async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const isHealthy = dbHealth.status === 'healthy' || dbHealth.status === 'development_fallback';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'online' : 'error',
    service: 'KnowledgeHub API',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: dbHealth,
  });
});

// Mounted modules
router.use('/auth', authRoutes);
router.use('/resources', resourceRoutes);
router.use('/notes', noteRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/search', searchRoutes);
router.use('/faq', faqRoutes);

module.exports = router;

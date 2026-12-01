<<<<<<< HEAD
require('dotenv').config();
=======
>>>>>>> origin/main
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);

const { pool } = require('./config/db');
const apiRoutes = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

<<<<<<< HEAD
=======
require('dotenv').config();

>>>>>>> origin/main
// Trust reverse proxy (Nginx / Cloudflare)
app.set('trust proxy', true);

// CORS configuration
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

const defaultOrigins = [
  'http://localhost:5179',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5179',
  'http://127.0.0.1:5173',
  'https://knowledgehub-frontend.pages.dev',
];

const allowedOrigins = Array.from(
  new Set([...configuredOrigins, ...defaultOrigins])
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as curl, mobile apps, or server-to-server requests)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, '');
      if (
        allowedOrigins.includes(normalizedOrigin) ||
        normalizedOrigin.endsWith('.pages.dev')
      ) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session configuration
const isSecure = process.env.COOKIE_SECURE === 'true';

app.use(
  session({
    store: new PgSession({
      pool,
      createTableIfMissing: false,
      disableTouch: true,
      pruneSessionInterval: false,
    }),
    name: 'knowledgehub.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

// Mount API routes under /api/v1
app.use('/api/v1', apiRoutes);

// Root greeting
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the KnowledgeHub API service.',
    documentation: '/api/v1/health',
  });
});

// 404 Not Found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
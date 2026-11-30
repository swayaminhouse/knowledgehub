  const db = require('../config/db');
  const jwt = require('jsonwebtoken');

  const JWT_SECRET =
    process.env.JWT_SECRET || 'knowledgehub_jwt_secret_token_key_2026';

  async function authenticate(req, res, next) {
    try {
      let userId = req.session?.userId;

      // Fallback to JWT Authorization Bearer header if session is not present
      if (!userId && req.headers.authorization) {
        const authHeader = req.headers.authorization;
        if (authHeader.startsWith('Bearer ')) {
          const token = authHeader.substring(7).trim();
          try {
            const decoded = jwt.verify(token, JWT_SECRET);
            if (decoded && decoded.id) {
              userId = decoded.id;
            }
          } catch {
            // Invalid or expired JWT token
          }
        }
      }

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Please log in to continue.',
        });
      }

      const userRes = await db.query(
        `SELECT id, name, email, role, created_at
        FROM users
        WHERE id = $1`,
        [userId]
      );

      if (userRes.rows.length === 0) {
        if (req.session) {
          req.session.destroy(() => { });
        }

        return res.status(401).json({
          success: false,
          message: 'User account not found. Please log in again.',
        });
      }

      req.user = userRes.rows[0];

      next();
    } catch (error) {
      next(error);
    }
  }

  // Middleware to allow only admins
  function requireAdmin(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Please log in to continue.',
      });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin permission required.',
      });
    }

    next();
  }

  module.exports = {
    authenticate,
    requireAdmin,
  };
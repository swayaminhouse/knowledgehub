  const db = require('../config/db');

  async function authenticate(req, res, next) {
    try {
      const userId = req.session?.userId;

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
        req.session.destroy(() => { });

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
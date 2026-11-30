const express = require('express');

const router = express.Router();

const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { rateLimiter } = require('../middleware/rateLimiter');

// Rate limit registration and login to help prevent brute-force attempts.
const authLimiter = rateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
});

// Public user registration — always creates a user role.
router.post('/register', authLimiter, authController.register);

// Admin registration — requires the private admin registration key.
router.post('/register-admin', authLimiter, authController.registerAdmin);

// Login for both admins and regular users.
router.post('/login', authLimiter, authController.login);

router.post('/logout', authController.logout);

router.post('/refresh', authenticate, authController.refreshToken);

router.get('/me', authenticate, authController.getMe);

router.patch('/change-password', authenticate, authController.changePassword);

module.exports = router;
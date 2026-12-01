const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../config/db');


  const JWT_SECRET = process.env.JWT_SECRET;

function generateToken(user) {
<<<<<<< HEAD
  const secret = process.env.JWT_SECRET || JWT_SECRET;
=======
>>>>>>> origin/main
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
<<<<<<< HEAD
    secret,
=======
    JWT_SECRET,
>>>>>>> origin/main
    { expiresIn: '7d' }
  );
}

const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} = require('../validators/authValidator');

function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    // Regenerate the session ID when a user signs in.
    req.session.regenerate((error) => {
      if (error) {
        return reject(error);
      }

      req.session.userId = userId;

      req.session.save((saveError) => {
        if (saveError) {
          return reject(saveError);
        }

        resolve();
      });
    });
  });
}

// Shared account creation function.
// The role is supplied by the backend, never trusted from the request body.
async function createAccount(req, res, role) {
  const validatedData = registerSchema.parse(req.body);
  const { name, email, password } = validatedData;
  const normalizedEmail = email.toLowerCase();

  const existing = await db.query(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email address already exists.',
    });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const insertResult = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, normalizedEmail, passwordHash, role]
  );

  const user = insertResult.rows[0];

  await startSession(req, user.id);
  const token = generateToken(user);

  return res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
      },
      token,
    },
  });
}

// Public user registration.
// The role is always "user", regardless of any role value sent by the client.
async function register(req, res, next) {
  try {
    return await createAccount(req, res, 'user');
  } catch (error) {
    next(error);
  }
}

// Admin registration.
// Requires a private key configured in the backend .env file.
async function registerAdmin(req, res, next) {
  try {
    const configuredKey = process.env.ADMIN_REGISTRATION_KEY;
    const submittedKey = req.body?.adminKey;

    if (!configuredKey) {
      return res.status(503).json({
        success: false,
        message: 'Admin registration is not configured.',
      });
    }

    if (
      typeof submittedKey !== 'string' ||
      submittedKey !== configuredKey
    ) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin registration key.',
      });
    }

    return await createAccount(req, res, 'admin');
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const validatedData = loginSchema.parse(req.body);
    const email = validatedData.email.trim().toLowerCase();
    const password = validatedData.password;

    const result = await db.query(
      `SELECT id, name, email, password_hash, role, created_at
       FROM users
       WHERE LOWER(TRIM(email)) = $1`,
      [email]
    );

    console.log('[LOGIN DEBUG] User found:', result.rows.length > 0);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );
    console.log('[LOGIN DEBUG] Password matched:', isPasswordValid);
    console.log(
      '[LOGIN DEBUG] Hash format:',
      user.password_hash?.substring(0, 7),
      'Length:',
      user.password_hash?.length
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    await startSession(req, user.id);
    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

function logout(req, res, next) {
  const isSecure = process.env.COOKIE_SECURE === 'true';
  const clearCookieOptions = {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
  };

  if (!req.session) {
    res.clearCookie('knowledgehub.sid', clearCookieOptions);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  }

  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('knowledgehub.sid', clearCookieOptions);

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  });
}

function refreshToken(req, res) {
  const token = generateToken(req.user);
  return res.status(200).json({
    success: true,
    message: 'Token refreshed successfully.',
    data: {
      user: req.user,
      token,
    },
  });
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

async function changePassword(req, res, next) {
  try {
    const validatedData = changePasswordSchema.parse(req.body);
    const { currentPassword, newPassword } = validatedData;

    const userRes = await db.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      userRes.rows[0].password_hash
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(newPassword, salt);

    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  registerAdmin,
  login,
  logout,
  refreshToken,
  getMe,
  changePassword,
};
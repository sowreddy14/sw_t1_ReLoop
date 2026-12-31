const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { toSafeUser } = require('../utils/helpers');

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  return token || null;
}

async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, 'Authentication required. Please log in.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.getJwtSecret());
    } catch (_err) {
      throw new AppError(401, 'Invalid or expired authentication token.');
    }

    const result = await db.query(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
      [payload.sub]
    );

    if (result.rows.length === 0) {
      throw new AppError(401, 'User account no longer exists.');
    }

    req.user = toSafeUser(result.rows[0]);
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuthenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const payload = jwt.verify(token, env.getJwtSecret());
    const result = await db.query(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
      [payload.sub]
    );
    req.user = result.rows.length > 0 ? toSafeUser(result.rows[0]) : null;
    next();
  } catch (_err) {
    req.user = null;
    next();
  }
}

function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireRole,
};

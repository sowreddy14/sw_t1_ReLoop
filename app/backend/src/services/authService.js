const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');
const { toSafeUser } = require('../utils/helpers');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

async function registerStudent({ name, email, password }) {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  // Public registration always creates STUDENT accounts
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, passwordHash, ROLES.STUDENT]
  );

  const user = toSafeUser(result.rows[0]);
  const token = signToken(user);
  return { user, token };
}

async function loginUser({ email, password }) {
  const result = await db.query(
    'SELECT id, name, email, password_hash, role, created_at, updated_at FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const userRow = result.rows[0];
  const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const user = toSafeUser(userRow);
  const token = signToken(user);
  return { user, token };
}

async function getUserById(userId) {
  const result = await db.query(
    'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'User not found.');
  }

  return toSafeUser(result.rows[0]);
}

async function updateUserProfile(userId, { name, email }) {
  const conflict = await db.query('SELECT id FROM users WHERE email = $1 AND id <> $2', [
    email,
    userId,
  ]);
  if (conflict.rows.length > 0) {
    throw new AppError(409, 'Another account is already using this email address.');
  }

  const result = await db.query(
    `UPDATE users
     SET name = $1, email = $2
     WHERE id = $3
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'User not found.');
  }

  return toSafeUser(result.rows[0]);
}

module.exports = {
  signToken,
  registerStudent,
  loginUser,
  getUserById,
  updateUserProfile,
};

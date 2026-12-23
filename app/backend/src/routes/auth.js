import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { authenticate, getJwtSecret } from '../middleware/auth.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
});

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function createAuthRouter(pool) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { name, email, password } = parsed.data;
      const normalizedEmail = email.toLowerCase();

      const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Email is already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'STUDENT')
         RETURNING id, name, email, role, created_at`,
        [name, normalizedEmail, passwordHash]
      );

      const user = result.rows[0];
      const token = signToken(user);
      return res.status(201).json({ user, token });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { email, password } = parsed.data;
      const result = await pool.query(
        'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      const user = result.rows[0];
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      };
      const token = signToken(safeUser);
      return res.status(200).json({ user: safeUser, token });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (_req, res) => {
    return res.status(200).json({ message: 'Logged out successfully' });
  });

  router.get('/me', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
        [req.user.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.status(200).json({ user: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/profile', authenticate, async (req, res, next) => {
    try {
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { name, email } = parsed.data;
      const normalizedEmail = email.toLowerCase();

      const conflict = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id <> $2',
        [normalizedEmail, req.user.id]
      );
      if (conflict.rows.length > 0) {
        return res.status(409).json({ error: 'Email is already in use' });
      }

      const result = await pool.query(
        `UPDATE users SET name = $1, email = $2
         WHERE id = $3
         RETURNING id, name, email, role, created_at`,
        [name, normalizedEmail, req.user.id]
      );
      const user = result.rows[0];
      const token = signToken(user);
      return res.status(200).json({ user, token });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}


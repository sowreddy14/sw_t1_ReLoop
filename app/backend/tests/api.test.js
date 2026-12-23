import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { getJwtSecret } from '../src/middleware/auth.js';

function createMockPool(queryHandler) {
  return { query: queryHandler };
}

test('GET /api/health returns 200 when database is connected', async () => {
  const pool = createMockPool(async () => ({ rows: [{ '?column?': 1 }] }));
  const app = createApp(pool);

  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
});

test('GET /api/health returns 503 when database is disconnected', async () => {
  const pool = createMockPool(async () => {
    throw new Error('Connection refused');
  });
  const app = createApp(pool);

  const res = await request(app).get('/api/health');
  assert.equal(res.status, 503);
  assert.equal(res.body.status, 'error');
});

test('POST /api/auth/register creates a student and returns JWT', async () => {
  const pool = createMockPool(async (sql) => {
    if (sql.includes('SELECT id FROM users')) return { rows: [] };
    if (sql.includes('INSERT INTO users')) {
      return {
        rows: [{ id: 1, name: 'Test Student', email: 'test@apollo.edu', role: 'STUDENT' }],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const res = await request(app).post('/api/auth/register').send({
    name: 'Test Student',
    email: 'test@apollo.edu',
    password: 'password123',
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'test@apollo.edu');
  assert.ok(res.body.token);
});

test('POST /api/auth/login rejects invalid password', async () => {
  const hash = await bcrypt.hash('correctpass', 10);
  const pool = createMockPool(async () => ({
    rows: [{ id: 1, name: 'Test', email: 'test@apollo.edu', password_hash: hash, role: 'STUDENT' }],
  }));
  const app = createApp(pool);

  const res = await request(app).post('/api/auth/login').send({
    email: 'test@apollo.edu',
    password: 'wrongpassword',
  });

  assert.equal(res.status, 401);
});

test('GET /api/auth/me rejects unauthenticated requests and accepts valid JWT', async () => {
  const pool = createMockPool(async () => ({
    rows: [{ id: 1, name: 'Test', email: 'test@apollo.edu', role: 'STUDENT' }],
  }));
  const app = createApp(pool);

  const unauth = await request(app).get('/api/auth/me');
  assert.equal(unauth.status, 401);

  const token = jwt.sign(
    { id: 1, email: 'test@apollo.edu', name: 'Test', role: 'STUDENT' },
    getJwtSecret()
  );
  const authed = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(authed.status, 200);
  assert.equal(authed.body.user.email, 'test@apollo.edu');
});

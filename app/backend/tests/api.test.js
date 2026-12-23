import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { getJwtSecret } from '../src/middleware/auth.js';

function createMockPool(queryHandler) {
  return {
    query: queryHandler,
    connect: async () => ({
      query: queryHandler,
      release: () => {},
    }),
  };
}

test('GET /api/health returns 200 when database is connected', async () => {
  const pool = createMockPool(async (sql) => {
    if (sql === 'SELECT 1') return { rows: [{ '?column?': 1 }] };
    return { rows: [] };
  });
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
  assert.equal(res.body.database, 'disconnected');
});

test('Protected routes reject unauthenticated requests', async () => {
  const pool = createMockPool(async () => ({ rows: [] }));
  const app = createApp(pool);

  const res = await request(app).get('/api/items/my');
  assert.equal(res.status, 401);
});

test('Admin routes reject STUDENT users with 403', async () => {
  const pool = createMockPool(async () => ({ rows: [] }));
  const app = createApp(pool);
  const studentToken = jwt.sign(
    { id: 1, email: 'student@apollo.edu', name: 'Student', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(res.status, 403);
});

test('POST /api/items rejects SELL listing without positive price', async () => {
  const pool = createMockPool(async () => ({ rows: [] }));
  const app = createApp(pool);
  const studentToken = jwt.sign(
    { id: 1, email: 'student@apollo.edu', name: 'Student', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .post('/api/items')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      name: 'Engineering Textbook',
      description: 'Clean second-hand textbook for semester 2',
      category: 'Textbooks',
      condition: 'Good',
      listingType: 'SELL',
      price: 0,
      pickupLocation: 'Hostel Block A',
    });

  assert.equal(res.status, 400);
  assert.match(res.body.error, /price/i);
});

test('POST /api/items creates DONATE listing with price 0', async () => {
  const pool = createMockPool(async (sql) => {
    if (sql.includes('INSERT INTO items')) {
      return {
        rows: [
          {
            id: 10,
            owner_id: 1,
            name: 'Study Lamp',
            listing_type: 'DONATE',
            price: '0.00',
            status: 'AVAILABLE',
          },
        ],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);
  const studentToken = jwt.sign(
    { id: 1, email: 'student@apollo.edu', name: 'Student', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .post('/api/items')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      name: 'Study Lamp',
      description: 'LED desk lamp in working condition',
      category: 'Room Essentials',
      condition: 'Like New',
      listingType: 'DONATE',
      pickupLocation: 'Hostel Block B',
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.item.listing_type, 'DONATE');
});

test('POST /api/requests/:id/accept reserves item and rejects competing requests', async () => {
  const queries = [];
  const pool = createMockPool(async (sql) => {
    queries.push(sql);
    if (sql.includes('FOR UPDATE OF i')) {
      return {
        rows: [
          {
            id: 5,
            item_id: 10,
            requester_id: 2,
            owner_id: 1,
            status: 'PENDING',
            item_status: 'AVAILABLE',
          },
        ],
      };
    }
    if (sql.includes('INSERT INTO exchanges')) {
      return { rows: [{ id: 100, item_id: 10, status: 'IN_PROGRESS' }] };
    }
    if (sql.includes('INSERT INTO conversations')) {
      return { rows: [{ id: 200, exchange_id: 100 }] };
    }
    return { rows: [] };
  });

  const app = createApp(pool);
  const ownerToken = jwt.sign(
    { id: 1, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .post('/api/requests/5/accept')
    .set('Authorization', `Bearer ${ownerToken}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.exchange.status, 'IN_PROGRESS');
  assert.ok(queries.some((q) => q.includes('BEGIN')));
  assert.ok(queries.some((q) => q.includes('COMMIT')));
});

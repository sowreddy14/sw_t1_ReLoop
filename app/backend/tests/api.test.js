import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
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

test('GET /api/dashboard returns student dashboard sections for authenticated user', async () => {
  const pool = createMockPool(async (sql) => {
    if (sql.includes('FROM items WHERE owner_id')) {
      return { rows: [{ id: 10, name: 'Desk Lamp', status: 'AVAILABLE' }] };
    }
    if (sql.includes('WHERE i.owner_id = $1')) {
      return { rows: [{ id: 20, item_name: 'Desk Lamp', requester_name: 'Bob', status: 'PENDING' }] };
    }
    if (sql.includes('WHERE r.requester_id = $1')) {
      return { rows: [{ id: 21, item_name: 'Book', owner_name: 'Alice', status: 'PENDING' }] };
    }
    if (sql.includes('FROM exchanges e')) {
      return { rows: [{ id: 30, item_name: 'Chair', status: 'IN_PROGRESS' }] };
    }
    return { rows: [] };
  });
  const app = createApp(pool);
  const token = jwt.sign(
    { id: 1, email: 'student@apollo.edu', name: 'Student', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.myListings.length, 1);
  assert.equal(res.body.incomingRequests.length, 1);
  assert.equal(res.body.myRequests.length, 1);
  assert.equal(res.body.myExchanges.length, 1);
});

test('POST /api/requests/:id/accept reserves item in transaction and rejects competing requests', async () => {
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

test('Admin routes reject STUDENT with 403 and allow ADMIN access', async () => {
  const pool = createMockPool(async (sql) => {
    if (sql.includes('COUNT(*)')) return { rows: [{ count: 3 }] };
    if (sql.includes('FROM users')) {
      return { rows: [{ id: 1, name: 'Alice', email: 'alice@apollo.edu', role: 'STUDENT' }] };
    }
    if (sql.includes('DELETE FROM items')) return { rows: [{ id: 10 }] };
    if (sql.includes('FROM items')) {
      return { rows: [{ id: 10, name: 'Old Fan', owner_name: 'Alice', status: 'AVAILABLE' }] };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const studentToken = jwt.sign(
    { id: 2, email: 'student@apollo.edu', name: 'Student', role: 'STUDENT' },
    getJwtSecret()
  );
  const adminToken = jwt.sign(
    { id: 99, email: 'admin@apollo.edu', name: 'Admin', role: 'ADMIN' },
    getJwtSecret()
  );

  const forbidden = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(forbidden.status, 403);

  const usersRes = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(usersRes.status, 200);
  assert.equal(usersRes.body.users.length, 1);

  const statsRes = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(statsRes.status, 200);
  assert.equal(statsRes.body.stats.totalUsers, 3);

  const delRes = await request(app)
    .delete('/api/admin/items/10')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(delRes.status, 200);
});

test('POST /api/requests validates item availability, ownership, duplicates, and creates request', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('SELECT * FROM items WHERE id = $1')) {
      if (params[0] === 999) return { rows: [] };
      if (params[0] === 10) return { rows: [{ id: 10, owner_id: 1, status: 'AVAILABLE' }] };
      if (params[0] === 11) return { rows: [{ id: 11, owner_id: 1, status: 'RESERVED' }] };
      if (params[0] === 12) return { rows: [{ id: 12, owner_id: 1, status: 'AVAILABLE' }] };
      return { rows: [{ id: 13, owner_id: 1, status: 'AVAILABLE' }] };
    }
    if (sql.includes('SELECT id FROM requests WHERE item_id = $1')) {
      if (params[0] === 12) return { rows: [{ id: 77 }] };
      return { rows: [] };
    }
    if (sql.includes('INSERT INTO requests')) {
      return {
        rows: [
          {
            id: 50,
            item_id: params[0],
            requester_id: params[1],
            message: params[2],
            status: 'PENDING',
          },
        ],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const ownerToken = jwt.sign(
    { id: 1, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );
  const requesterToken = jwt.sign(
    { id: 2, email: 'buyer@apollo.edu', name: 'Buyer', role: 'STUDENT' },
    getJwtSecret()
  );

  const unauth = await request(app).post('/api/requests').send({ itemId: 10 });
  assert.equal(unauth.status, 401);

  const missingItem = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${requesterToken}`)
    .send({ itemId: 999 });
  assert.equal(missingItem.status, 404);

  const ownItem = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ itemId: 10 });
  assert.equal(ownItem.status, 400);

  const reservedItem = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${requesterToken}`)
    .send({ itemId: 11 });
  assert.equal(reservedItem.status, 409);

  const dupRequest = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${requesterToken}`)
    .send({ itemId: 12 });
  assert.equal(dupRequest.status, 409);

  const created = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${requesterToken}`)
    .send({ itemId: 13, message: 'Can I pick this up today?' });
  assert.equal(created.status, 201);
  assert.equal(created.body.request.id, 50);
  assert.equal(created.body.request.status, 'PENDING');
  assert.equal(created.body.request.message, 'Can I pick this up today?');
});

test('GET /api/requests/my and /api/requests/incoming return user requests', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('WHERE r.requester_id = $1')) {
      assert.equal(params[0], 2);
      return { rows: [{ id: 50, item_name: 'Desk Lamp', owner_name: 'Alice', status: 'PENDING' }] };
    }
    if (sql.includes('WHERE i.owner_id = $1')) {
      assert.equal(params[0], 2);
      return { rows: [{ id: 51, item_name: 'Kettle', requester_name: 'Bob', status: 'PENDING' }] };
    }
    return { rows: [] };
  });
  const app = createApp(pool);
  const token = jwt.sign(
    { id: 2, email: 'user@apollo.edu', name: 'User', role: 'STUDENT' },
    getJwtSecret()
  );

  const unauthMy = await request(app).get('/api/requests/my');
  assert.equal(unauthMy.status, 401);

  const myRes = await request(app)
    .get('/api/requests/my')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(myRes.status, 200);
  assert.equal(myRes.body.requests.length, 1);
  assert.equal(myRes.body.requests[0].item_name, 'Desk Lamp');

  const incomingRes = await request(app)
    .get('/api/requests/incoming')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(incomingRes.status, 200);
  assert.equal(incomingRes.body.requests.length, 1);
  assert.equal(incomingRes.body.requests[0].requester_name, 'Bob');
});

test('POST /api/requests/:id/reject enforces ownership, pending status, and rejects request', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('FROM requests r') && sql.includes('WHERE r.id = $1')) {
      if (params[0] === '404') return { rows: [] };
      if (params[0] === '6') {
        return { rows: [{ id: 6, item_id: 10, owner_id: 1, status: 'ACCEPTED' }] };
      }
      return { rows: [{ id: 5, item_id: 10, owner_id: 1, status: 'PENDING' }] };
    }
    if (sql.includes("UPDATE requests SET status = 'REJECTED'")) {
      return { rows: [{ id: 5, status: 'REJECTED' }] };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const ownerToken = jwt.sign(
    { id: 1, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );
  const otherToken = jwt.sign(
    { id: 2, email: 'other@apollo.edu', name: 'Other', role: 'STUDENT' },
    getJwtSecret()
  );

  const notFound = await request(app)
    .post('/api/requests/404/reject')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(notFound.status, 404);

  const forbidden = await request(app)
    .post('/api/requests/5/reject')
    .set('Authorization', `Bearer ${otherToken}`);
  assert.equal(forbidden.status, 403);

  const nonPending = await request(app)
    .post('/api/requests/6/reject')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(nonPending.status, 409);

  const rejected = await request(app)
    .post('/api/requests/5/reject')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(rejected.status, 200);
  assert.equal(rejected.body.request.status, 'REJECTED');
});

test('GET /api/items/my requires authentication and returns current user listings', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('FROM items WHERE owner_id = $1')) {
      assert.equal(params[0], 7);
      return {
        rows: [
          { id: 101, owner_id: 7, name: 'Study Lamp', status: 'AVAILABLE' },
          { id: 102, owner_id: 7, name: 'Kettle', status: 'RESERVED' },
        ],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const unauth = await request(app).get('/api/items/my');
  assert.equal(unauth.status, 401);

  const token = jwt.sign(
    { id: 7, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );

  const res = await request(app)
    .get('/api/items/my')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 2);
  assert.equal(res.body.items[0].name, 'Study Lamp');
});

test('PUT /api/items/:id enforces ownership, validates payload, and updates listing', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('SELECT * FROM items WHERE id = $1')) {
      if (params[0] === '999') return { rows: [] };
      return {
        rows: [
          {
            id: 10,
            owner_id: 1,
            name: 'Old Lamp',
            description: 'Old description',
            category: 'Electronics',
            condition: 'Good',
            listing_type: 'DONATE',
            price: 0,
            pickup_location: 'Block A',
            image_url: 'https://example.com/old.jpg',
          },
        ],
      };
    }
    if (sql.includes('UPDATE items')) {
      return {
        rows: [
          {
            id: 10,
            owner_id: 1,
            name: params[0],
            description: params[1],
            category: params[2],
            condition: params[3],
            listing_type: params[4],
            price: params[5],
            pickup_location: params[6],
            college: params[7],
            image_url: params[8],
          },
        ],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const ownerToken = jwt.sign(
    { id: 1, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );
  const otherToken = jwt.sign(
    { id: 2, email: 'other@apollo.edu', name: 'Other', role: 'STUDENT' },
    getJwtSecret()
  );

  const notFound = await request(app)
    .put('/api/items/999')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      name: 'Updated Lamp',
      description: 'Updated description',
      category: 'Electronics',
      condition: 'Good',
      listingType: 'DONATE',
      pickupLocation: 'Block A',
    });
  assert.equal(notFound.status, 404);

  const forbidden = await request(app)
    .put('/api/items/10')
    .set('Authorization', `Bearer ${otherToken}`)
    .send({
      name: 'Updated Lamp',
      description: 'Updated description',
      category: 'Electronics',
      condition: 'Good',
      listingType: 'DONATE',
      pickupLocation: 'Block A',
    });
  assert.equal(forbidden.status, 403);

  const invalid = await request(app)
    .put('/api/items/10')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      name: 'Updated Lamp',
      description: 'Updated description',
      category: 'Electronics',
      condition: 'Good',
      listingType: 'SELL',
      price: 0,
      pickupLocation: 'Block A',
    });
  assert.equal(invalid.status, 400);

  const updated = await request(app)
    .put('/api/items/10')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      name: 'Updated Lamp',
      description: 'Bright LED desk lamp',
      category: 'Electronics',
      condition: 'Like New',
      listingType: 'SELL',
      price: 150,
      pickupLocation: 'Block B',
    });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.item.name, 'Updated Lamp');
  assert.equal(updated.body.item.price, 150);
  assert.equal(updated.body.item.image_url, 'https://example.com/old.jpg');
});

test('DELETE /api/items/:id allows owner or admin and rejects others', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('SELECT * FROM items WHERE id = $1')) {
      if (params[0] === '999') return { rows: [] };
      return { rows: [{ id: 10, owner_id: 1, name: 'Desk Lamp' }] };
    }
    if (sql.includes('DELETE FROM items WHERE id = $1')) {
      return { rows: [] };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const ownerToken = jwt.sign(
    { id: 1, email: 'owner@apollo.edu', name: 'Owner', role: 'STUDENT' },
    getJwtSecret()
  );
  const otherToken = jwt.sign(
    { id: 2, email: 'other@apollo.edu', name: 'Other', role: 'STUDENT' },
    getJwtSecret()
  );
  const adminToken = jwt.sign(
    { id: 99, email: 'admin@apollo.edu', name: 'Admin', role: 'ADMIN' },
    getJwtSecret()
  );

  const notFound = await request(app)
    .delete('/api/items/999')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(notFound.status, 404);

  const forbidden = await request(app)
    .delete('/api/items/10')
    .set('Authorization', `Bearer ${otherToken}`);
  assert.equal(forbidden.status, 403);

  const ownerDel = await request(app)
    .delete('/api/items/10')
    .set('Authorization', `Bearer ${ownerToken}`);
  assert.equal(ownerDel.status, 200);
  assert.equal(ownerDel.body.message, 'Listing deleted');

  const adminDel = await request(app)
    .delete('/api/items/10')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminDel.status, 200);
});

test('GET /api/items supports default listing, keyword search, category, listingType, and college filters', async () => {
  const captured = [];
  const pool = createMockPool(async (sql, params) => {
    captured.push({ sql, params });
    return {
      rows: [
        {
          id: 1,
          name: 'Calculus Textbook',
          category: 'Books',
          listing_type: 'DONATE',
          college: 'Apollo University',
          status: 'AVAILABLE',
          owner_name: 'Alice',
          owner_email: 'alice@apollo.edu',
        },
      ],
    };
  });
  const app = createApp(pool);

  const allRes = await request(app).get('/api/items');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.body.items.length, 1);
  assert.deepEqual(captured[0].params, ['AVAILABLE']);

  const filteredRes = await request(app).get(
    '/api/items?q=calculus&category=Books&listingType=DONATE&college=Apollo'
  );
  assert.equal(filteredRes.status, 200);
  assert.equal(filteredRes.body.items.length, 1);

  const { sql, params } = captured[1];
  assert.ok(sql.includes('i.status = $1'));
  assert.ok(sql.includes('i.category = $2'));
  assert.ok(sql.includes('i.listing_type = $3'));
  assert.ok(sql.includes('COALESCE(i.college'));
  assert.ok(sql.includes('i.name ILIKE $5 OR i.description ILIKE $5'));
  assert.deepEqual(params, ['AVAILABLE', 'Books', 'DONATE', '%Apollo%', '%calculus%']);
});

test('GET /api/items/:id returns item details or 404 when missing', async () => {
  const pool = createMockPool(async (sql, params) => {
    if (sql.includes('WHERE i.id = $1')) {
      if (params[0] === '404') return { rows: [] };
      return {
        rows: [
          {
            id: 55,
            name: 'Study Table',
            owner_name: 'Bob',
            owner_email: 'bob@apollo.edu',
            status: 'AVAILABLE',
          },
        ],
      };
    }
    return { rows: [] };
  });
  const app = createApp(pool);

  const found = await request(app).get('/api/items/55');
  assert.equal(found.status, 200);
  assert.equal(found.body.item.id, 55);
  assert.equal(found.body.item.owner_name, 'Bob');

  const missing = await request(app).get('/api/items/404');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, 'Item not found');
});

/**
 * Live PostgreSQL Integration Test Suite.
 *
 * Skipped automatically unless DB_TEST_ENABLED=true is set, because local
 * PostgreSQL credentials must be configured manually in backend/.env first.
 *
 * Run after configuring PostgreSQL and running migrations:
 *   DB_TEST_ENABLED=true npm run test:integration
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const enabled = process.env.DB_TEST_ENABLED === 'true';

test(
  'PostgreSQL live health & transactional concurrency check',
  { skip: !enabled && 'Set DB_TEST_ENABLED=true after configuring PostgreSQL in backend/.env' },
  async () => {
    const app = require('../src/app');
    const { pool } = require('../src/config/db');

    const health = await request(app).get('/api/health/db').expect(200);
    assert.equal(health.body.database, 'connected');

    const suffix = Date.now();
    const ownerRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'PG Owner', email: `pg-owner-${suffix}@test.local`, password: 'password123' })
      .expect(201);
    const s1Res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'PG Student 1', email: `pg-s1-${suffix}@test.local`, password: 'password123' })
      .expect(201);
    const s2Res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'PG Student 2', email: `pg-s2-${suffix}@test.local`, password: 'password123' })
      .expect(201);

    const itemRes = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${ownerRes.body.data.token}`)
      .send({
        title: `Integration Test Lamp ${suffix}`,
        description: 'Testing PostgreSQL row-level locking on concurrent accepts.',
        category: 'Room Essentials',
        condition: 'Good',
        listing_type: 'DONATE',
        price: 0,
        pickup_location: 'Test Block',
      })
      .expect(201);
    const itemId = itemRes.body.data.item.id;

    const r1 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${s1Res.body.data.token}`)
      .send({ item_id: itemId, message: 'First' })
      .expect(201);
    const r2 = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${s2Res.body.data.token}`)
      .send({ item_id: itemId, message: 'Second' })
      .expect(201);

    const [a1, a2] = await Promise.all([
      request(app)
        .patch(`/api/requests/${r1.body.data.request.id}/accept`)
        .set('Authorization', `Bearer ${ownerRes.body.data.token}`),
      request(app)
        .patch(`/api/requests/${r2.body.data.request.id}/accept`)
        .set('Authorization', `Bearer ${ownerRes.body.data.token}`),
    ]);

    const statuses = [a1.status, a2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    // Cleanup test records
    await pool.query('DELETE FROM users WHERE id = ANY($1)', [
      [ownerRes.body.data.user.id, s1Res.body.data.user.id, s2Res.body.data.user.id],
    ]);
    await pool.end();
  }
);

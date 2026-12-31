process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');
const requestService = require('../src/services/requestService');

test('Concurrent acceptRequest calls allow strictly one winner and reject the second with 409', async () => {
  const ownerId = '10000000-0000-4000-8000-000000000001';
  const req1Id = '20000000-0000-4000-8000-000000000001';
  const req2Id = '20000000-0000-4000-8000-000000000002';
  const itemId = '30000000-0000-4000-8000-000000000001';

  const item = { id: itemId, owner_id: ownerId, status: 'AVAILABLE', title: 'Desk Fan' };
  const requests = new Map([
    [
      req1Id,
      { id: req1Id, item_id: itemId, requester_id: '40000000-0000-4000-8000-000000000001', status: 'PENDING' },
    ],
    [
      req2Id,
      { id: req2Id, item_id: itemId, requester_id: '40000000-0000-4000-8000-000000000002', status: 'PENDING' },
    ],
  ]);

  let itemLocked = false;
  const waiters = [];

  async function acquireItemLock() {
    if (!itemLocked) {
      itemLocked = true;
      return;
    }
    await new Promise((resolve) => waiters.push(resolve));
    itemLocked = true;
  }

  function releaseItemLock() {
    itemLocked = false;
    const next = waiters.shift();
    if (next) next();
  }

  db.getClient = async () => {
    let holdsLock = false;
    return {
      query: async (rawSql, params = []) => {
        const sql = rawSql.replace(/\s+/g, ' ').trim();
        if (sql === 'BEGIN') return { rows: [] };
        if (sql === 'COMMIT' || sql === 'ROLLBACK') {
          if (holdsLock) {
            holdsLock = false;
            releaseItemLock();
          }
          return { rows: [] };
        }
        if (sql.includes('FROM item_requests WHERE id = $1')) {
          return { rows: [{ ...requests.get(params[0]) }] };
        }
        if (sql.includes('FROM items WHERE id = $1 FOR UPDATE')) {
          await acquireItemLock();
          holdsLock = true;
          // Simulate brief processing delay to expose race conditions if locking were missing
          await new Promise((r) => setTimeout(r, 25));
          return { rows: [{ ...item }] };
        }
        if (sql.startsWith('UPDATE item_requests SET status = $1 WHERE id = $2')) {
          const target = requests.get(params[1]);
          target.status = params[0];
          return { rows: [{ ...target }] };
        }
        if (sql.startsWith('UPDATE item_requests SET status = $1 WHERE item_id = $2 AND id <> $3')) {
          for (const r of requests.values()) {
            if (r.item_id === params[1] && r.id !== params[2] && r.status === params[3]) {
              r.status = params[0];
            }
          }
          return { rows: [] };
        }
        if (sql.startsWith('UPDATE items SET status = $1 WHERE id = $2')) {
          item.status = params[0];
          return { rows: [{ ...item }] };
        }
        if (sql.includes('FROM conversations WHERE LEAST(owner_id, requester_id)')) {
          return { rows: [] };
        }
        if (sql.startsWith('INSERT INTO conversations')) {
          return {
            rows: [{ id: '50000000-0000-4000-8000-000000000001', request_id: params[1] }],
          };
        }
        if (sql.startsWith('INSERT INTO exchanges')) {
          return {
            rows: [{ id: '60000000-0000-4000-8000-000000000001', status: params[4] }],
          };
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      },
      release: () => {
        if (holdsLock) {
          holdsLock = false;
          releaseItemLock();
        }
      },
    };
  };

  const results = await Promise.allSettled([
    requestService.acceptRequest(req1Id, ownerId),
    requestService.acceptRequest(req2Id, ownerId),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.statusCode, 409);
  assert.equal(item.status, 'RESERVED');

  const acceptedCount = [...requests.values()].filter((r) => r.status === 'ACCEPTED').length;
  const rejectedCount = [...requests.values()].filter((r) => r.status === 'REJECTED').length;
  assert.equal(acceptedCount, 1);
  assert.equal(rejectedCount, 1);
});

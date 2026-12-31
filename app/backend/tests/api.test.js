process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const request = require('supertest');

const db = require('../src/config/db');
const app = require('../src/app');

// Lightweight in-memory mock DB matching the exact SQL queries used by ReLoop services
function createMockStore() {
  const users = new Map();
  const items = new Map();
  const itemRequests = new Map();
  const conversations = new Map();
  const messages = [];
  const exchanges = new Map();

  let lockQueue = Promise.resolve();

  function clone(obj) {
    return obj ? { ...obj } : obj;
  }

  function runQuery(rawSql, params = []) {
    const sql = rawSql.replace(/\s+/g, ' ').trim();

    if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
      return { rows: [] };
    }

    if (sql.includes('SELECT NOW() AS current_time')) {
      return { rows: [{ current_time: new Date().toISOString() }] };
    }

    // --- USERS ---
    if (sql.startsWith('SELECT id FROM users WHERE email = $1 AND id <> $2')) {
      const hit = [...users.values()].find((u) => u.email === params[0] && u.id !== params[1]);
      return { rows: hit ? [{ id: hit.id }] : [] };
    }

    if (sql.startsWith('SELECT id FROM users WHERE email = $1')) {
      const hit = [...users.values()].find((u) => u.email === params[0]);
      return { rows: hit ? [{ id: hit.id }] : [] };
    }

    if (sql.startsWith('INSERT INTO users')) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const user = {
        id,
        name: params[0],
        email: params[1],
        password_hash: params[2],
        role: params[3],
        created_at: now,
        updated_at: now,
      };
      users.set(id, user);
      const { password_hash: _ph, ...safe } = user;
      return { rows: [safe] };
    }

    if (sql.includes('FROM users WHERE email = $1')) {
      const hit = [...users.values()].find((u) => u.email === params[0]);
      return { rows: hit ? [clone(hit)] : [] };
    }

    if (sql.startsWith('SELECT name FROM users WHERE id = $1')) {
      const hit = users.get(params[0]);
      return { rows: hit ? [{ name: hit.name }] : [] };
    }

    if (sql.includes('FROM users WHERE id = $1')) {
      const hit = users.get(params[0]);
      if (!hit) return { rows: [] };
      const { password_hash: _ph, ...safe } = hit;
      return { rows: [safe] };
    }

    if (sql.startsWith('UPDATE users SET name = $1, email = $2 WHERE id = $3')) {
      const u = users.get(params[2]);
      if (!u) return { rows: [] };
      u.name = params[0];
      u.email = params[1];
      u.updated_at = new Date().toISOString();
      const { password_hash: _ph, ...safe } = u;
      return { rows: [safe] };
    }

    if (sql.includes('FROM users u LEFT JOIN items i')) {
      const rows = [...users.values()].map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        created_at: u.created_at,
        updated_at: u.updated_at,
        listings_count: [...items.values()].filter((i) => i.owner_id === u.id).length,
        requests_count: [...itemRequests.values()].filter((r) => r.requester_id === u.id).length,
      }));
      return { rows };
    }

    // --- ITEMS ---
    if (sql.startsWith('INSERT INTO items')) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const item = {
        id,
        owner_id: params[0],
        title: params[1],
        description: params[2],
        category: params[3],
        condition: params[4],
        listing_type: params[5],
        price: Number(params[6]),
        pickup_location: params[7],
        college_name: params[8],
        image_url: params[9],
        status: params[10],
        created_at: now,
        updated_at: now,
      };
      items.set(id, item);
      return { rows: [clone(item)] };
    }

    if (sql.includes('DISTINCT TRIM(college_name)') && sql.includes('FROM items')) {
      const names = [
        ...new Set(
          [...items.values()]
            .map((i) => (i.college_name || '').trim())
            .filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b));
      return { rows: names.map((college_name) => ({ college_name })) };
    }

    if (sql.includes('AS total_listed') && sql.includes('FROM items')) {
      const all = [...items.values()];
      return {
        rows: [
          {
            total_listed: all.length,
            total_donated: all.filter((i) => i.listing_type === 'DONATE').length,
            total_reused: all.filter((i) => i.status === 'COMPLETED').length,
          },
        ],
      };
    }

    if (sql.startsWith('SELECT id, image_url FROM items WHERE id = $1')) {
      const item = items.get(params[0]);
      return { rows: item ? [{ id: item.id, image_url: item.image_url }] : [] };
    }

    if (sql.startsWith('SELECT id, owner_id, status FROM items WHERE id = $1')) {
      const item = items.get(params[0]);
      return { rows: item ? [{ id: item.id, owner_id: item.owner_id, status: item.status }] : [] };
    }

    if (sql.startsWith('SELECT id, owner_id, status, title FROM items WHERE id = $1')) {
      const item = items.get(params[0]);
      return { rows: item ? [clone(item)] : [] };
    }

    if (sql.startsWith('SELECT * FROM items WHERE id = $1')) {
      const item = items.get(params[0]);
      return { rows: item ? [clone(item)] : [] };
    }

    if (sql.includes('FROM items i JOIN users u ON u.id = i.owner_id WHERE i.id = $1')) {
      const item = items.get(params[0]);
      if (!item) return { rows: [] };
      const owner = users.get(item.owner_id);
      return { rows: [{ ...item, owner_name: owner?.name, owner_email: owner?.email }] };
    }

    if (sql.includes('FROM items i LEFT JOIN item_requests r ON r.item_id = i.id WHERE i.owner_id = $1')) {
      const rows = [...items.values()]
        .filter((i) => i.owner_id === params[0])
        .map((i) => ({
          ...i,
          pending_requests_count: [...itemRequests.values()].filter(
            (r) => r.item_id === i.id && r.status === 'PENDING'
          ).length,
        }));
      return { rows };
    }

    if (sql.includes('FROM items i JOIN users u ON u.id = i.owner_id')) {
      // List items or admin items
      let rows = [...items.values()].map((i) => {
        const owner = users.get(i.owner_id);
        return {
          ...i,
          owner_name: owner?.name,
          owner_email: owner?.email,
          requests_count: [...itemRequests.values()].filter((r) => r.item_id === i.id).length,
        };
      });

      if (sql.includes('i.status = $1')) {
        rows = rows.filter((i) => i.status === params[0]);
      }
      if (sql.includes('i.title ILIKE')) {
        const idxMatch = sql.match(/i\.title ILIKE \$(\d+)/);
        const searchVal = idxMatch ? params[Number(idxMatch[1]) - 1] : null;
        if (typeof searchVal === 'string') {
          const needle = searchVal.slice(1, -1).toLowerCase();
          rows = rows.filter(
            (i) =>
              i.title.toLowerCase().includes(needle) ||
              i.description.toLowerCase().includes(needle) ||
              (i.college_name || '').toLowerCase().includes(needle)
          );
        }
      }
      const collegeFilterMatch = sql.match(/(?:WHERE|AND)\s+i\.college_name ILIKE \$(\d+)/);
      if (collegeFilterMatch) {
        const collegeVal = params[Number(collegeFilterMatch[1]) - 1];
        if (typeof collegeVal === 'string') {
          const needle = collegeVal.slice(1, -1).toLowerCase();
          rows = rows.filter((i) => (i.college_name || '').toLowerCase().includes(needle));
        }
      }
      if (sql.includes('i.category =')) {
        const cat = params.find((p) =>
          [
            'Textbooks',
            'Stationery',
            'Clothes',
            'Room Essentials',
            'Electronics',
            'Sports & Fitness',
            'Kitchen & Dining',
            'Other',
          ].includes(p)
        );
        if (cat) rows = rows.filter((i) => i.category === cat);
      }
      if (sql.includes('i.listing_type =')) {
        const lt = params.find((p) => p === 'DONATE' || p === 'SELL');
        if (lt) rows = rows.filter((i) => i.listing_type === lt);
      }
      return { rows };
    }

    if (sql.startsWith('UPDATE items SET title = $1')) {
      const item = items.get(params[9]);
      if (!item) return { rows: [] };
      Object.assign(item, {
        title: params[0],
        description: params[1],
        category: params[2],
        condition: params[3],
        listing_type: params[4],
        price: Number(params[5]),
        pickup_location: params[6],
        college_name: params[7],
        image_url: params[8],
        updated_at: new Date().toISOString(),
      });
      return { rows: [clone(item)] };
    }

    if (sql.startsWith('UPDATE items SET status = $1 WHERE id = $2')) {
      const item = items.get(params[1]);
      if (item) {
        item.status = params[0];
        item.updated_at = new Date().toISOString();
      }
      return { rows: item ? [clone(item)] : [] };
    }

    if (sql.startsWith('DELETE FROM items WHERE id = $1')) {
      items.delete(params[0]);
      return { rows: [] };
    }

    // --- REQUESTS ---
    if (sql.startsWith('SELECT id FROM item_requests WHERE item_id = $1 AND requester_id = $2 AND status = $3')) {
      const hit = [...itemRequests.values()].find(
        (r) => r.item_id === params[0] && r.requester_id === params[1] && r.status === params[2]
      );
      return { rows: hit ? [{ id: hit.id }] : [] };
    }

    if (sql.startsWith('INSERT INTO item_requests')) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const reqRow = {
        id,
        item_id: params[0],
        requester_id: params[1],
        message: params[2],
        status: params[3],
        created_at: now,
        updated_at: now,
      };
      itemRequests.set(id, reqRow);
      return { rows: [clone(reqRow)] };
    }

    if (sql.includes('FROM item_requests r LEFT JOIN conversations c') && sql.includes('WHERE r.item_id = $1 AND r.requester_id = $2')) {
      const hit = [...itemRequests.values()].find(
        (r) => r.item_id === params[0] && r.requester_id === params[1]
      );
      if (!hit) return { rows: [] };
      const convo = [...conversations.values()].find((c) => c.request_id === hit.id);
      const ex = [...exchanges.values()].find((e) => e.request_id === hit.id);
      return {
        rows: [
          {
            id: hit.id,
            status: hit.status,
            message: hit.message,
            created_at: hit.created_at,
            conversation_id: convo?.id || null,
            exchange_id: ex?.id || null,
            exchange_status: ex?.status || null,
          },
        ],
      };
    }

    if (sql.startsWith('SELECT id, item_id, requester_id, status FROM item_requests WHERE id = $1')) {
      const reqRow = itemRequests.get(params[0]);
      return { rows: reqRow ? [clone(reqRow)] : [] };
    }

    if (sql.includes('FROM item_requests r JOIN items i ON i.id = r.item_id WHERE r.id = $1')) {
      const reqRow = itemRequests.get(params[0]);
      if (!reqRow) return { rows: [] };
      const item = items.get(reqRow.item_id);
      return { rows: [{ id: reqRow.id, status: reqRow.status, owner_id: item?.owner_id }] };
    }

    if (sql.startsWith('UPDATE item_requests SET status = $1 WHERE id = $2')) {
      const reqRow = itemRequests.get(params[1]);
      if (reqRow) reqRow.status = params[0];
      return { rows: reqRow ? [clone(reqRow)] : [] };
    }

    if (sql.startsWith('UPDATE item_requests SET status = $1 WHERE item_id = $2 AND id <> $3 AND status = $4')) {
      for (const r of itemRequests.values()) {
        if (r.item_id === params[1] && r.id !== params[2] && r.status === params[3]) {
          r.status = params[0];
        }
      }
      return { rows: [] };
    }

    if (sql.includes('WHERE i.owner_id = $1')) {
      const rows = [...itemRequests.values()]
        .filter((r) => items.get(r.item_id)?.owner_id === params[0])
        .map((r) => {
          const item = items.get(r.item_id);
          const u = users.get(r.requester_id);
          const c = [...conversations.values()].find((cv) => cv.request_id === r.id);
          const e = [...exchanges.values()].find((ex) => ex.request_id === r.id);
          return {
            ...r,
            item_title: item?.title,
            item_status: item?.status,
            requester_name: u?.name,
            requester_email: u?.email,
            conversation_id: c?.id || null,
            exchange_id: e?.id || null,
            exchange_status: e?.status || null,
          };
        });
      return { rows };
    }

    if (sql.includes('WHERE r.requester_id = $1')) {
      const rows = [...itemRequests.values()]
        .filter((r) => r.requester_id === params[0])
        .map((r) => {
          const item = items.get(r.item_id);
          const owner = users.get(item?.owner_id);
          const c = [...conversations.values()].find((cv) => cv.request_id === r.id);
          return {
            ...r,
            item_title: item?.title,
            item_status: item?.status,
            owner_name: owner?.name,
            conversation_id: c?.id || null,
          };
        });
      return { rows };
    }

    // --- CONVERSATIONS & MESSAGES ---
    const isSamePair = (a1, a2, b1, b2) =>
      (a1 === b1 && a2 === b2) || (a1 === b2 && a2 === b1);

    if (sql.includes('FROM conversations WHERE LEAST(owner_id, requester_id)')) {
      const existing = [...conversations.values()].find((c) =>
        isSamePair(c.owner_id, c.requester_id, params[0], params[1])
      );
      return { rows: existing ? [{ id: existing.id }] : [] };
    }

    if (sql.startsWith('UPDATE conversations SET item_id = $1')) {
      const convo = conversations.get(params[4]);
      if (convo) {
        Object.assign(convo, {
          item_id: params[0],
          request_id: params[1],
          owner_id: params[2],
          requester_id: params[3],
          updated_at: new Date().toISOString(),
        });
      }
      return { rows: convo ? [clone(convo)] : [] };
    }

    if (sql.startsWith('INSERT INTO conversations')) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const convo = {
        id,
        item_id: params[0],
        request_id: params[1],
        owner_id: params[2],
        requester_id: params[3],
        created_at: now,
        updated_at: now,
      };
      conversations.set(id, convo);
      return { rows: [clone(convo)] };
    }

    if (sql.includes('FROM conversations c') && sql.includes('WHERE c.id = $1')) {
      const convo = conversations.get(params[0]);
      if (!convo) return { rows: [] };
      const item = items.get(convo.item_id);
      return {
        rows: [
          {
            ...convo,
            item_title: item?.title,
            owner_name: users.get(convo.owner_id)?.name,
            requester_name: users.get(convo.requester_id)?.name,
          },
        ],
      };
    }

    if (sql.includes('FROM conversations c') && sql.includes('WHERE c.owner_id = $1 OR c.requester_id = $1')) {
      const rows = [...conversations.values()]
        .filter((c) => c.owner_id === params[0] || c.requester_id === params[0])
        .map((c) => {
          const convoMsgs = messages.filter((m) => m.conversation_id === c.id);
          const lastMsg = convoMsgs[convoMsgs.length - 1];
          const unreadCount = convoMsgs.filter(
            (m) => m.sender_id !== params[0] && !m.read_at
          ).length;
          const sharedItemsCount = [...exchanges.values()].filter((ex) =>
            isSamePair(ex.owner_id, ex.requester_id, c.owner_id, c.requester_id)
          ).length;
          return {
            ...c,
            item_title: items.get(c.item_id)?.title,
            owner_name: users.get(c.owner_id)?.name,
            requester_name: users.get(c.requester_id)?.name,
            last_message_body: lastMsg?.body || null,
            last_message_at: lastMsg?.created_at || null,
            last_message_sender_id: lastMsg?.sender_id || null,
            unread_count: unreadCount,
            shared_items_count: sharedItemsCount,
          };
        });
      return { rows };
    }

    if (sql.startsWith('UPDATE messages SET read_at = NOW()')) {
      const now = new Date().toISOString();
      for (const m of messages) {
        if (m.conversation_id === params[0] && m.sender_id !== params[1] && !m.read_at) {
          m.read_at = now;
        }
      }
      return { rows: [] };
    }

    if (sql.startsWith('UPDATE conversations SET updated_at = NOW()')) {
      const c = conversations.get(params[0]);
      if (c) c.updated_at = new Date().toISOString();
      return { rows: [] };
    }

    if (sql.includes('FROM messages m')) {
      const rows = messages
        .filter((m) => m.conversation_id === params[0])
        .map((m) => ({ ...m, sender_name: users.get(m.sender_id)?.name || '' }));
      return { rows };
    }

    if (sql.startsWith('SELECT id, sender_id FROM messages WHERE id = $1 AND conversation_id = $2')) {
      const hit = messages.find((m) => m.id === params[0] && m.conversation_id === params[1]);
      return { rows: hit ? [{ id: hit.id, sender_id: hit.sender_id }] : [] };
    }

    if (sql.startsWith('DELETE FROM messages WHERE id = $1 AND conversation_id = $2')) {
      const idx = messages.findIndex((m) => m.id === params[0] && m.conversation_id === params[1]);
      if (idx !== -1) messages.splice(idx, 1);
      return { rows: [] };
    }

    if (sql.startsWith('INSERT INTO messages')) {
      const msg = {
        id: crypto.randomUUID(),
        conversation_id: params[0],
        sender_id: params[1],
        body: params[2],
        read_at: null,
        created_at: new Date().toISOString(),
      };
      messages.push(msg);
      return { rows: [clone(msg)] };
    }

    // --- EXCHANGES ---
    if (sql.startsWith('INSERT INTO exchanges')) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const ex = {
        id,
        item_id: params[0],
        request_id: params[1],
        owner_id: params[2],
        requester_id: params[3],
        status: params[4],
        handed_over_at: null,
        completed_at: null,
        created_at: now,
        updated_at: now,
      };
      exchanges.set(id, ex);
      return { rows: [clone(ex)] };
    }

    if (sql.startsWith('SELECT id, item_id, owner_id, requester_id, status FROM exchanges WHERE id = $1')) {
      const ex = exchanges.get(params[0]);
      return { rows: ex ? [clone(ex)] : [] };
    }

    if (sql.startsWith('UPDATE exchanges SET status = $1, handed_over_at = NOW()')) {
      const ex = exchanges.get(params[1]);
      if (ex) {
        ex.status = params[0];
        ex.handed_over_at = new Date().toISOString();
      }
      return { rows: ex ? [clone(ex)] : [] };
    }

    if (sql.startsWith('UPDATE exchanges SET status = $1, completed_at = NOW()')) {
      const ex = exchanges.get(params[1]);
      if (ex) {
        ex.status = params[0];
        ex.completed_at = new Date().toISOString();
      }
      return { rows: ex ? [clone(ex)] : [] };
    }

    throw new Error(`Unmocked SQL in test store: ${sql}`);
  }

  return {
    users,
    items,
    itemRequests,
    conversations,
    messages,
    exchanges,
    query: async (sql, params) => runQuery(sql, params),
    checkConnection: async () => ({ current_time: new Date().toISOString() }),
    getClient: async () => {
      let releaseLock;
      const myTurn = lockQueue;
      lockQueue = new Promise((resolve) => {
        releaseLock = resolve;
      });
      await myTurn;
      let released = false;
      return {
        query: async (sql, params) => runQuery(sql, params),
        release: () => {
          if (!released) {
            released = true;
            releaseLock();
          }
        },
      };
    },
  };
}

test('Full ReLoop API flow (auth, profile, items, requests, chat, exchange, admin)', async () => {
  const store = createMockStore();
  db.query = store.query;
  db.getClient = store.getClient;
  db.checkConnection = store.checkConnection;

  // 1. Health endpoints
  const healthRes = await request(app).get('/api/health').expect(200);
  assert.equal(healthRes.body.status, 'ok');

  const dbHealthRes = await request(app).get('/api/health/db').expect(200);
  assert.equal(dbHealthRes.body.database, 'connected');

  // Public community impact stats endpoint (works unauthenticated)
  const initialStatsRes = await request(app).get('/api/items/stats').expect(200);
  assert.deepEqual(initialStatsRes.body.data.stats, {
    total_listed: 0,
    total_donated: 0,
    total_reused: 0,
  });

  // 2. Register Owner, Student A, Student B, Student C (outsider)
  const ownerReg = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Owner One', email: 'owner@campus.edu', password: 'password123', role: 'ADMIN' })
    .expect(201);
  // Public registration must always assign STUDENT role and never expose password_hash
  assert.equal(ownerReg.body.data.user.role, 'STUDENT');
  assert.equal(ownerReg.body.data.user.password_hash, undefined);
  const ownerToken = ownerReg.body.data.token;

  // Duplicate email rejected
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Dup Owner', email: 'owner@campus.edu', password: 'password123' })
    .expect(409);

  const reqAReg = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Student A', email: 'a@campus.edu', password: 'password123' })
    .expect(201);
  const tokenA = reqAReg.body.data.token;

  const reqBReg = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Student B', email: 'b@campus.edu', password: 'password123' })
    .expect(201);
  const tokenB = reqBReg.body.data.token;

  // Login failure with wrong password
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@campus.edu', password: 'wrong' })
    .expect(401);

  // Login success
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@campus.edu', password: 'password123' })
    .expect(200);
  assert.ok(loginRes.body.data.token);

  // 3. Profile read and update
  const updatedProfile = await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Owner Updated', email: 'owner@campus.edu' })
    .expect(200);
  assert.equal(updatedProfile.body.data.user.name, 'Owner Updated');

  // Cannot take another user's email
  await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Owner Updated', email: 'a@campus.edu' })
    .expect(409);

  // 4. Auth required & student forbidden from admin endpoints
  await request(app).get('/api/users/me').expect(401);
  await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(403);

  // 5. Create item & test search/filter
  const itemRes = await request(app)
    .post('/api/items')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      title: 'CLRS Algorithms Textbook',
      description: 'Third edition, clean pages with minimal highlights.',
      category: 'Textbooks',
      condition: 'Good',
      listing_type: 'SELL',
      price: '350',
      pickup_location: 'Hostel B Lobby',
      college_name: 'The Apollo University',
    })
    .expect(201);
  const itemId = itemRes.body.data.item.id;
  assert.equal(itemRes.body.data.item.status, 'AVAILABLE');
  assert.equal(itemRes.body.data.item.price, 350);
  assert.equal(itemRes.body.data.item.college_name, 'The Apollo University');

  const collegesRes = await request(app).get('/api/items/colleges').expect(200);
  assert.deepEqual(collegesRes.body.data.colleges, ['The Apollo University']);

  const searchRes = await request(app)
    .get('/api/items?search=CLRS&category=Textbooks&listing_type=SELL&college=Apollo')
    .expect(200);
  assert.equal(searchRes.body.data.items.length, 1);

  const searchByCollegeRes = await request(app)
    .get('/api/items?search=Apollo')
    .expect(200);
  assert.equal(searchByCollegeRes.body.data.items.length, 1);

  const wrongCollegeRes = await request(app)
    .get('/api/items?college=NonExistentCollege')
    .expect(200);
  assert.equal(wrongCollegeRes.body.data.items.length, 0);

  const emptySearchRes = await request(app)
    .get('/api/items?listing_type=DONATE')
    .expect(200);
  assert.equal(emptySearchRes.body.data.items.length, 0);

  // Ownership restriction: Student A cannot edit or delete Owner's item
  await request(app)
    .put(`/api/items/${itemId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({
      title: 'Hacked Title',
      description: 'Unauthorized modification attempt',
      category: 'Textbooks',
      condition: 'Good',
      listing_type: 'DONATE',
      price: 0,
      pickup_location: 'Nowhere',
    })
    .expect(403);

  await request(app)
    .delete(`/api/items/${itemId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(403);

  // 6. Item Requests
  // Owner cannot request own item
  await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ item_id: itemId, message: 'Self request' })
    .expect(400);

  const reqA = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ item_id: itemId, message: 'Can pick up today at 5pm.' })
    .expect(201);
  const reqAId = reqA.body.data.request.id;

  // Duplicate active request prevented
  await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ item_id: itemId, message: 'Duplicate request' })
    .expect(409);

  const reqB = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ item_id: itemId, message: 'Interested too!' })
    .expect(201);
  const reqBId = reqB.body.data.request.id;

  // Only owner can accept
  await request(app)
    .patch(`/api/requests/${reqAId}/accept`)
    .set('Authorization', `Bearer ${tokenB}`)
    .expect(403);

  // Accept request A -> reserves item, rejects request B, creates conversation & exchange
  const acceptRes = await request(app)
    .patch(`/api/requests/${reqAId}/accept`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  const conversationId = acceptRes.body.data.conversation.id;
  const exchangeId = acceptRes.body.data.exchange.id;

  assert.equal(store.items.get(itemId).status, 'RESERVED');
  assert.equal(store.itemRequests.get(reqBId).status, 'REJECTED');

  // Cannot accept second request for same item
  await request(app)
    .patch(`/api/requests/${reqBId}/accept`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(409);

  // Cannot delete reserved listing
  await request(app)
    .delete(`/api/items/${itemId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(409);

  // 7. Private Chat access restrictions & messaging
  await request(app)
    .get(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${tokenB}`)
    .expect(403);

  await request(app)
    .post(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ body: 'Sneaky message' })
    .expect(403);

  await request(app)
    .post(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ body: 'See you at Hostel B lobby at 5 PM!' })
    .expect(201);

  // Unread count should be 1 for the recipient (owner) and 0 for the sender (A)
  const ownerChatsBefore = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerChatsBefore.body.data.conversations[0].unread_count, 1);

  const senderChatsBefore = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(200);
  assert.equal(senderChatsBefore.body.data.conversations[0].unread_count, 0);

  const threadRes = await request(app)
    .get(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(threadRes.body.data.messages.length, 1);
  assert.equal(threadRes.body.data.messages[0].body, 'See you at Hostel B lobby at 5 PM!');

  // Opening the thread marks incoming messages read -> unread count drops to 0
  const ownerChatsAfter = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerChatsAfter.body.data.conversations[0].unread_count, 0);

  // Hard delete message: only sender can delete, and deleted message vanishes for receiver too
  const tempMsgRes = await request(app)
    .post(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ body: 'Typo message to delete' })
    .expect(201);
  const tempMsgId = tempMsgRes.body.data.message.id;

  // Receiver (owner) cannot delete sender's message
  await request(app)
    .delete(`/api/chats/${conversationId}/messages/${tempMsgId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(403);

  // Unread count should be 1 before sender deletes it
  const ownerBeforeDel = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerBeforeDel.body.data.conversations[0].unread_count, 1);

  // Sender deletes message -> hard deleted, unread count returns to 0, absent for receiver
  await request(app)
    .delete(`/api/chats/${conversationId}/messages/${tempMsgId}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(200);

  const ownerAfterDel = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerAfterDel.body.data.conversations[0].unread_count, 0);

  const ownerThreadAfterDel = await request(app)
    .get(`/api/chats/${conversationId}/messages`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerThreadAfterDel.body.data.messages.length, 1);
  assert.equal(
    ownerThreadAfterDel.body.data.messages.some((m) => m.id === tempMsgId),
    false
  );

  // 8. Exchange completion flow
  // Requester cannot confirm receipt before owner marks handed over
  await request(app)
    .patch(`/api/exchanges/${exchangeId}/confirm-received`)
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(409);

  // Requester cannot mark handed over
  await request(app)
    .patch(`/api/exchanges/${exchangeId}/mark-handed-over`)
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(403);

  await request(app)
    .patch(`/api/exchanges/${exchangeId}/mark-handed-over`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);

  // Owner cannot confirm receipt
  await request(app)
    .patch(`/api/exchanges/${exchangeId}/confirm-received`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(403);

  const doneRes = await request(app)
    .patch(`/api/exchanges/${exchangeId}/confirm-received`)
    .set('Authorization', `Bearer ${tokenA}`)
    .expect(200);
  assert.equal(doneRes.body.data.exchange.status, 'COMPLETED');
  assert.equal(store.items.get(itemId).status, 'COMPLETED');

  // 9. Admin permissions
  const adminId = crypto.randomUUID();
  store.users.set(adminId, {
    id: adminId,
    name: 'Site Admin',
    email: 'admin@campus.edu',
    password_hash: 'unused',
    role: 'ADMIN',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  const jwt = require('jsonwebtoken');
  const env = require('../src/config/env');
  const adminToken = jwt.sign({ sub: adminId, role: 'ADMIN' }, env.getJwtSecret());

  const adminUsers = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.ok(adminUsers.body.data.users.length >= 4);
  for (const u of adminUsers.body.data.users) {
    assert.equal(u.password_hash, undefined);
  }

  const adminItems = await request(app)
    .get('/api/admin/items')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(adminItems.body.data.items.length, 1);

  await request(app)
    .delete(`/api/admin/items/${itemId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(store.items.size, 0);

  // 10. Reusing single conversation when the same two users transact on another item
  const item2Res = await request(app)
    .post('/api/items')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({
      title: 'Scientific Calculator',
      description: 'Second item between the exact same two students.',
      category: 'Electronics',
      condition: 'Good',
      listing_type: 'DONATE',
      price: '0',
      college_name: 'The Apollo University',
    })
    .expect(201);
  const item2Id = item2Res.body.data.item.id;

  const req2Res = await request(app)
    .post('/api/requests')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ item_id: item2Id, message: 'Interested in calculator too!' })
    .expect(201);

  const accept2Res = await request(app)
    .patch(`/api/requests/${req2Res.body.data.request.id}/accept`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);

  assert.equal(accept2Res.body.data.conversation.id, conversationId);
  assert.equal(store.conversations.size, 1);

  const ownerChatsReused = await request(app)
    .get('/api/chats')
    .set('Authorization', `Bearer ${ownerToken}`)
    .expect(200);
  assert.equal(ownerChatsReused.body.data.conversations.length, 1);
  assert.equal(ownerChatsReused.body.data.conversations[0].id, conversationId);
  assert.equal(ownerChatsReused.body.data.conversations[0].item_title, 'Scientific Calculator');
  assert.equal(ownerChatsReused.body.data.conversations[0].shared_items_count, 2);
});

const db = require('../config/db');
const AppError = require('../utils/AppError');
const { ITEM_STATUS, REQUEST_STATUS, EXCHANGE_STATUS } = require('../utils/constants');
const { isValidUuid } = require('../utils/helpers');

async function createRequest(requesterId, { item_id: itemId, message }) {
  const itemRes = await db.query('SELECT id, owner_id, status FROM items WHERE id = $1', [itemId]);
  if (itemRes.rows.length === 0) {
    throw new AppError(404, 'Item not found.');
  }

  const item = itemRes.rows[0];
  if (item.owner_id === requesterId) {
    throw new AppError(400, 'You cannot request your own listing.');
  }

  if (item.status !== ITEM_STATUS.AVAILABLE) {
    throw new AppError(409, 'This item is no longer available for requests.');
  }

  const duplicateRes = await db.query(
    `SELECT id FROM item_requests
     WHERE item_id = $1 AND requester_id = $2 AND status = $3`,
    [itemId, requesterId, REQUEST_STATUS.PENDING]
  );

  if (duplicateRes.rows.length > 0) {
    throw new AppError(409, 'You already have a pending request for this item.');
  }

  const result = await db.query(
    `INSERT INTO item_requests (item_id, requester_id, message, status)
     VALUES ($1, $2, $3, $4)
     RETURNING id, item_id, requester_id, message, status, created_at, updated_at`,
    [itemId, requesterId, message || '', REQUEST_STATUS.PENDING]
  );

  return result.rows[0];
}

async function getMyRequests(requesterId) {
  const result = await db.query(
    `SELECT
       r.id,
       r.item_id,
       r.requester_id,
       r.message,
       r.status,
       r.created_at,
       r.updated_at,
       i.title AS item_title,
       i.category AS item_category,
       i.listing_type AS item_listing_type,
       i.price::float8 AS item_price,
       i.image_url AS item_image_url,
       i.pickup_location AS item_pickup_location,
       i.status AS item_status,
       u.name AS owner_name,
       u.email AS owner_email,
       c.id AS conversation_id,
       e.id AS exchange_id,
       e.status AS exchange_status
     FROM item_requests r
     JOIN items i ON i.id = r.item_id
     JOIN users u ON u.id = i.owner_id
     LEFT JOIN conversations c
       ON LEAST(c.owner_id, c.requester_id) = LEAST(i.owner_id, r.requester_id)
      AND GREATEST(c.owner_id, c.requester_id) = GREATEST(i.owner_id, r.requester_id)
     LEFT JOIN exchanges e ON e.request_id = r.id
     WHERE r.requester_id = $1
     ORDER BY r.created_at DESC`,
    [requesterId]
  );

  return result.rows;
}

async function getIncomingRequests(ownerId) {
  const result = await db.query(
    `SELECT
       r.id,
       r.item_id,
       r.requester_id,
       r.message,
       r.status,
       r.created_at,
       r.updated_at,
       i.title AS item_title,
       i.category AS item_category,
       i.listing_type AS item_listing_type,
       i.price::float8 AS item_price,
       i.image_url AS item_image_url,
       i.status AS item_status,
       u.name AS requester_name,
       u.email AS requester_email,
       c.id AS conversation_id,
       e.id AS exchange_id,
       e.status AS exchange_status
     FROM item_requests r
     JOIN items i ON i.id = r.item_id
     JOIN users u ON u.id = r.requester_id
     LEFT JOIN conversations c
       ON LEAST(c.owner_id, c.requester_id) = LEAST(i.owner_id, r.requester_id)
      AND GREATEST(c.owner_id, c.requester_id) = GREATEST(i.owner_id, r.requester_id)
     LEFT JOIN exchanges e ON e.request_id = r.id
     WHERE i.owner_id = $1
     ORDER BY
       CASE r.status WHEN 'PENDING' THEN 0 WHEN 'ACCEPTED' THEN 1 ELSE 2 END,
       r.created_at DESC`,
    [ownerId]
  );

  return result.rows;
}

/**
 * Atomically accept a request using a PostgreSQL transaction with row-level locking.
 * Locks the parent item row FOR UPDATE first so two concurrent accept calls
 * on the same item strictly serialize and only one can succeed.
 */
async function acceptRequest(requestId, ownerId) {
  if (!isValidUuid(requestId)) {
    throw new AppError(400, 'Invalid request ID.');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // 1. Lookup request to identify the parent item
    const lookupRes = await client.query(
      'SELECT id, item_id, requester_id, status FROM item_requests WHERE id = $1',
      [requestId]
    );
    if (lookupRes.rows.length === 0) {
      throw new AppError(404, 'Request not found.');
    }

    const requestPreview = lookupRes.rows[0];

    // 2. Lock the item row FIRST (consistent lock order prevents deadlocks & races)
    const itemRes = await client.query(
      'SELECT id, owner_id, status, title FROM items WHERE id = $1 FOR UPDATE',
      [requestPreview.item_id]
    );
    if (itemRes.rows.length === 0) {
      throw new AppError(404, 'Associated item not found.');
    }

    const item = itemRes.rows[0];
    if (item.owner_id !== ownerId) {
      throw new AppError(403, 'Only the item owner can accept requests.');
    }

    if (item.status !== ITEM_STATUS.AVAILABLE) {
      throw new AppError(409, 'This item is already reserved or completed.');
    }

    // 3. Re-read and lock the target request row
    const reqRes = await client.query(
      'SELECT id, item_id, requester_id, status FROM item_requests WHERE id = $1 FOR UPDATE',
      [requestId]
    );
    const targetRequest = reqRes.rows[0];
    if (targetRequest.status !== REQUEST_STATUS.PENDING) {
      throw new AppError(409, `Only pending requests can be accepted (current status: ${targetRequest.status}).`);
    }

    // 4. Mark selected request ACCEPTED
    const acceptedRes = await client.query(
      `UPDATE item_requests
       SET status = $1
       WHERE id = $2
       RETURNING id, item_id, requester_id, message, status, created_at, updated_at`,
      [REQUEST_STATUS.ACCEPTED, requestId]
    );

    // 5. Reject all other PENDING requests for the same item
    await client.query(
      `UPDATE item_requests
       SET status = $1
       WHERE item_id = $2 AND id <> $3 AND status = $4`,
      [REQUEST_STATUS.REJECTED, item.id, requestId, REQUEST_STATUS.PENDING]
    );

    // 6. Reserve the item
    await client.query('UPDATE items SET status = $1 WHERE id = $2', [
      ITEM_STATUS.RESERVED,
      item.id,
    ]);

    // 7. Reuse existing private conversation between these two users if one exists;
    // otherwise create a new conversation.
    const existingConvoRes = await client.query(
      `SELECT id
       FROM conversations
       WHERE LEAST(owner_id, requester_id) = LEAST($1::uuid, $2::uuid)
         AND GREATEST(owner_id, requester_id) = GREATEST($1::uuid, $2::uuid)
       FOR UPDATE`,
      [ownerId, targetRequest.requester_id]
    );

    let convoRes;
    if (existingConvoRes.rows.length > 0) {
      convoRes = await client.query(
        `UPDATE conversations
         SET item_id = $1,
             request_id = $2,
             owner_id = $3,
             requester_id = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING id, item_id, request_id, owner_id, requester_id, created_at, updated_at`,
        [item.id, requestId, ownerId, targetRequest.requester_id, existingConvoRes.rows[0].id]
      );
    } else {
      convoRes = await client.query(
        `INSERT INTO conversations (item_id, request_id, owner_id, requester_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, item_id, request_id, owner_id, requester_id, created_at, updated_at`,
        [item.id, requestId, ownerId, targetRequest.requester_id]
      );
    }

    // 8. Create exchange record in ACCEPTED state
    const exchangeRes = await client.query(
      `INSERT INTO exchanges (item_id, request_id, owner_id, requester_id, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, item_id, request_id, owner_id, requester_id, status, handed_over_at, completed_at, created_at, updated_at`,
      [item.id, requestId, ownerId, targetRequest.requester_id, EXCHANGE_STATUS.ACCEPTED]
    );

    await client.query('COMMIT');

    return {
      request: acceptedRes.rows[0],
      conversation: convoRes.rows[0],
      exchange: exchangeRes.rows[0],
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function rejectRequest(requestId, ownerId) {
  if (!isValidUuid(requestId)) {
    throw new AppError(400, 'Invalid request ID.');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      `SELECT r.id, r.status, i.owner_id
       FROM item_requests r
       JOIN items i ON i.id = r.item_id
       WHERE r.id = $1
       FOR UPDATE OF r`,
      [requestId]
    );

    if (res.rows.length === 0) {
      throw new AppError(404, 'Request not found.');
    }

    const row = res.rows[0];
    if (row.owner_id !== ownerId) {
      throw new AppError(403, 'Only the item owner can reject requests.');
    }

    if (row.status !== REQUEST_STATUS.PENDING) {
      throw new AppError(409, `Only pending requests can be rejected (current status: ${row.status}).`);
    }

    const updated = await client.query(
      `UPDATE item_requests
       SET status = $1
       WHERE id = $2
       RETURNING id, item_id, requester_id, message, status, created_at, updated_at`,
      [REQUEST_STATUS.REJECTED, requestId]
    );

    await client.query('COMMIT');
    return updated.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  createRequest,
  getMyRequests,
  getIncomingRequests,
  acceptRequest,
  rejectRequest,
};

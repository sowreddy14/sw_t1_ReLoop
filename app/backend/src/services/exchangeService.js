const db = require('../config/db');
const AppError = require('../utils/AppError');
const { EXCHANGE_STATUS, ITEM_STATUS } = require('../utils/constants');
const { isValidUuid } = require('../utils/helpers');

async function getMyExchanges(userId) {
  const result = await db.query(
    `SELECT
       e.id,
       e.item_id,
       e.request_id,
       e.owner_id,
       e.requester_id,
       e.status,
       e.handed_over_at,
       e.completed_at,
       e.created_at,
       e.updated_at,
       i.title AS item_title,
       i.category AS item_category,
       i.listing_type AS item_listing_type,
       i.price::float8 AS item_price,
       i.image_url AS item_image_url,
       i.pickup_location AS item_pickup_location,
       i.status AS item_status,
       owner_u.name AS owner_name,
       owner_u.email AS owner_email,
       req_u.name AS requester_name,
       req_u.email AS requester_email,
       c.id AS conversation_id
     FROM exchanges e
     JOIN items i ON i.id = e.item_id
     JOIN users owner_u ON owner_u.id = e.owner_id
     JOIN users req_u ON req_u.id = e.requester_id
     LEFT JOIN conversations c
       ON LEAST(c.owner_id, c.requester_id) = LEAST(e.owner_id, e.requester_id)
      AND GREATEST(c.owner_id, c.requester_id) = GREATEST(e.owner_id, e.requester_id)
     WHERE e.owner_id = $1 OR e.requester_id = $1
     ORDER BY e.updated_at DESC`,
    [userId]
  );

  return result.rows;
}

async function markHandedOver(exchangeId, ownerId) {
  if (!isValidUuid(exchangeId)) {
    throw new AppError(400, 'Invalid exchange ID.');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      'SELECT id, item_id, owner_id, requester_id, status FROM exchanges WHERE id = $1 FOR UPDATE',
      [exchangeId]
    );

    if (res.rows.length === 0) {
      throw new AppError(404, 'Exchange not found.');
    }

    const exchange = res.rows[0];
    if (exchange.owner_id !== ownerId) {
      throw new AppError(403, 'Only the item owner can mark an item as handed over.');
    }

    if (exchange.status !== EXCHANGE_STATUS.ACCEPTED) {
      throw new AppError(
        409,
        `Cannot mark exchange as handed over from status ${exchange.status}.`
      );
    }

    const updated = await client.query(
      `UPDATE exchanges
       SET status = $1, handed_over_at = NOW()
       WHERE id = $2
       RETURNING id, item_id, request_id, owner_id, requester_id, status, handed_over_at, completed_at, created_at, updated_at`,
      [EXCHANGE_STATUS.HANDED_OVER, exchangeId]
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

async function confirmReceived(exchangeId, requesterId) {
  if (!isValidUuid(exchangeId)) {
    throw new AppError(400, 'Invalid exchange ID.');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      'SELECT id, item_id, owner_id, requester_id, status FROM exchanges WHERE id = $1 FOR UPDATE',
      [exchangeId]
    );

    if (res.rows.length === 0) {
      throw new AppError(404, 'Exchange not found.');
    }

    const exchange = res.rows[0];
    if (exchange.requester_id !== requesterId) {
      throw new AppError(403, 'Only the accepted requester can confirm receipt.');
    }

    if (exchange.status !== EXCHANGE_STATUS.HANDED_OVER) {
      throw new AppError(
        409,
        'The owner must mark the item as handed over before you can confirm receipt.'
      );
    }

    const updated = await client.query(
      `UPDATE exchanges
       SET status = $1, completed_at = NOW()
       WHERE id = $2
       RETURNING id, item_id, request_id, owner_id, requester_id, status, handed_over_at, completed_at, created_at, updated_at`,
      [EXCHANGE_STATUS.COMPLETED, exchangeId]
    );

    await client.query('UPDATE items SET status = $1 WHERE id = $2', [
      ITEM_STATUS.COMPLETED,
      exchange.item_id,
    ]);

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
  getMyExchanges,
  markHandedOver,
  confirmReceived,
};

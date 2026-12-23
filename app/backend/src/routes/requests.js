import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const createRequestSchema = z.object({
  itemId: z.coerce.number().int().positive(),
  message: z.string().trim().max(500).optional().default(''),
});

export function createRequestsRouter(pool) {
  const router = Router();

  router.post('/', authenticate, async (req, res, next) => {
    try {
      const parsed = createRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const { itemId, message } = parsed.data;
      const itemResult = await pool.query('SELECT * FROM items WHERE id = $1', [itemId]);
      if (itemResult.rows.length === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }

      const item = itemResult.rows[0];
      if (item.owner_id === req.user.id) {
        return res.status(400).json({ error: 'You cannot request your own item' });
      }
      if (item.status !== 'AVAILABLE') {
        return res.status(409).json({ error: 'Item is no longer available' });
      }

      const dupCheck = await pool.query(
        `SELECT id FROM requests WHERE item_id = $1 AND requester_id = $2 AND status = 'PENDING'`,
        [itemId, req.user.id]
      );
      if (dupCheck.rows.length > 0) {
        return res.status(409).json({ error: 'You already have a pending request for this item' });
      }

      const result = await pool.query(
        `INSERT INTO requests (item_id, requester_id, message, status)
         VALUES ($1, $2, $3, 'PENDING')
         RETURNING *`,
        [itemId, req.user.id, message]
      );

      return res.status(201).json({ request: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/my', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT r.*, i.name AS item_name, i.listing_type, i.price, i.status AS item_status,
                u.name AS owner_name
         FROM requests r
         JOIN items i ON i.id = r.item_id
         JOIN users u ON u.id = i.owner_id
         WHERE r.requester_id = $1
         ORDER BY r.created_at DESC`,
        [req.user.id]
      );
      return res.status(200).json({ requests: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/incoming', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT r.*, i.name AS item_name, i.listing_type, i.price, i.status AS item_status,
                u.name AS requester_name, u.email AS requester_email
         FROM requests r
         JOIN items i ON i.id = r.item_id
         JOIN users u ON u.id = r.requester_id
         WHERE i.owner_id = $1
         ORDER BY r.created_at DESC`,
        [req.user.id]
      );
      return res.status(200).json({ requests: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/accept', authenticate, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const reqResult = await client.query(
        `SELECT r.*, i.owner_id, i.status AS item_status
         FROM requests r
         JOIN items i ON i.id = r.item_id
         WHERE r.id = $1
         FOR UPDATE OF i`,
        [req.params.id]
      );

      if (reqResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Request not found' });
      }

      const target = reqResult.rows[0];
      if (target.owner_id !== req.user.id) {
        await client.query('ROLLBACK');
        return res.status(403).json({ error: 'Only the item owner can accept requests' });
      }
      if (target.status !== 'PENDING') {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Request is no longer pending' });
      }
      if (target.item_status !== 'AVAILABLE') {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Item is already reserved or completed' });
      }

      await client.query(
        `UPDATE requests SET status = 'ACCEPTED', updated_at = NOW() WHERE id = $1`,
        [target.id]
      );
      await client.query(
        `UPDATE requests SET status = 'REJECTED', updated_at = NOW()
         WHERE item_id = $1 AND id <> $2 AND status = 'PENDING'`,
        [target.item_id, target.id]
      );
      await client.query(
        `UPDATE items SET status = 'RESERVED', updated_at = NOW() WHERE id = $1`,
        [target.item_id]
      );

      const exchangeRes = await client.query(
        `INSERT INTO exchanges (item_id, request_id, owner_id, requester_id, status)
         VALUES ($1, $2, $3, $4, 'IN_PROGRESS')
         RETURNING *`,
        [target.item_id, target.id, target.owner_id, target.requester_id]
      );
      const exchange = exchangeRes.rows[0];

      const convRes = await client.query(
        `INSERT INTO conversations (exchange_id, owner_id, requester_id)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [exchange.id, target.owner_id, target.requester_id]
      );

      await client.query('COMMIT');
      return res.status(200).json({
        message: 'Request accepted and item reserved',
        exchange,
        conversation: convRes.rows[0],
      });
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  });

  router.post('/:id/reject', authenticate, async (req, res, next) => {
    try {
      const reqResult = await pool.query(
        `SELECT r.*, i.owner_id
         FROM requests r
         JOIN items i ON i.id = r.item_id
         WHERE r.id = $1`,
        [req.params.id]
      );
      if (reqResult.rows.length === 0) {
        return res.status(404).json({ error: 'Request not found' });
      }
      const target = reqResult.rows[0];
      if (target.owner_id !== req.user.id) {
        return res.status(403).json({ error: 'Only the item owner can reject requests' });
      }
      if (target.status !== 'PENDING') {
        return res.status(409).json({ error: 'Request is no longer pending' });
      }

      const updated = await pool.query(
        `UPDATE requests SET status = 'REJECTED', updated_at = NOW() WHERE id = $1 RETURNING *`,
        [target.id]
      );
      return res.status(200).json({ request: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

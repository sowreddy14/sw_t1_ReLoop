import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

export function createExchangesRouter(pool) {
  const router = Router();

  router.get('/my', authenticate, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT e.*, i.name AS item_name, i.listing_type, i.price, i.pickup_location,
                owner.name AS owner_name, requester.name AS requester_name,
                c.id AS conversation_id
         FROM exchanges e
         JOIN items i ON i.id = e.item_id
         JOIN users owner ON owner.id = e.owner_id
         JOIN users requester ON requester.id = e.requester_id
         LEFT JOIN conversations c ON c.exchange_id = e.id
         WHERE e.owner_id = $1 OR e.requester_id = $1
         ORDER BY e.created_at DESC`,
        [req.user.id]
      );
      return res.status(200).json({ exchanges: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/handover', authenticate, async (req, res, next) => {
    try {
      const exResult = await pool.query('SELECT * FROM exchanges WHERE id = $1', [req.params.id]);
      if (exResult.rows.length === 0) {
        return res.status(404).json({ error: 'Exchange not found' });
      }
      const exchange = exResult.rows[0];
      if (exchange.owner_id !== req.user.id) {
        return res.status(403).json({ error: 'Only the item owner can mark handover' });
      }

      const newStatus = exchange.requester_confirmed ? 'COMPLETED' : 'IN_PROGRESS';
      const updated = await pool.query(
        `UPDATE exchanges
         SET owner_handed_over = TRUE, status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [newStatus, exchange.id]
      );

      if (newStatus === 'COMPLETED') {
        await pool.query(
          `UPDATE items SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`,
          [exchange.item_id]
        );
      }

      return res.status(200).json({ exchange: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/confirm', authenticate, async (req, res, next) => {
    try {
      const exResult = await pool.query('SELECT * FROM exchanges WHERE id = $1', [req.params.id]);
      if (exResult.rows.length === 0) {
        return res.status(404).json({ error: 'Exchange not found' });
      }
      const exchange = exResult.rows[0];
      if (exchange.requester_id !== req.user.id) {
        return res.status(403).json({ error: 'Only the requester can confirm receipt' });
      }

      const newStatus = exchange.owner_handed_over ? 'COMPLETED' : 'IN_PROGRESS';
      const updated = await pool.query(
        `UPDATE exchanges
         SET requester_confirmed = TRUE, status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [newStatus, exchange.id]
      );

      if (newStatus === 'COMPLETED') {
        await pool.query(
          `UPDATE items SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`,
          [exchange.item_id]
        );
      }

      return res.status(200).json({ exchange: updated.rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

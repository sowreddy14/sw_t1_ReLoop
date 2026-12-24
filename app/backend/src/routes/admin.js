import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';

export function createAdminRouter(pool) {
  const router = Router();

  router.use(authenticate, requireRole('ADMIN'));

  router.get('/stats', async (_req, res, next) => {
    try {
      const [usersCount, itemsCount, exchangesCount] = await Promise.all([
        pool.query('SELECT COUNT(*)::int AS count FROM users'),
        pool.query('SELECT COUNT(*)::int AS count FROM items'),
        pool.query(`SELECT COUNT(*)::int AS count FROM exchanges WHERE status = 'COMPLETED'`),
      ]);
      return res.status(200).json({
        stats: {
          totalUsers: usersCount.rows[0]?.count ?? 0,
          totalItems: itemsCount.rows[0]?.count ?? 0,
          completedExchanges: exchangesCount.rows[0]?.count ?? 0,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/users', async (_req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
      );
      return res.status(200).json({ users: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/items', async (_req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT i.*, u.name AS owner_name, u.email AS owner_email
         FROM items i
         JOIN users u ON u.id = i.owner_id
         ORDER BY i.created_at DESC`
      );
      return res.status(200).json({ items: result.rows });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/items/:id', async (req, res, next) => {
    try {
      const result = await pool.query('DELETE FROM items WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      return res.status(200).json({ message: 'Listing removed by administrator' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

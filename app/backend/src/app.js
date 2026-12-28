import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { authenticate } from './middleware/auth.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createItemsRouter } from './routes/items.js';
import { createRequestsRouter } from './routes/requests.js';
import { createExchangesRouter } from './routes/exchanges.js';
import { createAdminRouter } from './routes/admin.js';
import { errorHandler } from './middleware/errorHandler.js';
import { uploadsDir } from './middleware/upload.js';

export function createApp(pool) {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
    })
  );
  app.use(express.json());
  app.use('/uploads', express.static(uploadsDir));

  app.use('/api/health', createHealthRouter(pool));
  app.use('/api/auth', createAuthRouter(pool));
  app.use('/api/items', createItemsRouter(pool));
  app.use('/api/requests', createRequestsRouter(pool));
  app.use('/api/exchanges', createExchangesRouter(pool));
  app.use('/api/admin', createAdminRouter(pool));

  // Unified Student Dashboard summary endpoint
  app.get('/api/dashboard', authenticate, async (req, res, next) => {
    try {
      const userId = req.user.id;
      const [myListings, incomingRequests, myRequests, myExchanges] = await Promise.all([
        pool.query('SELECT * FROM items WHERE owner_id = $1 ORDER BY created_at DESC', [userId]),
        pool.query(
          `SELECT r.*, i.name AS item_name, i.listing_type, i.price, i.status AS item_status,
                  u.name AS requester_name, u.email AS requester_email
           FROM requests r
           JOIN items i ON i.id = r.item_id
           JOIN users u ON u.id = r.requester_id
           WHERE i.owner_id = $1
           ORDER BY r.created_at DESC`,
          [userId]
        ),
        pool.query(
          `SELECT r.*, i.name AS item_name, i.listing_type, i.price, i.status AS item_status,
                  u.name AS owner_name
           FROM requests r
           JOIN items i ON i.id = r.item_id
           JOIN users u ON u.id = i.owner_id
           WHERE r.requester_id = $1
           ORDER BY r.created_at DESC`,
          [userId]
        ),
        pool.query(
          `SELECT e.*, i.name AS item_name, i.listing_type, i.price, i.pickup_location,
                  owner.name AS owner_name, requester.name AS requester_name
           FROM exchanges e
           JOIN items i ON i.id = e.item_id
           JOIN users owner ON owner.id = e.owner_id
           JOIN users requester ON requester.id = e.requester_id
           WHERE e.owner_id = $1 OR e.requester_id = $1
           ORDER BY e.created_at DESC`,
          [userId]
        ),
      ]);

      return res.status(200).json({
        myListings: myListings.rows,
        incomingRequests: incomingRequests.rows,
        myRequests: myRequests.rows,
        myExchanges: myExchanges.rows,
      });
    } catch (err) {
      return next(err);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(errorHandler);
  return app;
}

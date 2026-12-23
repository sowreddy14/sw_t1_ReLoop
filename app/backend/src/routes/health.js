import { Router } from 'express';

export function createHealthRouter(pool) {
  const router = Router();

  router.get('/', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      return res.status(200).json({
        status: 'ok',
        service: 'reloop-backend',
        database: 'connected',
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    } catch {
      return res.status(503).json({
        status: 'error',
        service: 'reloop-backend',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  });

  return router;
}


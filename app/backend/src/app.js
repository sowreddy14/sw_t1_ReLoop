import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { errorHandler } from './middleware/errorHandler.js';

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

  app.use('/api/health', createHealthRouter(pool));
  app.use('/api/auth', createAuthRouter(pool));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(errorHandler);
  return app;
}

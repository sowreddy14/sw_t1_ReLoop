import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createItemsRouter } from './routes/items.js';
import { createRequestsRouter } from './routes/requests.js';
import { createExchangesRouter } from './routes/exchanges.js';
import { createChatRouter } from './routes/chat.js';
import { createAdminRouter } from './routes/admin.js';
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
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api/health', createHealthRouter(pool));
  app.use('/api/auth', createAuthRouter(pool));
  app.use('/api/items', createItemsRouter(pool));
  app.use('/api/requests', createRequestsRouter(pool));
  app.use('/api/exchanges', createExchangesRouter(pool));
  app.use('/api/conversations', createChatRouter(pool));
  app.use('/api/admin', createAdminRouter(pool));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(errorHandler);
  return app;
}

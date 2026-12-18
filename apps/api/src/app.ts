import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { getDbDriver } from './db/index.js';
import { apiRateLimiter } from './middleware/auth.js';
import { errorHandler } from './middleware/validate.js';
import { activityRouter } from './routes/activity.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { backupRouter } from './routes/backup.routes.js';
import { entitiesRouter } from './routes/entities.routes.js';
import { searchRouter } from './routes/search.routes.js';
import { sqlRouter } from './routes/sql.routes.js';
import { syncRouter } from './routes/sync.routes.js';

export function createApp() {
  const app = express();

  const configuredOrigins = env.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
  const mobileOrigins = ['http://localhost', 'https://localhost', 'capacitor://localhost'];
  const allowedOrigins = [...new Set([...configuredOrigins, ...mobileOrigins])];

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '12mb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'mylife-api',
      driver: getDbDriver(),
      time: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/sync', syncRouter);
  app.use('/api/backup', backupRouter);
  app.use('/api/activity', activityRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/sql', sqlRouter);
  app.use('/api/entities', entitiesRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'NotFound', message: 'Endpoint not found' });
  });

  app.use(errorHandler);
  return app;
}

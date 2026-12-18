import { syncPullQuerySchema, syncPushRequestSchema } from '@mylife/shared';
import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { applySyncMutation, pullUserChanges } from '../services/sync.service.js';

export const syncRouter = Router();
syncRouter.use(requireAuth);

syncRouter.post('/push', validateBody(syncPushRequestSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const results = [];
    for (const mutation of req.body.mutations) {
      const result = await applySyncMutation(req.userId!, mutation);
      results.push(result);
    }
    res.json({
      serverTime: new Date().toISOString(),
      results,
    });
  } catch (err) {
    next(err);
  }
});

syncRouter.get('/pull', validateQuery(syncPullQuerySchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const since = typeof req.query.since === 'string' ? req.query.since : undefined;
    const data = await pullUserChanges(req.userId!, since);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

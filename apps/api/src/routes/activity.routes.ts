import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { listUserActivity } from '../services/activity.service.js';

export const activityRouter = Router();
activityRouter.use(requireAuth);

activityRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const limit = Number(req.query.limit || 100);
    const items = await listUserActivity(req.userId!, Number.isFinite(limit) ? limit : 100);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

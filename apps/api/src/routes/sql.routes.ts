import { sqlExecuteSchema } from '@mylife/shared';
import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { executeIsolatedUserSql, getUserSqlSchema } from '../services/sql.service.js';

export const sqlRouter = Router();
sqlRouter.use(requireAuth);

sqlRouter.get('/schema', async (req: AuthenticatedRequest, res, next) => {
  try {
    const tables = await getUserSqlSchema(req.userId!);
    res.json({ tables });
  } catch (err) {
    next(err);
  }
});

sqlRouter.post('/execute', validateBody(sqlExecuteSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await executeIsolatedUserSql(req.userId!, req.body.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

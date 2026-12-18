import {
  backupRestoreSchema,
  entitySchemas,
  SYNCABLE_ENTITY_TYPES,
  type SyncableEntityType,
} from '@mylife/shared';
import { eq } from 'drizzle-orm';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb } from '../db/index.js';
import { syncableTables, users } from '../db/schema.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { logActivity } from '../services/activity.service.js';

export const backupRouter = Router();
backupRouter.use(requireAuth);

backupRouter.get('/export', async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const foundUser = await db.select().from(users).where(eq(users.id, req.userId!)).limit(1);
    const user = foundUser[0];
    if (!user) {
      res.status(404).json({ error: 'NotFound', message: 'User not found' });
      return;
    }

    const data: Record<string, unknown[]> = {};
    for (const entityType of SYNCABLE_ENTITY_TYPES) {
      const table = syncableTables[entityType] as PgTableWithColumns<any>;
      data[entityType] = await db.select().from(table).where(eq(table.userId, req.userId!));
    }

    const serializedData = JSON.stringify(data);
    const checksum = crypto.createHash('sha256').update(serializedData).digest('hex');

    await logActivity({
      userId: req.userId!,
      entityType: 'backup',
      entityId: req.userId!,
      action: 'export',
      summary: 'Exported full personal JSON backup',
    });

    res.json({
      version: 1,
      app: 'MyLife',
      exportedAt: new Date().toISOString(),
      user: {
        email: user.email,
        name: user.name,
        currency: user.currency,
        timezone: user.timezone,
      },
      checksum,
      data,
    });
  } catch (err) {
    next(err);
  }
});

backupRouter.post('/restore', validateBody(backupRestoreSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const data = req.body.data as Partial<Record<SyncableEntityType, Record<string, unknown>[]>>;
    const now = new Date().toISOString();
    let restoredCount = 0;

    // Restore in dependency order (SYNCABLE_ENTITY_TYPES is ordered parents -> children)
    for (const entityType of SYNCABLE_ENTITY_TYPES) {
      const rows = data[entityType] ?? [];
      if (!Array.isArray(rows) || rows.length === 0) continue;

      const table = syncableTables[entityType] as PgTableWithColumns<any>;
      const schema = entitySchemas[entityType];

      for (const rawRow of rows) {
        const parsed = schema.safeParse(rawRow);
        if (!parsed.success) continue;

        const clean = { ...(parsed.data as Record<string, unknown>) };
        const id = typeof rawRow.id === 'string' && rawRow.id.length === 36 ? rawRow.id : crypto.randomUUID();
        delete clean.id;

        const existing = await db.select().from(table).where(eq(table.id, id)).limit(1);
        if (existing[0] && (existing[0] as Record<string, unknown>).userId !== req.userId!) {
          // Skip IDs owned by other users; generate new ID for current user
          const freshId = crypto.randomUUID();
          await db.insert(table).values({
            ...clean,
            id: freshId,
            userId: req.userId!,
            version: 1,
            createdAt: (clean.createdAt as string) || now,
            updatedAt: now,
          });
          restoredCount++;
        } else if (existing[0]) {
          await db
            .update(table)
            .set({
              ...clean,
              userId: req.userId!,
              version: Number((existing[0] as Record<string, unknown>).version ?? 1) + 1,
              updatedAt: now,
            })
            .where(eq(table.id, id));
          restoredCount++;
        } else {
          await db.insert(table).values({
            ...clean,
            id,
            userId: req.userId!,
            version: 1,
            createdAt: (clean.createdAt as string) || now,
            updatedAt: now,
          });
          restoredCount++;
        }
      }
    }

    await logActivity({
      userId: req.userId!,
      entityType: 'backup',
      entityId: req.userId!,
      action: 'backup',
      summary: `Restored ${restoredCount} records from JSON backup`,
      metadata: { restoredCount },
    });

    res.json({ success: true, restoredCount });
  } catch (err) {
    next(err);
  }
});

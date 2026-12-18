import {
  entitySchemas,
  SYNCABLE_ENTITY_TYPES,
  type SyncableEntityType,
  uuidSchema,
} from '@mylife/shared';
import { and, desc, eq, isNull } from 'drizzle-orm';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db/index.js';
import { syncableTables } from '../db/schema.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { logActivity } from '../services/activity.service.js';
import { verifyForeignKeysOwned } from '../services/sync.service.js';

export const entitiesRouter = Router();
entitiesRouter.use(requireAuth);

function resolveEntityType(param: string): SyncableEntityType | null {
  return (SYNCABLE_ENTITY_TYPES as readonly string[]).includes(param)
    ? (param as SyncableEntityType)
    : null;
}

entitiesRouter.get('/:entityType', async (req: AuthenticatedRequest, res, next) => {
  try {
    const entityType = resolveEntityType(String(req.params.entityType));
    if (!entityType) {
      res.status(404).json({ error: 'NotFound', message: 'Unknown entity type' });
      return;
    }

    const db = getDb();
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    const includeDeleted = req.query.includeDeleted === 'true';

    const condition = includeDeleted
      ? eq(table.userId, req.userId!)
      : and(eq(table.userId, req.userId!), isNull(table.deletedAt));

    const rows = await db.select().from(table).where(condition).orderBy(desc(table.updatedAt));
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

entitiesRouter.get('/:entityType/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const entityType = resolveEntityType(String(req.params.entityType));
    const idParsed = uuidSchema.safeParse(req.params.id);
    if (!entityType || !idParsed.success) {
      res.status(400).json({ error: 'BadRequest', message: 'Invalid entity type or ID' });
      return;
    }

    const db = getDb();
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    const rows = await db
      .select()
      .from(table)
      .where(and(eq(table.id, idParsed.data), eq(table.userId, req.userId!), isNull(table.deletedAt)))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'NotFound', message: 'Record not found' });
      return;
    }
    res.json({ item: rows[0] });
  } catch (err) {
    next(err);
  }
});

entitiesRouter.post('/:entityType', async (req: AuthenticatedRequest, res, next) => {
  try {
    const entityType = resolveEntityType(String(req.params.entityType));
    if (!entityType) {
      res.status(404).json({ error: 'NotFound', message: 'Unknown entity type' });
      return;
    }

    const parsed = entitySchemas[entityType].safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ValidationError', details: parsed.error.flatten() });
      return;
    }

    const payload = { ...(parsed.data as Record<string, unknown>) };
    const id = typeof payload.id === 'string' ? payload.id : crypto.randomUUID();
    delete payload.id;
    delete payload.version;

    const fkError = await verifyForeignKeysOwned(req.userId!, entityType, payload);
    if (fkError) {
      res.status(403).json({ error: 'Forbidden', message: fkError });
      return;
    }

    const db = getDb();
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    const now = new Date().toISOString();

    const [created] = await db
      .insert(table)
      .values({
        ...payload,
        id,
        userId: req.userId!,
        version: 1,
        createdAt: (payload.createdAt as string) || now,
        updatedAt: now,
      })
      .returning();

    await logActivity({
      userId: req.userId!,
      entityType,
      entityId: id,
      action: 'create',
      summary: `Created ${entityType}: ${String((created as Record<string, unknown>).title || (created as Record<string, unknown>).name || id)}`,
    });

    res.status(201).json({ item: created });
  } catch (err) {
    next(err);
  }
});

entitiesRouter.put('/:entityType/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const entityType = resolveEntityType(String(req.params.entityType));
    const idParsed = uuidSchema.safeParse(req.params.id);
    if (!entityType || !idParsed.success) {
      res.status(400).json({ error: 'BadRequest', message: 'Invalid entity type or ID' });
      return;
    }

    const parsed = entitySchemas[entityType].safeParse({ ...req.body, id: idParsed.data });
    if (!parsed.success) {
      res.status(400).json({ error: 'ValidationError', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    const existingRows = await db
      .select()
      .from(table)
      .where(and(eq(table.id, idParsed.data), eq(table.userId, req.userId!)))
      .limit(1);

    const existing = existingRows[0] as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'NotFound', message: 'Record not found' });
      return;
    }

    const payload = { ...(parsed.data as Record<string, unknown>) };
    delete payload.id;
    delete payload.version;
    delete payload.createdAt;

    const fkError = await verifyForeignKeysOwned(req.userId!, entityType, payload);
    if (fkError) {
      res.status(403).json({ error: 'Forbidden', message: fkError });
      return;
    }

    const now = new Date().toISOString();
    const [updated] = await db
      .update(table)
      .set({
        ...payload,
        version: Number(existing.version ?? 1) + 1,
        updatedAt: now,
      })
      .where(and(eq(table.id, idParsed.data), eq(table.userId, req.userId!)))
      .returning();

    const wasArchived = Boolean(existing.isArchived);
    const nowArchived = Boolean(payload.isArchived);
    const action = !wasArchived && nowArchived ? 'archive' : wasArchived && !nowArchived ? 'restore' : 'update';

    await logActivity({
      userId: req.userId!,
      entityType,
      entityId: idParsed.data,
      action,
      summary: `${action} ${entityType}: ${String((updated as Record<string, unknown>).title || (updated as Record<string, unknown>).name || idParsed.data)}`,
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

entitiesRouter.delete('/:entityType/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const entityType = resolveEntityType(String(req.params.entityType));
    const idParsed = uuidSchema.safeParse(req.params.id);
    if (!entityType || !idParsed.success) {
      res.status(400).json({ error: 'BadRequest', message: 'Invalid entity type or ID' });
      return;
    }

    const db = getDb();
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    const existingRows = await db
      .select()
      .from(table)
      .where(and(eq(table.id, idParsed.data), eq(table.userId, req.userId!)))
      .limit(1);

    const existing = existingRows[0] as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'NotFound', message: 'Record not found' });
      return;
    }

    const now = new Date().toISOString();
    const [deleted] = await db
      .update(table)
      .set({
        deletedAt: now,
        updatedAt: now,
        version: Number(existing.version ?? 1) + 1,
      })
      .where(and(eq(table.id, idParsed.data), eq(table.userId, req.userId!)))
      .returning();

    await logActivity({
      userId: req.userId!,
      entityType,
      entityId: idParsed.data,
      action: 'delete',
      summary: `Deleted ${entityType}: ${String(existing.title || existing.name || idParsed.data)}`,
    });

    res.json({ item: deleted });
  } catch (err) {
    next(err);
  }
});

import { SYNCABLE_ENTITY_TYPES } from '@mylife/shared';
import { and, eq, isNull } from 'drizzle-orm';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import { Router } from 'express';
import { getDb } from '../db/index.js';
import { syncableTables } from '../db/schema.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';

export const searchRouter = Router();
searchRouter.use(requireAuth);

searchRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.json({ results: [] });
      return;
    }

    const db = getDb();
    const results: Array<{
      entityType: string;
      id: string;
      title: string;
      subtitle: string;
      updatedAt: string;
      isArchived: boolean;
    }> = [];

    for (const entityType of SYNCABLE_ENTITY_TYPES) {
      if (entityType === 'habitLogs') continue;
      const table = syncableTables[entityType] as PgTableWithColumns<any>;
      const rows = await db
        .select()
        .from(table)
        .where(and(eq(table.userId, req.userId!), isNull(table.deletedAt)));

      for (const row of rows as Record<string, unknown>[]) {
        const searchable = [
          row.title,
          row.name,
          row.fullName,
          row.courseName,
          row.code,
          row.nim,
          row.lecturer,
          row.advisorName,
          row.topic,
          row.description,
          row.content,
          row.notes,
          row.studyNotes,
          row.category,
          row.waitingFor,
          row.contactName,
          row.fileName,
          Array.isArray(row.tags) ? row.tags.join(' ') : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (searchable.includes(q)) {
          results.push({
            entityType,
            id: String(row.id),
            title: String(row.title || row.name || row.fullName || row.courseName || row.topic || row.category || 'Item'),
            subtitle: String(
              row.courseName || row.description || row.notes || row.category || entityType,
            ).slice(0, 120),
            updatedAt: String(row.updatedAt),
            isArchived: Boolean(row.isArchived),
          });
        }
      }
    }

    results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ results: results.slice(0, 60) });
  } catch (err) {
    next(err);
  }
});

import {
  entitySchemas,
  hasVersionConflict,
  SYNCABLE_ENTITY_TYPES,
  type SyncableEntityType,
  type SyncMutationInput,
  type SyncMutationResult,
} from '@mylife/shared';
import { and, eq, gt } from 'drizzle-orm';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import { getDb } from '../db/index.js';
import {
  courses,
  financeAccounts,
  goals,
  habits,
  projects,
  syncIdempotency,
  syncableTables,
  tasks,
  waitingItems,
} from '../db/schema.js';
import { logActivity } from './activity.service.js';

type AnySyncTable = PgTableWithColumns<any>;

async function verifyForeignKeysOwned(
  userId: string,
  entityType: SyncableEntityType,
  data: Record<string, unknown>,
): Promise<string | null> {
  const db = getDb();

  const checkOwnership = async (table: AnySyncTable, idValue: unknown, label: string) => {
    if (typeof idValue !== 'string' || !idValue) return null;
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.id, idValue), eq(table.userId, userId)))
      .limit(1);
    if (rows.length === 0) {
      return `Referenced ${label} does not exist or is not owned by user`;
    }
    return null;
  };

  if ('projectId' in data && data.projectId) {
    const err = await checkOwnership(projects, data.projectId, 'project');
    if (err) return err;
  }
  if ('goalId' in data && data.goalId) {
    const err = await checkOwnership(goals, data.goalId, 'goal');
    if (err) return err;
  }
  if ('taskId' in data && data.taskId) {
    const err = await checkOwnership(tasks, data.taskId, 'task');
    if (err) return err;
  }
  if (entityType === 'habitLogs' && data.habitId) {
    const err = await checkOwnership(habits, data.habitId, 'habit');
    if (err) return err;
  }
  if (entityType === 'financeTransactions' && data.accountId) {
    const err = await checkOwnership(financeAccounts, data.accountId, 'finance account');
    if (err) return err;
  }
  if (entityType === 'followUps' && data.waitingItemId) {
    const err = await checkOwnership(waitingItems, data.waitingItemId, 'waiting item');
    if (err) return err;
  }
  if ('courseId' in data && data.courseId) {
    const err = await checkOwnership(courses, data.courseId, 'course');
    if (err) return err;
  }
  return null;
}

function getEntityLabel(row: Record<string, unknown>): string {
  return String(row.title || row.name || row.category || row.logDate || row.id || 'item');
}

export async function applySyncMutation(
  userId: string,
  mutation: SyncMutationInput,
): Promise<SyncMutationResult> {
  const db = getDb();
  const table = syncableTables[mutation.entityType] as AnySyncTable;
  const now = new Date().toISOString();

  // 1. Idempotency check
  const existingIdem = await db
    .select()
    .from(syncIdempotency)
    .where(and(eq(syncIdempotency.userId, userId), eq(syncIdempotency.idempotencyKey, mutation.idempotencyKey)))
    .limit(1);

  if (existingIdem.length > 0) {
    const currentRows = await db
      .select()
      .from(table)
      .where(and(eq(table.id, mutation.entityId), eq(table.userId, userId)))
      .limit(1);
    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'applied',
      record: currentRows[0] as Record<string, unknown> | undefined,
    };
  }

  // 2. Fetch existing record by ID (guard against cross-user ID collision)
  const existingRows = await db.select().from(table).where(eq(table.id, mutation.entityId)).limit(1);
  const existing = existingRows[0] as Record<string, unknown> | undefined;

  if (existing && existing.userId !== userId) {
    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'rejected',
      reason: 'Forbidden: entity ID belongs to another user',
    };
  }

  // 3. Conflict check against server version
  if (
    existing &&
    hasVersionConflict({
      serverVersion: Number(existing.version ?? 1),
      serverUpdatedAt: String(existing.updatedAt),
      baseVersion: mutation.baseVersion,
      clientUpdatedAt: mutation.clientUpdatedAt,
      forceOverwrite: mutation.forceOverwrite,
    })
  ) {
    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'conflict',
      serverRecord: existing,
      reason: 'Server has a newer version of this record',
    };
  }

  // 4. Delete operation (tombstone)
  if (mutation.operation === 'delete') {
    if (!existing) {
      await db.insert(syncIdempotency).values({
        userId,
        idempotencyKey: mutation.idempotencyKey,
        entityType: mutation.entityType,
        entityId: mutation.entityId,
        resultStatus: 'applied',
      });
      return {
        idempotencyKey: mutation.idempotencyKey,
        entityType: mutation.entityType,
        entityId: mutation.entityId,
        status: 'applied',
      };
    }

    const nextVersion = Number(existing.version ?? 1) + 1;
    const [deleted] = await db
      .update(table)
      .set({
        deletedAt: now,
        updatedAt: now,
        version: nextVersion,
      })
      .where(and(eq(table.id, mutation.entityId), eq(table.userId, userId)))
      .returning();

    await logActivity({
      userId,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      action: 'delete',
      summary: `Deleted ${mutation.entityType}: ${getEntityLabel(existing)}`,
    });

    await db.insert(syncIdempotency).values({
      userId,
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      resultStatus: 'applied',
    });

    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'applied',
      record: deleted as Record<string, unknown>,
    };
  }

  // 5. Upsert operation
  const schema = entitySchemas[mutation.entityType];
  const parsed = schema.safeParse(mutation.payload ?? {});
  if (!parsed.success) {
    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'rejected',
      reason: `Validation error: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    };
  }

  const cleanPayload = { ...(parsed.data as Record<string, unknown>) };
  delete cleanPayload.id;
  delete cleanPayload.version;
  delete cleanPayload.createdAt;
  delete cleanPayload.updatedAt;

  const fkError = await verifyForeignKeysOwned(userId, mutation.entityType, cleanPayload);
  if (fkError) {
    return {
      idempotencyKey: mutation.idempotencyKey,
      entityType: mutation.entityType,
      entityId: mutation.entityId,
      status: 'rejected',
      reason: fkError,
    };
  }

  let saved: Record<string, unknown>;
  let action: 'create' | 'update' | 'archive' | 'restore' = 'create';

  if (!existing) {
    const [inserted] = await db
      .insert(table)
      .values({
        ...cleanPayload,
        id: mutation.entityId,
        userId,
        version: 1,
        createdAt: (parsed.data as { createdAt?: string }).createdAt || now,
        updatedAt: now,
      })
      .returning();
    saved = inserted as Record<string, unknown>;
  } else {
    const nextVersion = Number(existing.version ?? 1) + 1;
    const wasArchived = Boolean(existing.isArchived);
    const nowArchived = Boolean(cleanPayload.isArchived);
    if (!wasArchived && nowArchived) action = 'archive';
    else if (wasArchived && !nowArchived) action = 'restore';
    else action = 'update';

    const [updated] = await db
      .update(table)
      .set({
        ...cleanPayload,
        userId,
        version: nextVersion,
        updatedAt: now,
      })
      .where(and(eq(table.id, mutation.entityId), eq(table.userId, userId)))
      .returning();
    saved = updated as Record<string, unknown>;
  }

  await logActivity({
    userId,
    entityType: mutation.entityType,
    entityId: mutation.entityId,
    action,
    summary: `${action === 'create' ? 'Created' : action === 'archive' ? 'Archived' : action === 'restore' ? 'Restored' : 'Updated'} ${mutation.entityType}: ${getEntityLabel(saved)}`,
  });

  await db.insert(syncIdempotency).values({
    userId,
    idempotencyKey: mutation.idempotencyKey,
    entityType: mutation.entityType,
    entityId: mutation.entityId,
    resultStatus: 'applied',
  });

  return {
    idempotencyKey: mutation.idempotencyKey,
    entityType: mutation.entityType,
    entityId: mutation.entityId,
    status: 'applied',
    record: saved,
  };
}

export async function pullUserChanges(userId: string, since?: string) {
  const db = getDb();
  const serverTime = new Date().toISOString();
  const changes: Record<string, unknown[]> = {};

  for (const entityType of SYNCABLE_ENTITY_TYPES) {
    const table = syncableTables[entityType] as AnySyncTable;
    const condition = since
      ? and(eq(table.userId, userId), gt(table.updatedAt, since))
      : eq(table.userId, userId);

    const rows = await db.select().from(table).where(condition);
    changes[entityType] = rows;
  }

  return { serverTime, changes };
}

export { verifyForeignKeysOwned };

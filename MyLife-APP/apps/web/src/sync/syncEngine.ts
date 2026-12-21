import {
  SYNCABLE_ENTITY_TYPES,
  type ActivityAction,
  type EntityMap,
  type SyncableEntityType,
} from '@mylife/shared';
import { db, type MyLifeDexieDB, type SyncQueueItem } from '../db/dexie';
import { syncApi } from '../lib/api';
import { newId } from '../lib/utils';

type SyncListener = () => void;
const listeners = new Set<SyncListener>();
let activeSyncPromise: Promise<SyncRunSummary> | null = null;

export interface SyncRunSummary {
  pushed: number;
  conflicts: number;
  pulled: number;
  failed: number;
  offline: boolean;
}

export function subscribeSyncEvents(listener: SyncListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifySyncListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export async function recordLocalActivity(
  dexieDb: MyLifeDexieDB,
  params: {
    userId: string;
    entityType: SyncableEntityType | 'backup';
    entityId: string;
    action: ActivityAction;
    summary: string;
  },
) {
  await dexieDb.activityLogs.put({
    id: newId(),
    userId: params.userId,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    summary: params.summary,
    metadata: { source: 'local' },
    createdAt: new Date().toISOString(),
  });
}

export async function localUpsert<K extends SyncableEntityType>(
  userId: string,
  entityType: K,
  input: Partial<EntityMap[K]>,
  dexieDb: MyLifeDexieDB = db,
): Promise<EntityMap[K]> {
  const table = dexieDb.getEntityTable(entityType);
  const now = new Date().toISOString();
  const id = typeof input.id === 'string' && input.id ? input.id : newId();
  const existing = (await table.get(id)) as (EntityMap[K] & { isArchived?: boolean }) | undefined;

  const baseVersion = existing ? Number(existing.version ?? 1) : 0;
  const merged = {
    ...(existing ?? {}),
    ...input,
    id,
    userId,
    deletedAt: null,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    version: existing ? existing.version : 1,
  } as EntityMap[K];

  await table.put(merged);

  // Coalesce pending queue item if one exists for this entity
  const pendingExisting = await dexieDb.syncQueue
    .where('entityId')
    .equals(id)
    .filter((q) => q.userId === userId && q.entityType === entityType && (q.status === 'pending' || q.status === 'failed'))
    .first();

  if (pendingExisting) {
    await dexieDb.syncQueue.update(pendingExisting.id, {
      operation: 'upsert',
      payload: merged as unknown as Record<string, unknown>,
      clientUpdatedAt: now,
      status: 'pending',
      nextRetryAt: 0,
      lastError: null,
      idempotencyKey: newId(),
    });
  } else {
    await dexieDb.syncQueue.put({
      id: newId(),
      userId,
      entityType,
      entityId: id,
      operation: 'upsert',
      payload: merged as unknown as Record<string, unknown>,
      baseVersion,
      idempotencyKey: newId(),
      attempts: 0,
      nextRetryAt: 0,
      lastError: null,
      status: 'pending',
      clientUpdatedAt: now,
      createdAt: now,
    });
  }

  let action: ActivityAction = existing ? 'update' : 'create';
  if (existing && 'isArchived' in merged) {
    const wasArch = Boolean(existing.isArchived);
    const nowArch = Boolean((merged as { isArchived?: boolean }).isArchived);
    if (!wasArch && nowArch) action = 'archive';
    else if (wasArch && !nowArch) action = 'restore';
  }

  const label = String(
    (merged as { title?: string; name?: string; category?: string }).title ||
      (merged as { name?: string }).name ||
      (merged as { category?: string }).category ||
      id,
  );
  await recordLocalActivity(dexieDb, {
    userId,
    entityType,
    entityId: id,
    action,
    summary: `${action === 'create' ? 'Created' : action === 'archive' ? 'Archived' : action === 'restore' ? 'Restored' : 'Updated'} ${entityType}: ${label}`,
  });

  notifySyncListeners();
  if (dexieDb === db && typeof window !== 'undefined' && navigator.onLine) {
    void runSync(userId, dexieDb);
  }
  return merged;
}

export async function localDelete<K extends SyncableEntityType>(
  userId: string,
  entityType: K,
  entityId: string,
  dexieDb: MyLifeDexieDB = db,
): Promise<void> {
  const table = dexieDb.getEntityTable(entityType);
  const existing = (await table.get(entityId)) as EntityMap[K] | undefined;
  if (!existing || existing.userId !== userId) return;

  const now = new Date().toISOString();
  const baseVersion = Number(existing.version ?? 1);
  await table.put({
    ...existing,
    deletedAt: now,
    updatedAt: now,
  });

  const pendingExisting = await dexieDb.syncQueue
    .where('entityId')
    .equals(entityId)
    .filter((q) => q.userId === userId && q.entityType === entityType && (q.status === 'pending' || q.status === 'failed'))
    .first();

  if (pendingExisting && pendingExisting.baseVersion === 0) {
    // Created offline and deleted before ever reaching server -> remove queue item cleanly
    await dexieDb.syncQueue.delete(pendingExisting.id);
  } else if (pendingExisting) {
    await dexieDb.syncQueue.update(pendingExisting.id, {
      operation: 'delete',
      payload: undefined,
      clientUpdatedAt: now,
      status: 'pending',
      nextRetryAt: 0,
      lastError: null,
      idempotencyKey: newId(),
    });
  } else {
    await dexieDb.syncQueue.put({
      id: newId(),
      userId,
      entityType,
      entityId,
      operation: 'delete',
      baseVersion,
      idempotencyKey: newId(),
      attempts: 0,
      nextRetryAt: 0,
      lastError: null,
      status: 'pending',
      clientUpdatedAt: now,
      createdAt: now,
    });
  }

  const label = String(
    (existing as unknown as { title?: string; name?: string }).title ||
      (existing as unknown as { name?: string }).name ||
      entityId,
  );
  await recordLocalActivity(dexieDb, {
    userId,
    entityType,
    entityId,
    action: 'delete',
    summary: `Deleted ${entityType}: ${label}`,
  });

  notifySyncListeners();
  if (dexieDb === db && typeof window !== 'undefined' && navigator.onLine) {
    void runSync(userId, dexieDb);
  }
}

export async function runSync(
  userId: string,
  dexieDb: MyLifeDexieDB = db,
  options: { forceRetry?: boolean; api?: typeof syncApi } = {},
): Promise<SyncRunSummary> {
  if (activeSyncPromise && !options.forceRetry && !options.api) {
    return activeSyncPromise;
  }

  const run = (async (): Promise<SyncRunSummary> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { pushed: 0, conflicts: 0, pulled: 0, failed: 0, offline: true };
    }

    const api = options.api ?? syncApi;
    const nowMs = Date.now();
    let pushed = 0;
    let conflicts = 0;
    let pulled = 0;
    let failed = 0;

    try {
      const queueItems = await dexieDb.syncQueue
        .where('userId')
        .equals(userId)
        .filter((item) => {
          if (item.status === 'conflict') return false;
          if (options.forceRetry) return item.status === 'pending' || item.status === 'failed';
          return (item.status === 'pending' || item.status === 'failed') && item.nextRetryAt <= nowMs;
        })
        .sortBy('createdAt');

      if (queueItems.length > 0) {
        const batch = queueItems.slice(0, 50);
        const batchMap = new Map<string, SyncQueueItem>();
        for (const item of batch) {
          batchMap.set(item.idempotencyKey, item);
          await dexieDb.syncQueue.update(item.id, { status: 'in_flight' });
        }

        const pushRes = await api.push(
          batch.map((item) => ({
            idempotencyKey: item.idempotencyKey,
            entityType: item.entityType,
            entityId: item.entityId,
            operation: item.operation,
            baseVersion: item.baseVersion,
            clientUpdatedAt: item.clientUpdatedAt,
            payload: item.payload,
          })),
        );

        for (const result of pushRes.results) {
          const queueItem = batchMap.get(result.idempotencyKey);
          if (!queueItem) continue;

          if (result.status === 'applied') {
            if (result.record) {
              await dexieDb.getEntityTable(result.entityType).put(result.record);
            }
            await dexieDb.syncQueue.delete(queueItem.id);
            pushed++;
          } else if (result.status === 'conflict' && result.serverRecord) {
            await dexieDb.syncQueue.update(queueItem.id, {
              status: 'conflict',
              lastError: result.reason || 'Version conflict',
            });
            await dexieDb.syncConflicts.put({
              id: newId(),
              userId,
              entityType: result.entityType,
              entityId: result.entityId,
              localPayload: queueItem.payload ?? {},
              serverRecord: result.serverRecord,
              queueItemId: queueItem.id,
              createdAt: new Date().toISOString(),
            });
            conflicts++;
          } else {
            const attempts = queueItem.attempts + 1;
            const backoff = Math.min(300_000, 2000 * 2 ** attempts);
            await dexieDb.syncQueue.update(queueItem.id, {
              status: 'failed',
              attempts,
              nextRetryAt: Date.now() + backoff,
              lastError: result.reason || 'Sync rejected',
            });
            failed++;
          }
        }
      }

      // Pull changes from server
      const meta = await dexieDb.syncMeta.get(userId);
      const pullRes = await api.pull(meta?.lastPulledAt ?? undefined);

      // Don't overwrite locally queued dirty entities
      const remainingDirty = await dexieDb.syncQueue.where('userId').equals(userId).toArray();
      const dirtyKeys = new Set(remainingDirty.map((q) => `${q.entityType}:${q.entityId}`));

      for (const entityType of SYNCABLE_ENTITY_TYPES) {
        const rows = pullRes.changes[entityType] ?? [];
        if (rows.length === 0) continue;
        const table = dexieDb.getEntityTable(entityType);
        const safeRows = rows.filter((r) => !dirtyKeys.has(`${entityType}:${r.id}`));
        if (safeRows.length > 0) {
          await table.bulkPut(safeRows);
          pulled += safeRows.length;
        }
      }

      await dexieDb.syncMeta.put({
        userId,
        lastPulledAt: pullRes.serverTime,
        lastSyncedAt: new Date().toISOString(),
        lastError: null,
      });
    } catch (err) {
      // Mark any stuck in_flight items as failed with retry backoff
      const inFlight = await dexieDb.syncQueue
        .where('userId')
        .equals(userId)
        .filter((i) => i.status === 'in_flight')
        .toArray();
      const message = err instanceof Error ? err.message : 'Network sync error';
      for (const item of inFlight) {
        const attempts = item.attempts + 1;
        await dexieDb.syncQueue.update(item.id, {
          status: 'failed',
          attempts,
          nextRetryAt: Date.now() + Math.min(300_000, 2000 * 2 ** attempts),
          lastError: message,
        });
        failed++;
      }

      const meta = await dexieDb.syncMeta.get(userId);
      await dexieDb.syncMeta.put({
        userId,
        lastPulledAt: meta?.lastPulledAt ?? null,
        lastSyncedAt: meta?.lastSyncedAt ?? null,
        lastError: message,
      });
    } finally {
      notifySyncListeners();
      activeSyncPromise = null;
    }

    return { pushed, conflicts, pulled, failed, offline: false };
  })();

  activeSyncPromise = run;
  return run;
}

export async function resolveSyncConflict(
  userId: string,
  conflictId: string,
  choice: 'local' | 'server',
  dexieDb: MyLifeDexieDB = db,
  api: typeof syncApi = syncApi,
): Promise<void> {
  const conflict = await dexieDb.syncConflicts.get(conflictId);
  if (!conflict || conflict.userId !== userId) return;

  if (choice === 'server') {
    await dexieDb.getEntityTable(conflict.entityType).put(conflict.serverRecord);
    await dexieDb.syncQueue.delete(conflict.queueItemId);
    await dexieDb.syncConflicts.delete(conflictId);
  } else {
    const queueItem = await dexieDb.syncQueue.get(conflict.queueItemId);
    const pushRes = await api.push([
      {
        idempotencyKey: newId(),
        entityType: conflict.entityType,
        entityId: conflict.entityId,
        operation: queueItem?.operation ?? 'upsert',
        baseVersion: Number(conflict.serverRecord.version ?? 1),
        clientUpdatedAt: new Date().toISOString(),
        forceOverwrite: true,
        payload: conflict.localPayload,
      },
    ]);
    const res = pushRes.results[0];
    if (res?.status === 'applied' && res.record) {
      await dexieDb.getEntityTable(conflict.entityType).put(res.record);
      if (queueItem) await dexieDb.syncQueue.delete(queueItem.id);
      await dexieDb.syncConflicts.delete(conflictId);
    }
  }
  notifySyncListeners();
}

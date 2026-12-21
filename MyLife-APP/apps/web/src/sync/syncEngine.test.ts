import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MyLifeDexieDB } from '../db/dexie';
import { localDelete, localUpsert, resolveSyncConflict, runSync } from './syncEngine';

describe('Offline-First Dexie SyncEngine', () => {
  let testDb: MyLifeDexieDB;
  const userId = '11111111-1111-4111-8111-111111111111';

  beforeEach(async () => {
    testDb = new MyLifeDexieDB(`TestMyLife_${Math.random()}`);
    await testDb.open();
  });

  it('creates, updates, and coalesces offline mutations in IndexedDB syncQueue', async () => {
    const created = await localUpsert(
      userId,
      'tasks',
      {
        title: 'Offline Task 1',
        description: 'Initial',
        status: 'todo',
        priority: 'high',
        tags: [],
        isArchived: false,
      },
      testDb,
    );

    const updated = await localUpsert(
      userId,
      'tasks',
      {
        ...created,
        title: 'Offline Task 1 Edited',
        status: 'in_progress',
      },
      testDb,
    );

    const stored = await testDb.tasks.get(created.id);
    expect(stored?.title).toBe('Offline Task 1 Edited');
    expect(updated.id).toBe(created.id);

    // Coalesced into single pending queue item
    const queue = await testDb.syncQueue.where('userId').equals(userId).toArray();
    expect(queue.length).toBe(1);
    expect(queue[0].baseVersion).toBe(0);
    expect(queue[0].payload?.title).toBe('Offline Task 1 Edited');
  });

  it('removes unsynced offline item cleanly if deleted before ever syncing', async () => {
    const note = await localUpsert(
      userId,
      'notes',
      { title: 'Temp Note', content: 'Draft', tags: [], isPinned: false, color: 'default', isArchived: false },
      testDb,
    );

    await localDelete(userId, 'notes', note.id, testDb);

    const queue = await testDb.syncQueue.where('userId').equals(userId).toArray();
    expect(queue.length).toBe(0);
    const stored = await testDb.notes.get(note.id);
    expect(stored?.deletedAt).toBeTruthy();
  });

  it('handles push, retry backoff on failure, conflict recording, and resolution', async () => {
    const task = await localUpsert(
      userId,
      'tasks',
      { title: 'Sync Task', description: '', status: 'todo', priority: 'medium', tags: [], isArchived: false },
      testDb,
    );

    // Simulate network failure -> exponential backoff scheduled
    const failSummary = await runSync(userId, testDb, {
      api: {
        push: async () => {
          throw new Error('Network down');
        },
        pull: async () => ({ serverTime: new Date().toISOString(), changes: {} as any }),
      },
    });
    expect(failSummary.failed).toBe(1);
    const failedQueue = await testDb.syncQueue.where('userId').equals(userId).toArray();
    expect(failedQueue[0].status).toBe('failed');
    expect(failedQueue[0].attempts).toBe(1);

    // Simulate conflict from server
    const conflictSummary = await runSync(userId, testDb, {
      forceRetry: true,
      api: {
        push: async (mutations: any[]) => ({
          serverTime: new Date().toISOString(),
          results: [
            {
              idempotencyKey: mutations[0].idempotencyKey,
              entityType: 'tasks',
              entityId: task.id,
              status: 'conflict',
              serverRecord: { ...task, title: 'Server Version', version: 2 },
              reason: 'Conflict',
            },
          ],
        }),
        pull: async () => ({ serverTime: new Date().toISOString(), changes: {} as any }),
      },
    });
    expect(conflictSummary.conflicts).toBe(1);

    const conflicts = await testDb.syncConflicts.where('userId').equals(userId).toArray();
    expect(conflicts.length).toBe(1);

    // Resolve by keeping server record
    await resolveSyncConflict(userId, conflicts[0].id, 'server', testDb);
    const resolvedTask = await testDb.tasks.get(task.id);
    expect(resolvedTask?.title).toBe('Server Version');
    expect(resolvedTask?.version).toBe(2);
    expect((await testDb.syncConflicts.count())).toBe(0);
  });
});

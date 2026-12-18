import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from './app.js';
import { createDatabase, setTestDb } from './db/index.js';

describe('MyLife Backend API Integration Tests', () => {
  let closeDb: () => Promise<void>;
  const app = createApp();

  let userAToken = '';
  let userARefresh = '';
  let userAId = '';
  let userBToken = '';

  before(async () => {
    process.env.NODE_ENV = 'test';
    const created = createDatabase('memory://');
    await created.migrateDb();
    setTestDb(created.db, created.driver);
    closeDb = created.close;
  });

  after(async () => {
    if (closeDb) await closeDb();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.service, 'mylife-api');
  });

  it('registers User A and User B with hashed passwords and rejects duplicate email', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Alice Organizer',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(resA.status, 201);
    assert.ok(resA.body.accessToken);
    assert.ok(resA.body.refreshToken);
    assert.equal(resA.body.user.email, 'alice@example.com');
    assert.equal(resA.body.user.passwordHash, undefined);
    userAToken = resA.body.accessToken;
    userARefresh = resA.body.refreshToken;
    userAId = resA.body.user.id;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Bob User',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    assert.equal(resB.status, 201);
    userBToken = resB.body.accessToken;
  });

  it('logs in, refreshes tokens, and rejects unauthenticated requests', async () => {
    const unauth = await request(app).get('/api/entities/tasks');
    assert.equal(unauth.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.accessToken);

    const refreshRes = await request(app).post('/api/auth/refresh').send({
      refreshToken: userARefresh,
    });
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.body.accessToken);
    userAToken = refreshRes.body.accessToken;
  });

  it('isolates data by user_id across CRUD and sync endpoints', async () => {
    const taskId = crypto.randomUUID();
    const createRes = await request(app)
      .post('/api/entities/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        id: taskId,
        title: 'Alice Private Task',
        priority: 'high',
        status: 'todo',
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.item.userId, userAId);

    // Bob cannot read Alice's task
    const bobGet = await request(app)
      .get(`/api/entities/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(bobGet.status, 404);

    // Bob cannot overwrite Alice's task via sync
    const bobSync = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: crypto.randomUUID(),
            entityType: 'tasks',
            entityId: taskId,
            operation: 'upsert',
            baseVersion: 1,
            clientUpdatedAt: new Date().toISOString(),
            payload: { title: 'Hacked Task' },
          },
        ],
      });
    assert.equal(bobSync.status, 200);
    assert.equal(bobSync.body.results[0].status, 'rejected');
  });

  it('handles sync push idempotency, conflict detection, forceOverwrite, pull, and tombstones', async () => {
    const noteId = crypto.randomUUID();
    const idem1 = crypto.randomUUID();
    const now1 = new Date().toISOString();

    // Create note via sync push
    const push1 = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: idem1,
            entityType: 'notes',
            entityId: noteId,
            operation: 'upsert',
            baseVersion: 0,
            clientUpdatedAt: now1,
            payload: { title: 'Offline Note v1', content: 'Initial draft', tags: ['work'] },
          },
        ],
      });
    assert.equal(push1.status, 200);
    assert.equal(push1.body.results[0].status, 'applied');
    assert.equal(push1.body.results[0].record.version, 1);

    // Idempotent retry does not increment version or fail
    const retry1 = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: idem1,
            entityType: 'notes',
            entityId: noteId,
            operation: 'upsert',
            baseVersion: 0,
            clientUpdatedAt: now1,
            payload: { title: 'Offline Note v1', content: 'Initial draft' },
          },
        ],
      });
    assert.equal(retry1.body.results[0].status, 'applied');
    assert.equal(retry1.body.results[0].record.version, 1);

    // Update from device A to version 2
    const futureTime = new Date(Date.now() + 5000).toISOString();
    const push2 = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: crypto.randomUUID(),
            entityType: 'notes',
            entityId: noteId,
            operation: 'upsert',
            baseVersion: 1,
            clientUpdatedAt: futureTime,
            payload: { title: 'Offline Note v2', content: 'Updated by Device A' },
          },
        ],
      });
    assert.equal(push2.body.results[0].status, 'applied');
    assert.equal(push2.body.results[0].record.version, 2);

    // Stale offline device B tries to push with baseVersion=1 and older timestamp -> conflict!
    const olderTime = new Date(Date.now() - 10000).toISOString();
    const conflictPush = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: crypto.randomUUID(),
            entityType: 'notes',
            entityId: noteId,
            operation: 'upsert',
            baseVersion: 1,
            clientUpdatedAt: olderTime,
            payload: { title: 'Stale Device B Note', content: 'Conflicting edit' },
          },
        ],
      });
    assert.equal(conflictPush.body.results[0].status, 'conflict');
    assert.equal(conflictPush.body.results[0].serverRecord.version, 2);

    // Resolve with forceOverwrite
    const resolvePush = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: crypto.randomUUID(),
            entityType: 'notes',
            entityId: noteId,
            operation: 'upsert',
            baseVersion: 1,
            clientUpdatedAt: olderTime,
            forceOverwrite: true,
            payload: { title: 'Resolved Note v3', content: 'Force kept' },
          },
        ],
      });
    assert.equal(resolvePush.body.results[0].status, 'applied');
    assert.equal(resolvePush.body.results[0].record.version, 3);

    // Delete via sync creates tombstone
    const delPush = await request(app)
      .post('/api/sync/push')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        mutations: [
          {
            idempotencyKey: crypto.randomUUID(),
            entityType: 'notes',
            entityId: noteId,
            operation: 'delete',
            baseVersion: 3,
            clientUpdatedAt: new Date(Date.now() + 10000).toISOString(),
          },
        ],
      });
    assert.equal(delPush.body.results[0].status, 'applied');
    assert.ok(delPush.body.results[0].record.deletedAt);

    // Pull returns tombstone so other devices remove it
    const pullRes = await request(app).get('/api/sync/pull').set('Authorization', `Bearer ${userAToken}`);
    assert.equal(pullRes.status, 200);
    const pulledNote = pullRes.body.changes.notes.find((n: { id: string }) => n.id === noteId);
    assert.ok(pulledNote);
    assert.ok(pulledNote.deletedAt);
  });

  it('supports activity logs, global search, and JSON backup export/restore', async () => {
    const projectId = crypto.randomUUID();
    await request(app)
      .post('/api/entities/projects')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ id: projectId, name: 'Neon Cloud Migration', description: 'Move database to Neon' });

    const searchRes = await request(app)
      .get('/api/search?q=Neon')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.results.some((r: { id: string }) => r.id === projectId));

    const activityRes = await request(app).get('/api/activity').set('Authorization', `Bearer ${userAToken}`);
    assert.equal(activityRes.status, 200);
    assert.ok(activityRes.body.items.length > 0);

    const exportRes = await request(app).get('/api/backup/export').set('Authorization', `Bearer ${userAToken}`);
    assert.equal(exportRes.status, 200);
    assert.equal(exportRes.body.app, 'MyLife');
    assert.ok(exportRes.body.checksum);

    const restoreRes = await request(app)
      .post('/api/backup/restore')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        version: 1,
        exportedAt: exportRes.body.exportedAt,
        data: exportRes.body.data,
      });
    assert.equal(restoreRes.status, 200);
    assert.ok(restoreRes.body.restoredCount >= 1);
  });

  it('provides isolated read-only SQL Editor schema and query execution', async () => {
    const schemaRes = await request(app).get('/api/sql/schema').set('Authorization', `Bearer ${userAToken}`);
    assert.equal(schemaRes.status, 200);
    assert.ok(Array.isArray(schemaRes.body.tables));
    assert.ok(schemaRes.body.tables.some((t: { tableName: string }) => t.tableName === 'tasks'));

    // Read-only SELECT returns only User A's rows and redacts password_hash
    const execRes = await request(app)
      .post('/api/sql/execute')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ query: 'SELECT email, password_hash FROM users;' });
    assert.equal(execRes.status, 200);
    assert.equal(execRes.body.rows.length, 1);
    assert.equal(execRes.body.rows[0].email, 'alice@example.com');
    assert.equal(execRes.body.rows[0].password_hash, '***REDACTED***');

    // Join query across user's own tables works
    const joinRes = await request(app)
      .post('/api/sql/execute')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ query: 'SELECT title, priority, status FROM tasks WHERE deleted_at IS NULL;' });
    assert.equal(joinRes.status, 200);
    assert.ok(joinRes.body.rows.some((r: { title: string }) => r.title === 'Alice Private Task'));

    // Mutating SQL is rejected
    const writeAttempt = await request(app)
      .post('/api/sql/execute')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ query: 'DELETE FROM tasks;' });
    assert.equal(writeAttempt.status, 400);
  });
});

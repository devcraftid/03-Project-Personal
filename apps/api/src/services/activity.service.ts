import type { ActivityAction, EntityType } from '@mylife/shared';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { activityLogs } from '../db/schema.js';

export async function logActivity(params: {
  userId: string;
  entityType: EntityType;
  entityId: string;
  action: ActivityAction;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  const db = getDb();
  await db.insert(activityLogs).values({
    userId: params.userId,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    summary: params.summary,
    metadata: params.metadata ?? {},
  });
}

export async function listUserActivity(userId: string, limit = 100) {
  const db = getDb();
  return db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.userId, userId))
    .orderBy(desc(activityLogs.createdAt))
    .limit(Math.min(limit, 500));
}

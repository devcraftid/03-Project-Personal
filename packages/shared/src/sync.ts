import type { EntityMap, SyncableEntityType } from './types.js';

export interface SyncMutationInput {
  idempotencyKey: string;
  entityType: SyncableEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  baseVersion: number;
  clientUpdatedAt: string;
  forceOverwrite?: boolean;
  payload?: Record<string, unknown>;
}

export interface SyncMutationResult {
  idempotencyKey: string;
  entityType: SyncableEntityType;
  entityId: string;
  status: 'applied' | 'conflict' | 'rejected';
  record?: Record<string, unknown>;
  serverRecord?: Record<string, unknown>;
  reason?: string;
}

export interface SyncPushResponse {
  serverTime: string;
  results: SyncMutationResult[];
}

export interface SyncPullResponse {
  serverTime: string;
  changes: {
    [K in SyncableEntityType]: EntityMap[K][];
  };
}

export interface BackupBundle {
  version: 1;
  app: 'MyLife';
  exportedAt: string;
  user: {
    email: string;
    name: string;
    currency: string;
    timezone: string;
  };
  checksum: string;
  data: {
    [K in SyncableEntityType]: EntityMap[K][];
  };
}

export function hasVersionConflict(params: {
  serverVersion: number;
  serverUpdatedAt: string;
  baseVersion: number;
  clientUpdatedAt: string;
  forceOverwrite?: boolean;
}): boolean {
  if (params.forceOverwrite) return false;
  if (params.serverVersion <= params.baseVersion) return false;
  // Server has a newer version than the client's baseVersion.
  // If server timestamp is strictly newer than client's mutation timestamp, flag conflict.
  const serverTs = Date.parse(params.serverUpdatedAt);
  const clientTs = Date.parse(params.clientUpdatedAt);
  return Number.isFinite(serverTs) && Number.isFinite(clientTs) ? serverTs > clientTs : true;
}

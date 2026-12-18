import { z } from 'zod';
import { SYNCABLE_ENTITY_TYPES } from './types.js';

export const uuidSchema = z.string().uuid();
export const isoDateTimeSchema = z.string().datetime({ offset: true }).or(z.string().min(10));
export const nullableIsoDateTimeSchema = isoDateTimeSchema.nullable().optional();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase().max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  timezone: z.string().trim().min(1).max(64).optional().default('Asia/Jakarta'),
  currency: z.string().trim().min(3).max(8).optional().default('IDR'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  currency: z.string().trim().min(3).max(8).optional(),
  theme: z.enum(['system', 'light', 'dark']).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  settings: z
    .object({
      notificationsEnabled: z.boolean().optional(),
      soundEnabled: z.boolean().optional(),
      defaultReminderMinutes: z.number().int().min(0).max(10080).optional(),
      weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
      compactMode: z.boolean().optional(),
      autoSyncIntervalSec: z.number().int().min(10).max(3600).optional(),
      conflictStrategy: z.enum(['ask', 'client_wins', 'server_wins']).optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const baseSyncFields = {
  id: uuidSchema.optional(),
  version: z.number().int().min(1).optional(),
  isArchived: z.boolean().optional().default(false),
  createdAt: isoDateTimeSchema.optional(),
  updatedAt: isoDateTimeSchema.optional(),
  deletedAt: isoDateTimeSchema.nullable().optional().default(null),
};

export const projectInputSchema = z.object({
  ...baseSyncFields,
  name: z.string().trim().min(1).max(150),
  description: z.string().max(4000).optional().default(''),
  color: z.string().trim().min(3).max(32).optional().default('#6366f1'),
  status: z.enum(['active', 'paused', 'completed', 'archived']).optional().default('active'),
  deadline: nullableIsoDateTimeSchema.default(null),
  progress: z.number().int().min(0).max(100).optional().default(0),
});

export const goalInputSchema = z.object({
  ...baseSyncFields,
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional().default(''),
  category: z.string().trim().max(64).optional().default('Personal'),
  targetValue: z.number().finite().min(0).optional().default(100),
  currentValue: z.number().finite().min(0).optional().default(0),
  unit: z.string().trim().max(32).optional().default('%'),
  deadline: nullableIsoDateTimeSchema.default(null),
  status: z.enum(['active', 'completed', 'paused', 'archived']).optional().default('active'),
});

export const habitInputSchema = z.object({
  ...baseSyncFields,
  goalId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(150),
  frequency: z.enum(['daily', 'weekly', 'custom']).optional().default('daily'),
  targetCount: z.number().int().min(1).max(100).optional().default(1),
  streakCurrent: z.number().int().min(0).optional().default(0),
  streakBest: z.number().int().min(0).optional().default(0),
  color: z.string().trim().max(32).optional().default('#10b981'),
});

export const habitLogInputSchema = z.object({
  id: uuidSchema.optional(),
  version: z.number().int().min(1).optional(),
  createdAt: isoDateTimeSchema.optional(),
  updatedAt: isoDateTimeSchema.optional(),
  deletedAt: isoDateTimeSchema.nullable().optional().default(null),
  habitId: uuidSchema,
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  count: z.number().int().min(0).max(1000).optional().default(1),
  note: z.string().max(500).optional().default(''),
});

export const taskInputSchema = z.object({
  ...baseSyncFields,
  projectId: uuidSchema.nullable().optional().default(null),
  goalId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(8000).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  dueDate: nullableIsoDateTimeSchema.default(null),
  completedAt: nullableIsoDateTimeSchema.default(null),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
});

export const calendarEventInputSchema = z.object({
  ...baseSyncFields,
  taskId: uuidSchema.nullable().optional().default(null),
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional().default(''),
  location: z.string().max(255).optional().default(''),
  startAt: isoDateTimeSchema,
  endAt: isoDateTimeSchema,
  allDay: z.boolean().optional().default(false),
  category: z.string().trim().max(64).optional().default('General'),
  color: z.string().trim().max(32).optional().default('#3b82f6'),
  recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']).optional().default('none'),
});

export const noteInputSchema = z.object({
  ...baseSyncFields,
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  content: z.string().max(100000).optional().default(''),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
  isPinned: z.boolean().optional().default(false),
  color: z.string().trim().max(32).optional().default('default'),
});

export const reminderInputSchema = z.object({
  ...baseSyncFields,
  entityType: z.enum(['task', 'event', 'followup', 'finance', 'general']).optional().default('general'),
  entityId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  message: z.string().max(1000).optional().default(''),
  remindAt: isoDateTimeSchema,
  repeat: z.enum(['none', 'daily', 'weekly', 'monthly']).optional().default('none'),
  status: z.enum(['pending', 'triggered', 'snoozed', 'dismissed', 'completed']).optional().default('pending'),
  snoozedUntil: nullableIsoDateTimeSchema.default(null),
});

export const financeAccountInputSchema = z.object({
  ...baseSyncFields,
  name: z.string().trim().min(1).max(100),
  type: z.enum(['cash', 'bank', 'ewallet', 'credit', 'investment']).optional().default('bank'),
  balance: z.number().finite().optional().default(0),
  currency: z.string().trim().min(3).max(8).optional().default('IDR'),
  color: z.string().trim().max(32).optional().default('#0ea5e9'),
});

export const financeTransactionInputSchema = z.object({
  ...baseSyncFields,
  accountId: uuidSchema,
  projectId: uuidSchema.nullable().optional().default(null),
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.number().finite().positive('Amount must be greater than 0'),
  category: z.string().trim().min(1).max(80),
  description: z.string().max(1000).optional().default(''),
  transactionDate: isoDateTimeSchema,
});

export const financeBudgetInputSchema = z.object({
  ...baseSyncFields,
  category: z.string().trim().min(1).max(80),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Expected YYYY-MM'),
  limitAmount: z.number().finite().positive(),
});

export const documentInputSchema = z.object({
  ...baseSyncFields,
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().max(64).optional().default('General'),
  fileName: z.string().trim().max(255).optional().default(''),
  mimeType: z.string().trim().max(120).optional().default('text/plain'),
  fileSize: z.number().int().min(0).max(5 * 1024 * 1024).optional().default(0),
  externalUrl: z.string().url().nullable().optional().default(null),
  contentData: z.string().max(7.5 * 1024 * 1024).nullable().optional().default(null),
  notes: z.string().max(4000).optional().default(''),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
});

export const waitingItemInputSchema = z.object({
  ...baseSyncFields,
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  waitingFor: z.string().trim().min(1).max(150),
  contactInfo: z.string().max(255).optional().default(''),
  requestedAt: isoDateTimeSchema,
  expectedAt: nullableIsoDateTimeSchema.default(null),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  status: z.enum(['waiting', 'received', 'escalated', 'cancelled']).optional().default('waiting'),
  notes: z.string().max(4000).optional().default(''),
});

export const followUpInputSchema = z.object({
  ...baseSyncFields,
  waitingItemId: uuidSchema.nullable().optional().default(null),
  projectId: uuidSchema.nullable().optional().default(null),
  title: z.string().trim().min(1).max(200),
  contactName: z.string().trim().min(1).max(150),
  channel: z.enum(['email', 'whatsapp', 'call', 'meeting', 'other']).optional().default('email'),
  dueAt: isoDateTimeSchema,
  status: z.enum(['pending', 'sent', 'completed', 'snoozed']).optional().default('pending'),
  notes: z.string().max(4000).optional().default(''),
  lastFollowedUpAt: nullableIsoDateTimeSchema.default(null),
});

export const entitySchemas = {
  projects: projectInputSchema,
  goals: goalInputSchema,
  habits: habitInputSchema,
  habitLogs: habitLogInputSchema,
  tasks: taskInputSchema,
  calendarEvents: calendarEventInputSchema,
  notes: noteInputSchema,
  reminders: reminderInputSchema,
  financeAccounts: financeAccountInputSchema,
  financeTransactions: financeTransactionInputSchema,
  financeBudgets: financeBudgetInputSchema,
  documents: documentInputSchema,
  waitingItems: waitingItemInputSchema,
  followUps: followUpInputSchema,
} as const;

export const syncMutationSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  entityType: z.enum(SYNCABLE_ENTITY_TYPES),
  entityId: uuidSchema,
  operation: z.enum(['upsert', 'delete']),
  baseVersion: z.number().int().min(0),
  clientUpdatedAt: isoDateTimeSchema,
  forceOverwrite: z.boolean().optional().default(false),
  payload: z.record(z.unknown()).optional(),
});

export const syncPushRequestSchema = z.object({
  mutations: z.array(syncMutationSchema).max(200),
});

export const syncPullQuerySchema = z.object({
  since: isoDateTimeSchema.optional(),
});

export const backupRestoreSchema = z.object({
  version: z.literal(1),
  exportedAt: isoDateTimeSchema,
  data: z.record(z.enum(SYNCABLE_ENTITY_TYPES), z.array(z.record(z.unknown()))),
});

export const sqlExecuteSchema = z.object({
  query: z.string().trim().min(1, 'SQL query cannot be empty').max(20000, 'SQL query too long'),
});

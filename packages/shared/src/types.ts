export const SYNCABLE_ENTITY_TYPES = [
  'projects',
  'goals',
  'habits',
  'habitLogs',
  'tasks',
  'calendarEvents',
  'notes',
  'reminders',
  'financeAccounts',
  'financeTransactions',
  'financeBudgets',
  'documents',
  'waitingItems',
  'followUps',
] as const;

export type SyncableEntityType = (typeof SYNCABLE_ENTITY_TYPES)[number];

export type EntityType = SyncableEntityType | 'activityLogs' | 'user' | 'backup';

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';
export type HabitFrequency = 'daily' | 'weekly' | 'custom';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly';
export type ReminderStatus = 'pending' | 'triggered' | 'snoozed' | 'dismissed' | 'completed';
export type ReminderEntityType = 'task' | 'event' | 'followup' | 'finance' | 'general';
export type FinanceAccountType = 'cash' | 'bank' | 'ewallet' | 'credit' | 'investment';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type WaitingStatus = 'waiting' | 'received' | 'escalated' | 'cancelled';
export type FollowUpChannel = 'email' | 'whatsapp' | 'call' | 'meeting' | 'other';
export type FollowUpStatus = 'pending' | 'sent' | 'completed' | 'snoozed';
export type ActivityAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'archive'
  | 'restore'
  | 'sync'
  | 'export'
  | 'backup';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface UserSettings {
  notificationsEnabled?: boolean;
  soundEnabled?: boolean;
  defaultReminderMinutes?: number;
  weekStartsOn?: 0 | 1;
  compactMode?: boolean;
  autoSyncIntervalSec?: number;
  conflictStrategy?: 'ask' | 'client_wins' | 'server_wins';
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  timezone: string;
  currency: string;
  theme: ThemeMode;
  settings: UserSettings;
  createdAt: string;
  updatedAt: string;
}

export interface BaseSyncEntity {
  id: string;
  userId: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ArchivableSyncEntity extends BaseSyncEntity {
  isArchived: boolean;
}

export interface ProjectEntity extends ArchivableSyncEntity {
  name: string;
  description: string;
  color: string;
  status: ProjectStatus;
  deadline: string | null;
  progress: number;
}

export interface GoalEntity extends ArchivableSyncEntity {
  projectId: string | null;
  title: string;
  description: string;
  category: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string | null;
  status: GoalStatus;
}

export interface HabitEntity extends ArchivableSyncEntity {
  goalId: string | null;
  title: string;
  frequency: HabitFrequency;
  targetCount: number;
  streakCurrent: number;
  streakBest: number;
  color: string;
}

export interface HabitLogEntity extends BaseSyncEntity {
  habitId: string;
  logDate: string; // YYYY-MM-DD
  count: number;
  note: string;
}

export interface TaskEntity extends ArchivableSyncEntity {
  projectId: string | null;
  goalId: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: PriorityLevel;
  dueDate: string | null;
  completedAt: string | null;
  tags: string[];
}

export interface CalendarEventEntity extends ArchivableSyncEntity {
  taskId: string | null;
  projectId: string | null;
  title: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  category: string;
  color: string;
  recurrence: RecurrenceType;
}

export interface NoteEntity extends ArchivableSyncEntity {
  projectId: string | null;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  color: string;
}

export interface ReminderEntity extends ArchivableSyncEntity {
  entityType: ReminderEntityType;
  entityId: string | null;
  title: string;
  message: string;
  remindAt: string;
  repeat: RecurrenceType;
  status: ReminderStatus;
  snoozedUntil: string | null;
}

export interface FinanceAccountEntity extends ArchivableSyncEntity {
  name: string;
  type: FinanceAccountType;
  balance: number;
  currency: string;
  color: string;
}

export interface FinanceTransactionEntity extends ArchivableSyncEntity {
  accountId: string;
  projectId: string | null;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  transactionDate: string;
}

export interface FinanceBudgetEntity extends ArchivableSyncEntity {
  category: string;
  month: string; // YYYY-MM
  limitAmount: number;
}

export interface DocumentEntity extends ArchivableSyncEntity {
  projectId: string | null;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  externalUrl: string | null;
  contentData: string | null;
  notes: string;
  tags: string[];
}

export interface WaitingItemEntity extends ArchivableSyncEntity {
  projectId: string | null;
  title: string;
  waitingFor: string;
  contactInfo: string;
  requestedAt: string;
  expectedAt: string | null;
  priority: PriorityLevel;
  status: WaitingStatus;
  notes: string;
}

export interface FollowUpEntity extends ArchivableSyncEntity {
  waitingItemId: string | null;
  projectId: string | null;
  title: string;
  contactName: string;
  channel: FollowUpChannel;
  dueAt: string;
  status: FollowUpStatus;
  notes: string;
  lastFollowedUpAt: string | null;
}

export interface ActivityLogEntity {
  id: string;
  userId: string;
  entityType: EntityType;
  entityId: string;
  action: ActivityAction;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface EntityMap {
  projects: ProjectEntity;
  goals: GoalEntity;
  habits: HabitEntity;
  habitLogs: HabitLogEntity;
  tasks: TaskEntity;
  calendarEvents: CalendarEventEntity;
  notes: NoteEntity;
  reminders: ReminderEntity;
  financeAccounts: FinanceAccountEntity;
  financeTransactions: FinanceTransactionEntity;
  financeBudgets: FinanceBudgetEntity;
  documents: DocumentEntity;
  waitingItems: WaitingItemEntity;
  followUps: FollowUpEntity;
}

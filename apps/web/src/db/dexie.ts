import type {
  AcademicAdminRecordEntity,
  AcademicAdvisingEntity,
  AcademicAgendaEntity,
  AcademicAssignmentEntity,
  AcademicEnrollmentEntity,
  AcademicExamEntity,
  AcademicMaterialEntity,
  ActivityLogEntity,
  CalendarEventEntity,
  CourseEntity,
  CourseScheduleEntity,
  DocumentEntity,
  FinanceAccountEntity,
  FinanceBudgetEntity,
  FinanceBusinessRecordEntity,
  FinanceDebtEntity,
  FinanceSavingAssetEntity,
  FinanceTransactionEntity,
  FollowUpEntity,
  GoalEntity,
  HabitEntity,
  HabitLogEntity,
  NoteEntity,
  ProjectEntity,
  ReminderEntity,
  ScholarshipAchievementEntity,
  StudentProfileEntity,
  SyncableEntityType,
  TaskEntity,
  ThesisRecordEntity,
  WaitingItemEntity,
} from '@mylife/shared';
import Dexie, { type Table } from 'dexie';

export interface SyncQueueItem {
  id: string;
  userId: string;
  entityType: SyncableEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  payload?: Record<string, unknown>;
  baseVersion: number;
  idempotencyKey: string;
  attempts: number;
  nextRetryAt: number;
  lastError: string | null;
  status: 'pending' | 'in_flight' | 'failed' | 'conflict';
  clientUpdatedAt: string;
  createdAt: string;
}

export interface SyncConflictItem {
  id: string;
  userId: string;
  entityType: SyncableEntityType;
  entityId: string;
  localPayload: Record<string, unknown>;
  serverRecord: Record<string, unknown>;
  queueItemId: string;
  createdAt: string;
}

export interface SyncMetaRecord {
  userId: string;
  lastPulledAt: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export class MyLifeDexieDB extends Dexie {
  projects!: Table<ProjectEntity, string>;
  goals!: Table<GoalEntity, string>;
  habits!: Table<HabitEntity, string>;
  habitLogs!: Table<HabitLogEntity, string>;
  tasks!: Table<TaskEntity, string>;
  calendarEvents!: Table<CalendarEventEntity, string>;
  notes!: Table<NoteEntity, string>;
  reminders!: Table<ReminderEntity, string>;
  financeAccounts!: Table<FinanceAccountEntity, string>;
  financeTransactions!: Table<FinanceTransactionEntity, string>;
  financeBudgets!: Table<FinanceBudgetEntity, string>;
  documents!: Table<DocumentEntity, string>;
  waitingItems!: Table<WaitingItemEntity, string>;
  followUps!: Table<FollowUpEntity, string>;
  studentProfiles!: Table<StudentProfileEntity, string>;
  courses!: Table<CourseEntity, string>;
  courseSchedules!: Table<CourseScheduleEntity, string>;
  academicAssignments!: Table<AcademicAssignmentEntity, string>;
  academicExams!: Table<AcademicExamEntity, string>;
  academicAgendas!: Table<AcademicAgendaEntity, string>;
  academicEnrollments!: Table<AcademicEnrollmentEntity, string>;
  academicAdvisings!: Table<AcademicAdvisingEntity, string>;
  thesisRecords!: Table<ThesisRecordEntity, string>;
  scholarshipsAchievements!: Table<ScholarshipAchievementEntity, string>;
  academicMaterials!: Table<AcademicMaterialEntity, string>;
  academicAdminRecords!: Table<AcademicAdminRecordEntity, string>;
  financeSavingsAssets!: Table<FinanceSavingAssetEntity, string>;
  financeDebts!: Table<FinanceDebtEntity, string>;
  financeBusinessRecords!: Table<FinanceBusinessRecordEntity, string>;
  activityLogs!: Table<ActivityLogEntity, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  syncConflicts!: Table<SyncConflictItem, string>;
  syncMeta!: Table<SyncMetaRecord, string>;

  constructor(name = 'MyLifeOfflineDB') {
    super(name);
    const v1Stores = {
      projects: 'id, userId, status, isArchived, updatedAt, deletedAt',
      goals: 'id, userId, projectId, status, isArchived, updatedAt, deletedAt',
      habits: 'id, userId, goalId, isArchived, updatedAt, deletedAt',
      habitLogs: 'id, userId, habitId, logDate, updatedAt, deletedAt',
      tasks: 'id, userId, projectId, goalId, status, priority, dueDate, isArchived, updatedAt, deletedAt',
      calendarEvents: 'id, userId, taskId, projectId, startAt, endAt, isArchived, updatedAt, deletedAt',
      notes: 'id, userId, projectId, isPinned, isArchived, updatedAt, deletedAt',
      reminders: 'id, userId, status, remindAt, entityType, entityId, isArchived, updatedAt, deletedAt',
      financeAccounts: 'id, userId, type, isArchived, updatedAt, deletedAt',
      financeTransactions: 'id, userId, accountId, projectId, type, category, transactionDate, isArchived, updatedAt, deletedAt',
      financeBudgets: 'id, userId, month, category, isArchived, updatedAt, deletedAt',
      documents: 'id, userId, projectId, category, isArchived, updatedAt, deletedAt',
      waitingItems: 'id, userId, projectId, status, expectedAt, isArchived, updatedAt, deletedAt',
      followUps: 'id, userId, waitingItemId, projectId, status, dueAt, isArchived, updatedAt, deletedAt',
      activityLogs: 'id, userId, entityType, action, createdAt',
      syncQueue: 'id, userId, entityType, entityId, status, nextRetryAt, createdAt',
      syncConflicts: 'id, userId, entityType, entityId, createdAt',
      syncMeta: 'userId',
    };
    const v2Stores = {
      ...v1Stores,
      studentProfiles: 'id, userId, nim, activeSemester, isArchived, updatedAt, deletedAt',
      courses: 'id, userId, code, semester, status, isArchived, updatedAt, deletedAt',
      courseSchedules: 'id, userId, courseId, dayOfWeek, isArchived, updatedAt, deletedAt',
      academicAssignments: 'id, userId, courseId, status, dueAt, isArchived, updatedAt, deletedAt',
      academicExams: 'id, userId, courseId, examType, examDate, isArchived, updatedAt, deletedAt',
      academicAgendas: 'id, userId, category, semester, startDate, isArchived, updatedAt, deletedAt',
      academicEnrollments: 'id, userId, semester, krsStatus, isArchived, updatedAt, deletedAt',
      academicAdvisings: 'id, userId, advisingType, consultDate, status, isArchived, updatedAt, deletedAt',
      thesisRecords: 'id, userId, overallStatus, isArchived, updatedAt, deletedAt',
      scholarshipsAchievements: 'id, userId, entryKind, category, deadlineOrDate, isArchived, updatedAt, deletedAt',
      academicMaterials: 'id, userId, courseId, semester, materialType, isBookmarked, isArchived, updatedAt, deletedAt',
      academicAdminRecords: 'id, userId, recordKind, semester, status, isArchived, updatedAt, deletedAt',
    };
    this.version(1).stores(v1Stores);
    this.version(2).stores(v2Stores);
    const v3Stores = {
      ...v2Stores,
      financeSavingsAssets: 'id, userId, entryKind, isArchived, updatedAt, deletedAt',
      financeDebts: 'id, userId, debtType, status, dueDate, isArchived, updatedAt, deletedAt',
      financeBusinessRecords: 'id, userId, businessName, entryType, recordDate, isArchived, updatedAt, deletedAt',
    };

    this.version(3).stores(v3Stores);

    this.version(4).stores({
      ...v3Stores,
      courseSchedules: 'id, userId, courseId, semester, dayOfWeek, isArchived, updatedAt, deletedAt',
    });
  }

  getEntityTable(entityType: SyncableEntityType): Table<any, string> {
    return this[entityType] as Table<any, string>;
  }
}

export const db = new MyLifeDexieDB();

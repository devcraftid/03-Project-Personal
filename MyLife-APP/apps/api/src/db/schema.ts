import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  AcademicAttachment,
  AcademicChecklistItem,
  CourseScoreComponents,
  CourseScoreWeights,
  EnrollmentCourseItem,
  ThesisChapterItem,
  ThesisSessionInfo,
  UserSettings,
} from '@mylife/shared';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    avatarUrl: text('avatar_url'),
    timezone: text('timezone').notNull().default('Asia/Jakarta'),
    currency: text('currency').notNull().default('IDR'),
    theme: text('theme').notNull().default('system'),
    settings: jsonb('settings').$type<UserSettings>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_unique_idx').on(t.email)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    userAgent: text('user_agent').notNull().default(''),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (t) => [
    index('sessions_user_idx').on(t.userId),
    uniqueIndex('sessions_token_hash_idx').on(t.tokenHash),
  ],
);

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    color: text('color').notNull().default('#6366f1'),
    status: text('status').notNull().default('active'),
    deadline: timestamp('deadline', { withTimezone: true, mode: 'string' }),
    progress: integer('progress').notNull().default(0),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('projects_user_updated_idx').on(t.userId, t.updatedAt),
    index('projects_user_status_idx').on(t.userId, t.status, t.isArchived),
  ],
);

export const goals = pgTable(
  'goals',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull().default('Personal'),
    targetValue: doublePrecision('target_value').notNull().default(100),
    currentValue: doublePrecision('current_value').notNull().default(0),
    unit: text('unit').notNull().default('%'),
    deadline: timestamp('deadline', { withTimezone: true, mode: 'string' }),
    status: text('status').notNull().default('active'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('goals_user_updated_idx').on(t.userId, t.updatedAt),
    index('goals_project_idx').on(t.projectId),
  ],
);

export const habits = pgTable(
  'habits',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    frequency: text('frequency').notNull().default('daily'),
    targetCount: integer('target_count').notNull().default(1),
    streakCurrent: integer('streak_current').notNull().default(0),
    streakBest: integer('streak_best').notNull().default(0),
    color: text('color').notNull().default('#10b981'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('habits_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const habitLogs = pgTable(
  'habit_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    logDate: text('log_date').notNull(),
    count: integer('count').notNull().default(1),
    note: text('note').notNull().default(''),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('habit_logs_user_updated_idx').on(t.userId, t.updatedAt),
    index('habit_logs_habit_date_idx').on(t.habitId, t.logDate),
  ],
);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    status: text('status').notNull().default('todo'),
    priority: text('priority').notNull().default('medium'),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'string' }),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'string' }),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('tasks_user_updated_idx').on(t.userId, t.updatedAt),
    index('tasks_user_status_due_idx').on(t.userId, t.status, t.dueDate),
    index('tasks_project_idx').on(t.projectId),
  ],
);

export const calendarEvents = pgTable(
  'calendar_events',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    location: text('location').notNull().default(''),
    startAt: timestamp('start_at', { withTimezone: true, mode: 'string' }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true, mode: 'string' }).notNull(),
    allDay: boolean('all_day').notNull().default(false),
    category: text('category').notNull().default('General'),
    color: text('color').notNull().default('#3b82f6'),
    recurrence: text('recurrence').notNull().default('none'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('calendar_events_user_updated_idx').on(t.userId, t.updatedAt),
    index('calendar_events_user_range_idx').on(t.userId, t.startAt, t.endAt),
  ],
);

export const notes = pgTable(
  'notes',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    content: text('content').notNull().default(''),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    isPinned: boolean('is_pinned').notNull().default(false),
    color: text('color').notNull().default('default'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('notes_user_updated_idx').on(t.userId, t.updatedAt),
    index('notes_user_pinned_idx').on(t.userId, t.isPinned),
  ],
);

export const reminders = pgTable(
  'reminders',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull().default('general'),
    entityId: uuid('entity_id'),
    title: text('title').notNull(),
    message: text('message').notNull().default(''),
    remindAt: timestamp('remind_at', { withTimezone: true, mode: 'string' }).notNull(),
    repeat: text('repeat').notNull().default('none'),
    status: text('status').notNull().default('pending'),
    snoozedUntil: timestamp('snoozed_until', { withTimezone: true, mode: 'string' }),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('reminders_user_updated_idx').on(t.userId, t.updatedAt),
    index('reminders_user_remind_at_idx').on(t.userId, t.status, t.remindAt),
  ],
);

export const financeAccounts = pgTable(
  'finance_accounts',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type').notNull().default('bank'),
    balance: doublePrecision('balance').notNull().default(0),
    currency: text('currency').notNull().default('IDR'),
    color: text('color').notNull().default('#0ea5e9'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('finance_accounts_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const financeTransactions = pgTable(
  'finance_transactions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id')
      .notNull()
      .references(() => financeAccounts.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    type: text('type').notNull(),
    amount: doublePrecision('amount').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull().default(''),
    transactionDate: timestamp('transaction_date', { withTimezone: true, mode: 'string' }).notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('finance_tx_user_updated_idx').on(t.userId, t.updatedAt),
    index('finance_tx_user_date_idx').on(t.userId, t.transactionDate),
    index('finance_tx_account_idx').on(t.accountId),
  ],
);

export const financeBudgets = pgTable(
  'finance_budgets',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(),
    month: text('month').notNull(),
    limitAmount: doublePrecision('limit_amount').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('finance_budgets_user_month_idx').on(t.userId, t.month)],
);

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    category: text('category').notNull().default('General'),
    fileName: text('file_name').notNull().default(''),
    mimeType: text('mime_type').notNull().default('text/plain'),
    fileSize: integer('file_size').notNull().default(0),
    externalUrl: text('external_url'),
    contentData: text('content_data'),
    notes: text('notes').notNull().default(''),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('documents_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const waitingItems = pgTable(
  'waiting_items',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    waitingFor: text('waiting_for').notNull(),
    contactInfo: text('contact_info').notNull().default(''),
    requestedAt: timestamp('requested_at', { withTimezone: true, mode: 'string' }).notNull(),
    expectedAt: timestamp('expected_at', { withTimezone: true, mode: 'string' }),
    priority: text('priority').notNull().default('medium'),
    status: text('status').notNull().default('waiting'),
    notes: text('notes').notNull().default(''),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('waiting_items_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const followUps = pgTable(
  'follow_ups',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    waitingItemId: uuid('waiting_item_id').references(() => waitingItems.id, { onDelete: 'set null' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    contactName: text('contact_name').notNull(),
    channel: text('channel').notNull().default('email'),
    dueAt: timestamp('due_at', { withTimezone: true, mode: 'string' }).notNull(),
    status: text('status').notNull().default('pending'),
    notes: text('notes').notNull().default(''),
    lastFollowedUpAt: timestamp('last_followed_up_at', { withTimezone: true, mode: 'string' }),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('follow_ups_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    action: text('action').notNull(),
    summary: text('summary').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (t) => [
    index('activity_logs_user_created_idx').on(t.userId, t.createdAt),
    index('activity_logs_user_entity_idx').on(t.userId, t.entityType),
  ],
);

export const syncIdempotency = pgTable(
  'sync_idempotency',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    idempotencyKey: text('idempotency_key').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    resultStatus: text('result_status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('sync_idempotency_user_key_idx').on(t.userId, t.idempotencyKey)],
);

export const studentProfiles = pgTable(
  'student_profiles',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    nim: text('nim').notNull().default(''),
    studentEmail: text('student_email').notNull().default(''),
    whatsapp: text('whatsapp').notNull().default(''),
    university: text('university').notNull().default(''),
    faculty: text('faculty').notNull().default(''),
    studyProgram: text('study_program').notNull().default(''),
    degreeLevel: text('degree_level').notNull().default('S1'),
    entryYear: integer('entry_year').notNull().default(2024),
    activeSemester: integer('active_semester').notNull().default(1),
    className: text('class_name').notNull().default(''),
    studentStatus: text('student_status').notNull().default('aktif'),
    academicAdvisor: text('academic_advisor').notNull().default(''),
    thesisAdvisor: text('thesis_advisor').notNull().default(''),
    targetGraduationYear: integer('target_graduation_year').notNull().default(2028),
    targetCredits: integer('target_credits').notNull().default(144),
    photoData: text('photo_data'),
    studentCardData: text('student_card_data'),
    campusContact: text('campus_contact').notNull().default(''),
    changeHistory: jsonb('change_history')
      .$type<Array<{ id: string; changedAt: string; summary: string }>>()
      .notNull()
      .default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('student_profiles_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: text('code').notNull().default(''),
    name: text('name').notNull(),
    credits: integer('credits').notNull().default(3),
    lecturer: text('lecturer').notNull().default(''),
    className: text('class_name').notNull().default(''),
    semester: integer('semester').notNull().default(1),
    academicYear: text('academic_year').notNull().default('2025/2026'),
    room: text('room').notNull().default(''),
    courseType: text('course_type').notNull().default('wajib'),
    status: text('status').notNull().default('aktif'),
    notes: text('notes').notNull().default(''),
    attachments: jsonb('attachments').$type<AcademicAttachment[]>().notNull().default([]),
    scores: jsonb('scores')
      .$type<CourseScoreComponents>()
      .notNull()
      .default({ task: 0, quiz: 0, practicum: 0, uts: 0, uas: 0, attendance: 100 }),
    weights: jsonb('weights')
      .$type<CourseScoreWeights>()
      .notNull()
      .default({ task: 20, quiz: 10, practicum: 10, uts: 25, uas: 25, attendance: 10 }),
    finalScore: doublePrecision('final_score').notNull().default(0),
    letterGrade: text('letter_grade').notNull().default('E'),
    gradePoint: doublePrecision('grade_point').notNull().default(0),
    isPassed: boolean('is_passed').notNull().default(false),
    retakeHistory: jsonb('retake_history')
      .$type<
        Array<{ id: string; semester: number; academicYear: string; letterGrade: string; finalScore: number; note: string }>
      >()
      .notNull()
      .default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [
    index('courses_user_updated_idx').on(t.userId, t.updatedAt),
    index('courses_user_semester_idx').on(t.userId, t.semester),
  ],
);

export const courseSchedules = pgTable(
  'course_schedules',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    courseName: text('course_name').notNull(),
    semester: integer('semester').notNull().default(1),
    academicYear: text('academic_year').notNull().default(''),
    lecturer: text('lecturer').notNull().default(''),
    dayOfWeek: integer('day_of_week').notNull().default(1),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    room: text('room').notNull().default(''),
    building: text('building').notNull().default(''),
    onlineLink: text('online_link').notNull().default(''),
    notes: text('notes').notNull().default(''),
    scheduleType: text('schedule_type').notNull().default('reguler'),
    substituteDate: timestamp('substitute_date', { withTimezone: true, mode: 'string' }),
    reminderMinutes: integer('reminder_minutes').notNull().default(15),
    calendarEventId: uuid('calendar_event_id'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('course_schedules_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicAssignments = pgTable(
  'academic_assignments',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    courseName: text('course_name').notNull().default(''),
    title: text('title').notNull(),
    lecturer: text('lecturer').notNull().default(''),
    description: text('description').notNull().default(''),
    assignedDate: timestamp('assigned_date', { withTimezone: true, mode: 'string' }).notNull(),
    dueAt: timestamp('due_at', { withTimezone: true, mode: 'string' }).notNull(),
    priority: text('priority').notNull().default('medium'),
    status: text('status').notNull().default('belum_dikerjakan'),
    submissionLink: text('submission_link').notNull().default(''),
    attachments: jsonb('attachments').$type<AcademicAttachment[]>().notNull().default([]),
    checklist: jsonb('checklist').$type<AcademicChecklistItem[]>().notNull().default([]),
    workNotes: text('work_notes').notNull().default(''),
    submissionHistory: jsonb('submission_history')
      .$type<Array<{ id: string; submittedAt: string; link: string; note: string }>>()
      .notNull()
      .default([]),
    linkedTaskId: uuid('linked_task_id'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_assignments_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicExams = pgTable(
  'academic_exams',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    courseName: text('course_name').notNull().default(''),
    examType: text('exam_type').notNull().default('uts'),
    title: text('title').notNull(),
    examDate: timestamp('exam_date', { withTimezone: true, mode: 'string' }).notNull(),
    startTime: text('start_time').notNull().default('08:00'),
    endTime: text('end_time').notNull().default('10:00'),
    room: text('room').notNull().default(''),
    proctor: text('proctor').notNull().default(''),
    topics: text('topics').notNull().default(''),
    prepNotes: text('prep_notes').notNull().default(''),
    prepChecklist: jsonb('prep_checklist').$type<AcademicChecklistItem[]>().notNull().default([]),
    studyNotes: text('study_notes').notNull().default(''),
    blueprintFile: jsonb('blueprint_file').$type<AcademicAttachment | null>(),
    examCardFile: jsonb('exam_card_file').$type<AcademicAttachment | null>(),
    score: doublePrecision('score'),
    status: text('status').notNull().default('terjadwal'),
    calendarEventId: uuid('calendar_event_id'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_exams_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicAgendas = pgTable(
  'academic_agendas',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    category: text('category').notNull().default('lainnya'),
    startDate: timestamp('start_date', { withTimezone: true, mode: 'string' }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true, mode: 'string' }).notNull(),
    allDay: boolean('all_day').notNull().default(true),
    color: text('color').notNull().default('#6366f1'),
    semester: integer('semester').notNull().default(1),
    notes: text('notes').notNull().default(''),
    reminderMinutes: integer('reminder_minutes').notNull().default(60),
    calendarEventId: uuid('calendar_event_id'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_agendas_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicEnrollments = pgTable(
  'academic_enrollments',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    semester: integer('semester').notNull(),
    academicYear: text('academic_year').notNull(),
    krsStatus: text('krs_status').notNull().default('disetujui'),
    krsProofFile: jsonb('krs_proof_file').$type<AcademicAttachment | null>(),
    khsProofFile: jsonb('khs_proof_file').$type<AcademicAttachment | null>(),
    ips: doublePrecision('ips').notNull().default(0),
    ipk: doublePrecision('ipk').notNull().default(0),
    totalCredits: integer('total_credits').notNull().default(0),
    courseItems: jsonb('course_items').$type<EnrollmentCourseItem[]>().notNull().default([]),
    notes: text('notes').notNull().default(''),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_enrollments_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicAdvisings = pgTable(
  'academic_advisings',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    advisorName: text('advisor_name').notNull(),
    advisingType: text('advising_type').notNull().default('pa'),
    consultDate: timestamp('consult_date', { withTimezone: true, mode: 'string' }).notNull(),
    consultTime: text('consult_time').notNull().default('10:00'),
    location: text('location').notNull().default(''),
    topic: text('topic').notNull(),
    resultNotes: text('result_notes').notNull().default(''),
    followUpAction: text('follow_up_action').notNull().default(''),
    questionsChecklist: jsonb('questions_checklist').$type<AcademicChecklistItem[]>().notNull().default([]),
    revisionNotes: text('revision_notes').notNull().default(''),
    nextScheduleAt: timestamp('next_schedule_at', { withTimezone: true, mode: 'string' }),
    attachments: jsonb('attachments').$type<AcademicAttachment[]>().notNull().default([]),
    status: text('status').notNull().default('terjadwal'),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_advisings_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const thesisRecords = pgTable(
  'thesis_records',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    background: text('background').notNull().default(''),
    problemIdentification: text('problem_identification').notNull().default(''),
    problemFormulation: text('problem_formulation').notNull().default(''),
    scopeLimitation: text('scope_limitation').notNull().default(''),
    researchObjective: text('research_objective').notNull().default(''),
    researchBenefit: text('research_benefit').notNull().default(''),
    researchMethod: text('research_method').notNull().default(''),
    researchObject: text('research_object').notNull().default(''),
    researchLocation: text('research_location').notNull().default(''),
    advisor1: text('advisor_1').notNull().default(''),
    advisor2: text('advisor_2').notNull().default(''),
    overallStatus: text('overall_status').notNull().default('persiapan'),
    targetDeadline: timestamp('target_deadline', { withTimezone: true, mode: 'string' }),
    chapters: jsonb('chapters').$type<ThesisChapterItem[]>().notNull().default([]),
    references: jsonb('references')
      .$type<Array<{ id: string; title: string; author: string; year: string; url: string; notes: string }>>()
      .notNull()
      .default([]),
    seminarProposal: jsonb('seminar_proposal')
      .$type<ThesisSessionInfo>()
      .notNull()
      .default({
        scheduledAt: null,
        room: '',
        examiners: '',
        requirements: '',
        checklist: [],
        status: 'belum',
        resultNotes: '',
        revisions: '',
      }),
    defense: jsonb('defense')
      .$type<ThesisSessionInfo>()
      .notNull()
      .default({
        scheduledAt: null,
        room: '',
        examiners: '',
        requirements: '',
        checklist: [],
        status: 'belum',
        resultNotes: '',
        revisions: '',
      }),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('thesis_records_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const scholarshipsAchievements = pgTable(
  'scholarships_achievements',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entryKind: text('entry_kind').notNull().default('beasiswa'),
    title: text('title').notNull(),
    organizer: text('organizer').notNull().default(''),
    category: text('category').notNull().default('akademik'),
    level: text('level').notNull().default('Nasional'),
    amount: doublePrecision('amount').notNull().default(0),
    deadlineOrDate: timestamp('deadline_or_date', { withTimezone: true, mode: 'string' }).notNull(),
    registrationLink: text('registration_link').notNull().default(''),
    requirements: text('requirements').notNull().default(''),
    status: text('status').notNull().default('terdaftar'),
    description: text('description').notNull().default(''),
    certificateFile: jsonb('certificate_file').$type<AcademicAttachment | null>(),
    documentationFile: jsonb('documentation_file').$type<AcademicAttachment | null>(),
    history: jsonb('history')
      .$type<Array<{ id: string; date: string; note: string }>>()
      .notNull()
      .default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('scholarships_achievements_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicMaterials = pgTable(
  'academic_materials',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    courseName: text('course_name').notNull().default('Umum'),
    semester: integer('semester').notNull().default(1),
    title: text('title').notNull(),
    materialType: text('material_type').notNull().default('pdf'),
    externalUrl: text('external_url').notNull().default(''),
    fileData: text('file_data'),
    fileName: text('file_name').notNull().default(''),
    mimeType: text('mime_type').notNull().default(''),
    fileSize: integer('file_size').notNull().default(0),
    studyNotes: text('study_notes').notNull().default(''),
    referencesText: text('references_text').notNull().default(''),
    isBookmarked: boolean('is_bookmarked').notNull().default(false),
    history: jsonb('history')
      .$type<Array<{ id: string; date: string; note: string }>>()
      .notNull()
      .default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_materials_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const academicAdminRecords = pgTable(
  'academic_admin_records',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recordKind: text('record_kind').notNull().default('ukt'),
    title: text('title').notNull(),
    semester: integer('semester').notNull().default(1),
    amount: doublePrecision('amount').notNull().default(0),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'string' }),
    paidAt: timestamp('paid_at', { withTimezone: true, mode: 'string' }),
    status: text('status').notNull().default('belum'),
    letterType: text('letter_type').notNull().default('aktif_kuliah'),
    checklist: jsonb('checklist').$type<AcademicChecklistItem[]>().notNull().default([]),
    attachments: jsonb('attachments').$type<AcademicAttachment[]>().notNull().default([]),
    notes: text('notes').notNull().default(''),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('academic_admin_records_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const financeSavingsAssets = pgTable(
  'finance_savings_assets',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entryKind: text('entry_kind').notNull().default('tabungan'),
    name: text('name').notNull(),
    targetAmount: doublePrecision('target_amount').notNull().default(0),
    currentAmount: doublePrecision('current_amount').notNull().default(0),
    targetDate: timestamp('target_date', { withTimezone: true, mode: 'string' }),
    notes: text('notes').notNull().default(''),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('finance_savings_assets_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const financeDebts = pgTable(
  'finance_debts',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    debtType: text('debt_type').notNull().default('utang'),
    title: text('title').notNull(),
    counterparty: text('counterparty').notNull().default(''),
    principalAmount: doublePrecision('principal_amount').notNull().default(0),
    paidAmount: doublePrecision('paid_amount').notNull().default(0),
    interestRate: doublePrecision('interest_rate').notNull().default(0),
    installmentAmount: doublePrecision('installment_amount').notNull().default(0),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'string' }),
    status: text('status').notNull().default('aktif'),
    notes: text('notes').notNull().default(''),
    paymentHistory: jsonb('payment_history')
      .$type<Array<{ id: string; date: string; amount: number; note: string }>>()
      .notNull()
      .default([]),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('finance_debts_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const financeBusinessRecords = pgTable(
  'finance_business_records',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    businessName: text('business_name').notNull().default('Usaha Utama'),
    entryType: text('entry_type').notNull().default('omzet'),
    title: text('title').notNull(),
    amount: doublePrecision('amount').notNull().default(0),
    recordDate: timestamp('record_date', { withTimezone: true, mode: 'string' }).notNull(),
    category: text('category').notNull().default('Umum'),
    notes: text('notes').notNull().default(''),
    isArchived: boolean('is_archived').notNull().default(false),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (t) => [index('finance_business_records_user_updated_idx').on(t.userId, t.updatedAt)],
);

export const syncableTables = {
  projects,
  goals,
  habits,
  habitLogs,
  tasks,
  calendarEvents,
  notes,
  reminders,
  financeAccounts,
  financeTransactions,
  financeBudgets,
  documents,
  waitingItems,
  followUps,
  studentProfiles,
  courses,
  courseSchedules,
  academicAssignments,
  academicExams,
  academicAgendas,
  academicEnrollments,
  academicAdvisings,
  thesisRecords,
  scholarshipsAchievements,
  academicMaterials,
  academicAdminRecords,
  financeSavingsAssets,
  financeDebts,
  financeBusinessRecords,
} as const;

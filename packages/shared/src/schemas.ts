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
      soundPreset: z.enum(['default', 'chime', 'bell', 'custom']).optional(),
      customSoundName: z.string().max(255).nullable().optional(),
      customSoundData: z.string().max(3 * 1024 * 1024).nullable().optional(),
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
  entityType: z.enum(['task', 'event', 'followup', 'finance', 'general', 'academic']).optional().default('general'),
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

const academicAttachmentSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(255),
  url: z.string().max(1000).nullable().optional().default(null),
  mimeType: z.string().max(120).optional().default(''),
  fileSize: z.number().int().min(0).optional().default(0),
  dataUrl: z.string().max(5 * 1024 * 1024).nullable().optional().default(null),
  uploadedAt: isoDateTimeSchema,
});

const academicChecklistItemSchema = z.object({
  id: z.string().min(1).max(80),
  text: z.string().min(1).max(500),
  done: z.boolean().default(false),
});

export const studentProfileInputSchema = z.object({
  ...baseSyncFields,
  fullName: z.string().trim().min(1).max(150),
  nim: z.string().trim().max(64).optional().default(''),
  studentEmail: z.string().trim().max(255).optional().default(''),
  whatsapp: z.string().trim().max(64).optional().default(''),
  university: z.string().trim().max(150).optional().default(''),
  faculty: z.string().trim().max(150).optional().default(''),
  studyProgram: z.string().trim().max(150).optional().default(''),
  degreeLevel: z.string().trim().max(40).optional().default('S1'),
  entryYear: z.number().int().min(1990).max(2100).optional().default(2024),
  activeSemester: z.number().int().min(1).max(20).optional().default(1),
  className: z.string().trim().max(64).optional().default(''),
  studentStatus: z.enum(['aktif', 'cuti', 'lulus', 'nonaktif']).optional().default('aktif'),
  academicAdvisor: z.string().trim().max(150).optional().default(''),
  thesisAdvisor: z.string().trim().max(150).optional().default(''),
  targetGraduationYear: z.number().int().min(1990).max(2100).optional().default(2028),
  targetCredits: z.number().int().min(1).max(300).optional().default(144),
  photoData: z.string().max(4 * 1024 * 1024).nullable().optional().default(null),
  studentCardData: z.string().max(4 * 1024 * 1024).nullable().optional().default(null),
  campusContact: z.string().max(2000).optional().default(''),
  changeHistory: z
    .array(z.object({ id: z.string(), changedAt: isoDateTimeSchema, summary: z.string().max(500) }))
    .optional()
    .default([]),
});

export const courseInputSchema = z.object({
  ...baseSyncFields,
  code: z.string().trim().max(40).optional().default(''),
  name: z.string().trim().min(1).max(160),
  credits: z.number().int().min(1).max(12).optional().default(3),
  lecturer: z.string().trim().max(150).optional().default(''),
  className: z.string().trim().max(64).optional().default(''),
  semester: z.number().int().min(1).max(20).optional().default(1),
  academicYear: z.string().trim().max(32).optional().default('2025/2026'),
  room: z.string().trim().max(80).optional().default(''),
  courseType: z.enum(['wajib', 'pilihan', 'praktikum', 'umum']).optional().default('wajib'),
  status: z.enum(['aktif', 'lulus', 'tidak_lulus', 'mengulang', 'rencana']).optional().default('aktif'),
  notes: z.string().max(10000).optional().default(''),
  attachments: z.array(academicAttachmentSchema).optional().default([]),
  scores: z
    .object({
      task: z.number().min(0).max(100).default(0),
      quiz: z.number().min(0).max(100).default(0),
      practicum: z.number().min(0).max(100).default(0),
      uts: z.number().min(0).max(100).default(0),
      uas: z.number().min(0).max(100).default(0),
      attendance: z.number().min(0).max(100).default(100),
    })
    .optional()
    .default({ task: 0, quiz: 0, practicum: 0, uts: 0, uas: 0, attendance: 100 }),
  weights: z
    .object({
      task: z.number().min(0).max(100).default(20),
      quiz: z.number().min(0).max(100).default(10),
      practicum: z.number().min(0).max(100).default(10),
      uts: z.number().min(0).max(100).default(25),
      uas: z.number().min(0).max(100).default(25),
      attendance: z.number().min(0).max(100).default(10),
    })
    .optional()
    .default({ task: 20, quiz: 10, practicum: 10, uts: 25, uas: 25, attendance: 10 }),
  finalScore: z.number().min(0).max(100).optional().default(0),
  letterGrade: z.string().max(8).optional().default('E'),
  gradePoint: z.number().min(0).max(4).optional().default(0),
  isPassed: z.boolean().optional().default(false),
  retakeHistory: z
    .array(
      z.object({
        id: z.string(),
        semester: z.number().int(),
        academicYear: z.string(),
        letterGrade: z.string(),
        finalScore: z.number(),
        note: z.string(),
      }),
    )
    .optional()
    .default([]),
});

export const courseScheduleInputSchema = z.object({
  ...baseSyncFields,
  courseId: uuidSchema.nullable().optional().default(null),
  courseName: z.string().trim().min(1).max(160),
  semester: z.number().int().min(1).max(14).optional().default(1),
  academicYear: z.string().trim().max(30).optional().default(''),
  lecturer: z.string().trim().max(150).optional().default(''),
  dayOfWeek: z.number().int().min(1).max(7).optional().default(1),
  startTime: z.string().trim().min(4).max(10),
  endTime: z.string().trim().min(4).max(10),
  room: z.string().trim().max(80).optional().default(''),
  building: z.string().trim().max(80).optional().default(''),
  onlineLink: z.string().max(500).optional().default(''),
  notes: z.string().max(2000).optional().default(''),
  scheduleType: z.enum(['reguler', 'pengganti', 'online']).optional().default('reguler'),
  substituteDate: nullableIsoDateTimeSchema.default(null),
  reminderMinutes: z.number().int().min(0).max(1440).optional().default(15),
  calendarEventId: uuidSchema.nullable().optional().default(null),
});

export const academicAssignmentInputSchema = z.object({
  ...baseSyncFields,
  courseId: uuidSchema.nullable().optional().default(null),
  courseName: z.string().trim().max(160).optional().default(''),
  title: z.string().trim().min(1).max(200),
  lecturer: z.string().trim().max(150).optional().default(''),
  description: z.string().max(4000).optional().default(''),
  assignedDate: isoDateTimeSchema,
  dueAt: isoDateTimeSchema,
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  status: z
    .enum([
      'belum_dikerjakan',
      'sedang_dikerjakan',
      'menunggu_pengumpulan',
      'sudah_dikumpulkan',
      'perlu_revisi',
      'selesai',
    ])
    .optional()
    .default('belum_dikerjakan'),
  submissionLink: z.string().max(500).optional().default(''),
  attachments: z.array(academicAttachmentSchema).optional().default([]),
  checklist: z.array(academicChecklistItemSchema).optional().default([]),
  workNotes: z.string().max(4000).optional().default(''),
  submissionHistory: z
    .array(
      z.object({
        id: z.string(),
        submittedAt: isoDateTimeSchema,
        link: z.string().max(500),
        note: z.string().max(1000),
      }),
    )
    .optional()
    .default([]),
  linkedTaskId: uuidSchema.nullable().optional().default(null),
});

export const academicExamInputSchema = z.object({
  ...baseSyncFields,
  courseId: uuidSchema.nullable().optional().default(null),
  courseName: z.string().trim().max(160).optional().default(''),
  examType: z.enum(['kuis', 'uts', 'uas', 'susulan', 'praktikum', 'kompetensi']).optional().default('uts'),
  title: z.string().trim().min(1).max(200),
  examDate: isoDateTimeSchema,
  startTime: z.string().trim().max(10).optional().default('08:00'),
  endTime: z.string().trim().max(10).optional().default('10:00'),
  room: z.string().trim().max(80).optional().default(''),
  proctor: z.string().trim().max(150).optional().default(''),
  topics: z.string().max(4000).optional().default(''),
  prepNotes: z.string().max(4000).optional().default(''),
  prepChecklist: z.array(academicChecklistItemSchema).optional().default([]),
  studyNotes: z.string().max(10000).optional().default(''),
  blueprintFile: academicAttachmentSchema.nullable().optional().default(null),
  examCardFile: academicAttachmentSchema.nullable().optional().default(null),
  score: z.number().min(0).max(100).nullable().optional().default(null),
  status: z.enum(['terjadwal', 'selesai', 'susulan']).optional().default('terjadwal'),
  calendarEventId: uuidSchema.nullable().optional().default(null),
});

export const academicAgendaInputSchema = z.object({
  ...baseSyncFields,
  title: z.string().trim().min(1).max(200),
  category: z
    .enum([
      'awal_semester',
      'akhir_semester',
      'krs',
      'ukt',
      'uts',
      'uas',
      'libur',
      'nilai',
      'sempro',
      'sidang',
      'yudisium',
      'wisuda',
      'lainnya',
    ])
    .optional()
    .default('lainnya'),
  startDate: isoDateTimeSchema,
  endDate: isoDateTimeSchema,
  allDay: z.boolean().optional().default(true),
  color: z.string().trim().max(32).optional().default('#6366f1'),
  semester: z.number().int().min(1).max(20).optional().default(1),
  notes: z.string().max(4000).optional().default(''),
  reminderMinutes: z.number().int().min(0).max(10080).optional().default(60),
  calendarEventId: uuidSchema.nullable().optional().default(null),
});

export const academicEnrollmentInputSchema = z.object({
  ...baseSyncFields,
  semester: z.number().int().min(1).max(20),
  academicYear: z.string().trim().min(1).max(32),
  krsStatus: z.enum(['draft', 'diajukan', 'disetujui', 'revisi']).optional().default('disetujui'),
  krsProofFile: academicAttachmentSchema.nullable().optional().default(null),
  khsProofFile: academicAttachmentSchema.nullable().optional().default(null),
  ips: z.number().min(0).max(4).optional().default(0),
  ipk: z.number().min(0).max(4).optional().default(0),
  totalCredits: z.number().int().min(0).max(60).optional().default(0),
  courseItems: z
    .array(
      z.object({
        id: z.string(),
        courseId: uuidSchema.nullable().optional().default(null),
        code: z.string().max(40).default(''),
        name: z.string().min(1).max(160),
        lecturer: z.string().max(150).default(''),
        className: z.string().max(64).default(''),
        credits: z.number().int().min(1).max(12).default(3),
        finalScore: z.number().min(0).max(100).default(0),
        letterGrade: z.string().max(8).default('A'),
        gradePoint: z.number().min(0).max(4).default(4),
        inKrs: z.boolean().default(true),
        inKhs: z.boolean().default(true),
        passed: z.boolean().default(true),
      }),
    )
    .optional()
    .default([]),
  notes: z.string().max(4000).optional().default(''),
});

export const academicAdvisingInputSchema = z.object({
  ...baseSyncFields,
  advisorName: z.string().trim().min(1).max(150),
  advisingType: z.enum(['pa', 'skripsi', 'lainnya']).optional().default('pa'),
  consultDate: isoDateTimeSchema,
  consultTime: z.string().trim().max(10).optional().default('10:00'),
  location: z.string().max(160).optional().default(''),
  topic: z.string().trim().min(1).max(300),
  resultNotes: z.string().max(6000).optional().default(''),
  followUpAction: z.string().max(2000).optional().default(''),
  questionsChecklist: z.array(academicChecklistItemSchema).optional().default([]),
  revisionNotes: z.string().max(4000).optional().default(''),
  nextScheduleAt: nullableIsoDateTimeSchema.default(null),
  attachments: z.array(academicAttachmentSchema).optional().default([]),
  status: z.enum(['terjadwal', 'selesai', 'dibatalkan']).optional().default('terjadwal'),
});

const thesisSessionSchema = z.object({
  scheduledAt: nullableIsoDateTimeSchema.default(null),
  room: z.string().max(120).optional().default(''),
  examiners: z.string().max(500).optional().default(''),
  requirements: z.string().max(4000).optional().default(''),
  checklist: z.array(academicChecklistItemSchema).optional().default([]),
  status: z.enum(['belum', 'terjadwal', 'lulus', 'revisi']).optional().default('belum'),
  resultNotes: z.string().max(4000).optional().default(''),
  revisions: z.string().max(4000).optional().default(''),
});

export const thesisRecordInputSchema = z.object({
  ...baseSyncFields,
  title: z.string().trim().min(1).max(300),
  background: z.string().max(10000).optional().default(''),
  problemIdentification: z.string().max(6000).optional().default(''),
  problemFormulation: z.string().max(6000).optional().default(''),
  scopeLimitation: z.string().max(6000).optional().default(''),
  researchObjective: z.string().max(6000).optional().default(''),
  researchBenefit: z.string().max(6000).optional().default(''),
  researchMethod: z.string().max(4000).optional().default(''),
  researchObject: z.string().max(1000).optional().default(''),
  researchLocation: z.string().max(500).optional().default(''),
  advisor1: z.string().max(150).optional().default(''),
  advisor2: z.string().max(150).optional().default(''),
  overallStatus: z
    .enum(['persiapan', 'proposal', 'penelitian', 'pembahasan', 'sidang', 'revisi_sidang', 'selesai'])
    .optional()
    .default('persiapan'),
  targetDeadline: nullableIsoDateTimeSchema.default(null),
  chapters: z
    .array(
      z.object({
        chapterNo: z.number().int().min(1).max(10),
        title: z.string().max(200),
        status: z.enum(['belum', 'draf', 'revisi', 'disetujui']).default('belum'),
        progress: z.number().int().min(0).max(100).default(0),
        deadline: nullableIsoDateTimeSchema.default(null),
        advisorNotes: z.string().max(6000).default(''),
        revisionChecklist: z.array(academicChecklistItemSchema).default([]),
        files: z.array(academicAttachmentSchema).default([]),
        submissionHistory: z
          .array(z.object({ id: z.string(), submittedAt: isoDateTimeSchema, note: z.string(), fileName: z.string() }))
          .default([]),
      }),
    )
    .optional()
    .default([]),
  references: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().max(300),
        author: z.string().max(200).default(''),
        year: z.string().max(16).default(''),
        url: z.string().max(1000).default(''),
        notes: z.string().max(2000).default(''),
      }),
    )
    .optional()
    .default([]),
  seminarProposal: thesisSessionSchema.optional().default({}),
  defense: thesisSessionSchema.optional().default({}),
});

export const scholarshipAchievementInputSchema = z.object({
  ...baseSyncFields,
  entryKind: z.enum(['beasiswa', 'prestasi']).optional().default('beasiswa'),
  title: z.string().trim().min(1).max(200),
  organizer: z.string().trim().max(160).optional().default(''),
  category: z.enum(['akademik', 'nonakademik', 'organisasi', 'kompetisi', 'seminar', 'pelatihan']).optional().default('akademik'),
  level: z.string().trim().max(80).optional().default('Nasional'),
  amount: z.number().min(0).optional().default(0),
  deadlineOrDate: isoDateTimeSchema,
  registrationLink: z.string().max(500).optional().default(''),
  requirements: z.string().max(4000).optional().default(''),
  status: z.string().trim().max(80).optional().default('terdaftar'),
  description: z.string().max(4000).optional().default(''),
  certificateFile: academicAttachmentSchema.nullable().optional().default(null),
  documentationFile: academicAttachmentSchema.nullable().optional().default(null),
  history: z.array(z.object({ id: z.string(), date: isoDateTimeSchema, note: z.string().max(500) })).optional().default([]),
});

export const academicMaterialInputSchema = z.object({
  ...baseSyncFields,
  courseId: uuidSchema.nullable().optional().default(null),
  courseName: z.string().trim().max(160).optional().default('Umum'),
  semester: z.number().int().min(1).max(20).optional().default(1),
  title: z.string().trim().min(1).max(200),
  materialType: z.enum(['pdf', 'word', 'ppt', 'excel', 'image', 'journal', 'website', 'ebook']).optional().default('pdf'),
  externalUrl: z.string().max(1000).optional().default(''),
  fileData: z.string().max(7.5 * 1024 * 1024).nullable().optional().default(null),
  fileName: z.string().max(255).optional().default(''),
  mimeType: z.string().max(120).optional().default(''),
  fileSize: z.number().int().min(0).optional().default(0),
  studyNotes: z.string().max(10000).optional().default(''),
  referencesText: z.string().max(4000).optional().default(''),
  isBookmarked: z.boolean().optional().default(false),
  history: z.array(z.object({ id: z.string(), date: isoDateTimeSchema, note: z.string().max(500) })).optional().default([]),
});

export const academicAdminRecordInputSchema = z.object({
  ...baseSyncFields,
  recordKind: z.enum(['ukt', 'surat', 'kelulusan']).optional().default('ukt'),
  title: z.string().trim().min(1).max(200),
  semester: z.number().int().min(1).max(20).optional().default(1),
  amount: z.number().min(0).optional().default(0),
  dueDate: nullableIsoDateTimeSchema.default(null),
  paidAt: nullableIsoDateTimeSchema.default(null),
  status: z.string().trim().max(80).optional().default('belum'),
  letterType: z
    .enum(['aktif_kuliah', 'keterangan_mahasiswa', 'transkrip', 'kartu_mahasiswa', 'lainnya'])
    .optional()
    .default('aktif_kuliah'),
  checklist: z.array(academicChecklistItemSchema).optional().default([]),
  attachments: z.array(academicAttachmentSchema).optional().default([]),
  notes: z.string().max(4000).optional().default(''),
});

export const financeSavingAssetInputSchema = z.object({
  ...baseSyncFields,
  entryKind: z.enum(['tabungan', 'dana_darurat', 'rekening', 'kendaraan', 'properti', 'aset_lain']).optional().default('tabungan'),
  name: z.string().trim().min(1).max(160),
  targetAmount: z.number().finite().min(0).optional().default(0),
  currentAmount: z.number().finite().min(0).optional().default(0),
  targetDate: nullableIsoDateTimeSchema.default(null),
  notes: z.string().max(4000).optional().default(''),
});

export const financeDebtInputSchema = z.object({
  ...baseSyncFields,
  debtType: z.enum(['utang', 'piutang', 'pinjaman_bank', 'cicilan']).optional().default('utang'),
  title: z.string().trim().min(1).max(200),
  counterparty: z.string().trim().max(160).optional().default(''),
  principalAmount: z.number().finite().min(0).optional().default(0),
  paidAmount: z.number().finite().min(0).optional().default(0),
  interestRate: z.number().finite().min(0).max(500).optional().default(0),
  installmentAmount: z.number().finite().min(0).optional().default(0),
  dueDate: nullableIsoDateTimeSchema.default(null),
  status: z.enum(['aktif', 'lunas', 'terlambat']).optional().default('aktif'),
  notes: z.string().max(4000).optional().default(''),
  paymentHistory: z
    .array(z.object({ id: z.string(), date: isoDateTimeSchema, amount: z.number(), note: z.string() }))
    .optional()
    .default([]),
});

export const financeBusinessRecordInputSchema = z.object({
  ...baseSyncFields,
  businessName: z.string().trim().max(160).optional().default('Usaha Utama'),
  entryType: z.enum(['modal', 'omzet', 'hpp', 'operasional']).optional().default('omzet'),
  title: z.string().trim().min(1).max(200),
  amount: z.number().finite().min(0).optional().default(0),
  recordDate: isoDateTimeSchema,
  category: z.string().trim().max(100).optional().default('Umum'),
  notes: z.string().max(4000).optional().default(''),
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
  studentProfiles: studentProfileInputSchema,
  courses: courseInputSchema,
  courseSchedules: courseScheduleInputSchema,
  academicAssignments: academicAssignmentInputSchema,
  academicExams: academicExamInputSchema,
  academicAgendas: academicAgendaInputSchema,
  academicEnrollments: academicEnrollmentInputSchema,
  academicAdvisings: academicAdvisingInputSchema,
  thesisRecords: thesisRecordInputSchema,
  scholarshipsAchievements: scholarshipAchievementInputSchema,
  academicMaterials: academicMaterialInputSchema,
  academicAdminRecords: academicAdminRecordInputSchema,
  financeSavingsAssets: financeSavingAssetInputSchema,
  financeDebts: financeDebtInputSchema,
  financeBusinessRecords: financeBusinessRecordInputSchema,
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

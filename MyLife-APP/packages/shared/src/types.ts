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
  'studentProfiles',
  'courses',
  'courseSchedules',
  'academicAssignments',
  'academicExams',
  'academicAgendas',
  'academicEnrollments',
  'academicAdvisings',
  'thesisRecords',
  'scholarshipsAchievements',
  'academicMaterials',
  'academicAdminRecords',
  'financeSavingsAssets',
  'financeDebts',
  'financeBusinessRecords',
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
export type ReminderEntityType = 'task' | 'event' | 'followup' | 'finance' | 'general' | 'academic';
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
  soundPreset?: 'default' | 'chime' | 'bell' | 'custom';
  customSoundName?: string | null;
  customSoundData?: string | null;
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

export type StudentStatusType = 'aktif' | 'cuti' | 'lulus' | 'nonaktif';
export type CourseType = 'wajib' | 'pilihan' | 'praktikum' | 'umum';
export type CourseStatus = 'aktif' | 'lulus' | 'tidak_lulus' | 'mengulang' | 'rencana';
export type AcademicAssignmentStatus =
  | 'belum_dikerjakan'
  | 'sedang_dikerjakan'
  | 'menunggu_pengumpulan'
  | 'sudah_dikumpulkan'
  | 'perlu_revisi'
  | 'selesai';
export type ExamType = 'kuis' | 'uts' | 'uas' | 'susulan' | 'praktikum' | 'kompetensi';
export type AcademicAgendaCategory =
  | 'awal_semester'
  | 'akhir_semester'
  | 'krs'
  | 'ukt'
  | 'uts'
  | 'uas'
  | 'libur'
  | 'nilai'
  | 'sempro'
  | 'sidang'
  | 'yudisium'
  | 'wisuda'
  | 'lainnya';

export interface AcademicAttachment {
  id: string;
  name: string;
  url?: string | null;
  mimeType?: string;
  fileSize?: number;
  dataUrl?: string | null;
  uploadedAt: string;
}

export interface AcademicChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface StudentProfileEntity extends ArchivableSyncEntity {
  fullName: string;
  nim: string;
  studentEmail: string;
  whatsapp: string;
  university: string;
  faculty: string;
  studyProgram: string;
  degreeLevel: string;
  entryYear: number;
  activeSemester: number;
  className: string;
  studentStatus: StudentStatusType;
  academicAdvisor: string;
  thesisAdvisor: string;
  targetGraduationYear: number;
  targetCredits: number;
  photoData: string | null;
  studentCardData: string | null;
  campusContact: string;
  changeHistory: Array<{ id: string; changedAt: string; summary: string }>;
}

export interface CourseScoreComponents {
  task: number;
  quiz: number;
  practicum: number;
  uts: number;
  uas: number;
  attendance: number;
}

export interface CourseScoreWeights {
  task: number;
  quiz: number;
  practicum: number;
  uts: number;
  uas: number;
  attendance: number;
}

export interface CourseEntity extends ArchivableSyncEntity {
  code: string;
  name: string;
  credits: number;
  lecturer: string;
  className: string;
  semester: number;
  academicYear: string;
  room: string;
  courseType: CourseType;
  status: CourseStatus;
  notes: string;
  attachments: AcademicAttachment[];
  scores: CourseScoreComponents;
  weights: CourseScoreWeights;
  finalScore: number;
  letterGrade: string;
  gradePoint: number;
  isPassed: boolean;
  retakeHistory: Array<{ id: string; semester: number; academicYear: string; letterGrade: string; finalScore: number; note: string }>;
}

export interface CourseScheduleEntity extends ArchivableSyncEntity {
  courseId: string | null;
  courseName: string;
  semester: number;
  academicYear: string;
  lecturer: string;
  dayOfWeek: number; // 1 = Senin .. 7 = Minggu
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  room: string;
  building: string;
  onlineLink: string;
  notes: string;
  scheduleType: 'reguler' | 'pengganti' | 'online';
  substituteDate: string | null;
  reminderMinutes: number;
  calendarEventId: string | null;
}

export interface AcademicAssignmentEntity extends ArchivableSyncEntity {
  courseId: string | null;
  courseName: string;
  title: string;
  lecturer: string;
  description: string;
  assignedDate: string;
  dueAt: string;
  priority: PriorityLevel;
  status: AcademicAssignmentStatus;
  submissionLink: string;
  attachments: AcademicAttachment[];
  checklist: AcademicChecklistItem[];
  workNotes: string;
  submissionHistory: Array<{ id: string; submittedAt: string; link: string; note: string }>;
  linkedTaskId: string | null;
}

export interface AcademicExamEntity extends ArchivableSyncEntity {
  courseId: string | null;
  courseName: string;
  examType: ExamType;
  title: string;
  examDate: string;
  startTime: string;
  endTime: string;
  room: string;
  proctor: string;
  topics: string;
  prepNotes: string;
  prepChecklist: AcademicChecklistItem[];
  studyNotes: string;
  blueprintFile: AcademicAttachment | null;
  examCardFile: AcademicAttachment | null;
  score: number | null;
  status: 'terjadwal' | 'selesai' | 'susulan';
  calendarEventId: string | null;
}

export interface AcademicAgendaEntity extends ArchivableSyncEntity {
  title: string;
  category: AcademicAgendaCategory;
  startDate: string;
  endDate: string;
  allDay: boolean;
  color: string;
  semester: number;
  notes: string;
  reminderMinutes: number;
  calendarEventId: string | null;
}

export interface EnrollmentCourseItem {
  id: string;
  courseId: string | null;
  code: string;
  name: string;
  lecturer: string;
  className: string;
  credits: number;
  finalScore: number;
  letterGrade: string;
  gradePoint: number;
  inKrs: boolean;
  inKhs: boolean;
  passed: boolean;
}

export interface AcademicEnrollmentEntity extends ArchivableSyncEntity {
  semester: number;
  academicYear: string;
  krsStatus: 'draft' | 'diajukan' | 'disetujui' | 'revisi';
  krsProofFile: AcademicAttachment | null;
  khsProofFile: AcademicAttachment | null;
  ips: number;
  ipk: number;
  totalCredits: number;
  courseItems: EnrollmentCourseItem[];
  notes: string;
}

export interface AcademicAdvisingEntity extends ArchivableSyncEntity {
  advisorName: string;
  advisingType: 'pa' | 'skripsi' | 'lainnya';
  consultDate: string;
  consultTime: string;
  location: string;
  topic: string;
  resultNotes: string;
  followUpAction: string;
  questionsChecklist: AcademicChecklistItem[];
  revisionNotes: string;
  nextScheduleAt: string | null;
  attachments: AcademicAttachment[];
  status: 'terjadwal' | 'selesai' | 'dibatalkan';
}

export interface ThesisChapterItem {
  chapterNo: number;
  title: string;
  status: 'belum' | 'draf' | 'revisi' | 'disetujui';
  progress: number;
  deadline: string | null;
  advisorNotes: string;
  revisionChecklist: AcademicChecklistItem[];
  files: AcademicAttachment[];
  submissionHistory: Array<{ id: string; submittedAt: string; note: string; fileName: string }>;
}

export interface ThesisSessionInfo {
  scheduledAt: string | null;
  room: string;
  examiners: string;
  requirements: string;
  checklist: AcademicChecklistItem[];
  status: 'belum' | 'terjadwal' | 'lulus' | 'revisi';
  resultNotes: string;
  revisions: string;
}

export interface ThesisRecordEntity extends ArchivableSyncEntity {
  title: string;
  background: string;
  problemIdentification: string;
  problemFormulation: string;
  scopeLimitation: string;
  researchObjective: string;
  researchBenefit: string;
  researchMethod: string;
  researchObject: string;
  researchLocation: string;
  advisor1: string;
  advisor2: string;
  overallStatus: 'persiapan' | 'proposal' | 'penelitian' | 'pembahasan' | 'sidang' | 'revisi_sidang' | 'selesai';
  targetDeadline: string | null;
  chapters: ThesisChapterItem[];
  references: Array<{ id: string; title: string; author: string; year: string; url: string; notes: string }>;
  seminarProposal: ThesisSessionInfo;
  defense: ThesisSessionInfo;
}

export interface ScholarshipAchievementEntity extends ArchivableSyncEntity {
  entryKind: 'beasiswa' | 'prestasi';
  title: string;
  organizer: string;
  category: 'akademik' | 'nonakademik' | 'organisasi' | 'kompetisi' | 'seminar' | 'pelatihan';
  level: string;
  amount: number;
  deadlineOrDate: string;
  registrationLink: string;
  requirements: string;
  status: string;
  description: string;
  certificateFile: AcademicAttachment | null;
  documentationFile: AcademicAttachment | null;
  history: Array<{ id: string; date: string; note: string }>;
}

export interface AcademicMaterialEntity extends ArchivableSyncEntity {
  courseId: string | null;
  courseName: string;
  semester: number;
  title: string;
  materialType: 'pdf' | 'word' | 'ppt' | 'excel' | 'image' | 'journal' | 'website' | 'ebook';
  externalUrl: string;
  fileData: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  studyNotes: string;
  referencesText: string;
  isBookmarked: boolean;
  history: Array<{ id: string; date: string; note: string }>;
}

export interface AcademicAdminRecordEntity extends ArchivableSyncEntity {
  recordKind: 'ukt' | 'surat' | 'kelulusan';
  title: string;
  semester: number;
  amount: number;
  dueDate: string | null;
  paidAt: string | null;
  status: string;
  letterType: 'aktif_kuliah' | 'keterangan_mahasiswa' | 'transkrip' | 'kartu_mahasiswa' | 'lainnya';
  checklist: AcademicChecklistItem[];
  attachments: AcademicAttachment[];
  notes: string;
}

export interface FinanceSavingAssetEntity extends ArchivableSyncEntity {
  entryKind: 'tabungan' | 'dana_darurat' | 'rekening' | 'kendaraan' | 'properti' | 'aset_lain';
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  notes: string;
}

export interface FinanceDebtEntity extends ArchivableSyncEntity {
  debtType: 'utang' | 'piutang' | 'pinjaman_bank' | 'cicilan';
  title: string;
  counterparty: string;
  principalAmount: number;
  paidAmount: number;
  interestRate: number;
  installmentAmount: number;
  dueDate: string | null;
  status: 'aktif' | 'lunas' | 'terlambat';
  notes: string;
  paymentHistory: Array<{ id: string; date: string; amount: number; note: string }>;
}

export interface FinanceBusinessRecordEntity extends ArchivableSyncEntity {
  businessName: string;
  entryType: 'modal' | 'omzet' | 'hpp' | 'operasional';
  title: string;
  amount: number;
  recordDate: string;
  category: string;
  notes: string;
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
  studentProfiles: StudentProfileEntity;
  courses: CourseEntity;
  courseSchedules: CourseScheduleEntity;
  academicAssignments: AcademicAssignmentEntity;
  academicExams: AcademicExamEntity;
  academicAgendas: AcademicAgendaEntity;
  academicEnrollments: AcademicEnrollmentEntity;
  academicAdvisings: AcademicAdvisingEntity;
  thesisRecords: ThesisRecordEntity;
  scholarshipsAchievements: ScholarshipAchievementEntity;
  academicMaterials: AcademicMaterialEntity;
  academicAdminRecords: AcademicAdminRecordEntity;
  financeSavingsAssets: FinanceSavingAssetEntity;
  financeDebts: FinanceDebtEntity;
  financeBusinessRecords: FinanceBusinessRecordEntity;
}

import type {
  AcademicAgendaEntity,
  AcademicAttachment,
  CourseEntity,
  CourseScheduleEntity,
  CourseScoreComponents,
  CourseScoreWeights,
  ThesisChapterItem,
} from '@mylife/shared';
import { newId } from './utils';

export const DAY_NAMES: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export interface DayCardTheme {
  dayCard: string;
  dayHeader: string;
  dayTitle: string;
  dayCountBadge: string;
  itemCard: string;
  timePill: string;
}

const DEFAULT_DAY_THEME: DayCardTheme = {
  dayCard: 'border-slate-200/80 dark:border-slate-700/60 bg-gradient-to-b from-slate-50/70 to-background dark:from-slate-900/40 dark:to-background',
  dayHeader: 'border-b border-slate-200/60 dark:border-slate-700/40 bg-slate-500/10',
  dayTitle: 'text-slate-700 dark:text-slate-200',
  dayCountBadge: 'bg-slate-600 text-white border-transparent',
  itemCard: 'border-slate-200/80 dark:border-slate-700/50 border-l-4 border-l-slate-500 bg-background/95 dark:bg-card/90 shadow-xs',
  timePill: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-300/60 dark:border-slate-600/50',
};

export const DAY_CARD_THEMES: Record<number, DayCardTheme> = {
  1: {
    dayCard: 'border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-b from-indigo-50/70 to-background dark:from-indigo-950/30 dark:to-background',
    dayHeader: 'border-b border-indigo-200/60 dark:border-indigo-500/20 bg-indigo-500/10',
    dayTitle: 'text-indigo-700 dark:text-indigo-300',
    dayCountBadge: 'bg-indigo-600 text-white border-transparent',
    itemCard: 'border-indigo-200/80 dark:border-indigo-500/30 border-l-4 border-l-indigo-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-300/60 dark:border-indigo-500/30',
  },
  2: {
    dayCard: 'border-emerald-200/80 dark:border-emerald-500/30 bg-gradient-to-b from-emerald-50/70 to-background dark:from-emerald-950/30 dark:to-background',
    dayHeader: 'border-b border-emerald-200/60 dark:border-emerald-500/20 bg-emerald-500/10',
    dayTitle: 'text-emerald-700 dark:text-emerald-300',
    dayCountBadge: 'bg-emerald-600 text-white border-transparent',
    itemCard: 'border-emerald-200/80 dark:border-emerald-500/30 border-l-4 border-l-emerald-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30',
  },
  3: {
    dayCard: 'border-violet-200/80 dark:border-violet-500/30 bg-gradient-to-b from-violet-50/70 to-background dark:from-violet-950/30 dark:to-background',
    dayHeader: 'border-b border-violet-200/60 dark:border-violet-500/20 bg-violet-500/10',
    dayTitle: 'text-violet-700 dark:text-violet-300',
    dayCountBadge: 'bg-violet-600 text-white border-transparent',
    itemCard: 'border-violet-200/80 dark:border-violet-500/30 border-l-4 border-l-violet-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-300/60 dark:border-violet-500/30',
  },
  4: {
    dayCard: 'border-amber-200/80 dark:border-amber-500/30 bg-gradient-to-b from-amber-50/70 to-background dark:from-amber-950/30 dark:to-background',
    dayHeader: 'border-b border-amber-200/60 dark:border-amber-500/20 bg-amber-500/10',
    dayTitle: 'text-amber-700 dark:text-amber-300',
    dayCountBadge: 'bg-amber-600 text-white border-transparent',
    itemCard: 'border-amber-200/80 dark:border-amber-500/30 border-l-4 border-l-amber-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300/60 dark:border-amber-500/30',
  },
  5: {
    dayCard: 'border-cyan-200/80 dark:border-cyan-500/30 bg-gradient-to-b from-cyan-50/70 to-background dark:from-cyan-950/30 dark:to-background',
    dayHeader: 'border-b border-cyan-200/60 dark:border-cyan-500/20 bg-cyan-500/10',
    dayTitle: 'text-cyan-700 dark:text-cyan-300',
    dayCountBadge: 'bg-cyan-600 text-white border-transparent',
    itemCard: 'border-cyan-200/80 dark:border-cyan-500/30 border-l-4 border-l-cyan-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-300/60 dark:border-cyan-500/30',
  },
  6: {
    dayCard: 'border-rose-200/80 dark:border-rose-500/30 bg-gradient-to-b from-rose-50/70 to-background dark:from-rose-950/30 dark:to-background',
    dayHeader: 'border-b border-rose-200/60 dark:border-rose-500/20 bg-rose-500/10',
    dayTitle: 'text-rose-700 dark:text-rose-300',
    dayCountBadge: 'bg-rose-600 text-white border-transparent',
    itemCard: 'border-rose-200/80 dark:border-rose-500/30 border-l-4 border-l-rose-500 bg-background/95 dark:bg-card/90 shadow-xs',
    timePill: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-300/60 dark:border-rose-500/30',
  },
  7: DEFAULT_DAY_THEME,
};

export function getDayCardTheme(dayOfWeek: number): DayCardTheme {
  return DAY_CARD_THEMES[dayOfWeek] ?? DEFAULT_DAY_THEME;
}

const SEMESTER_BADGE_CLASSES = [
  'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-300/60 dark:border-indigo-500/30',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-500/30',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-300/60 dark:border-violet-500/30',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300/60 dark:border-amber-500/30',
  'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-300/60 dark:border-cyan-500/30',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-300/60 dark:border-rose-500/30',
];

export function getSemesterBadgeClass(semester: number): string {
  const idx = Math.max(0, (semester || 1) - 1) % SEMESTER_BADGE_CLASSES.length;
  return SEMESTER_BADGE_CLASSES[idx];
}

export const AGENDA_CATEGORY_LABELS: Record<string, string> = {
  awal_semester: 'Awal Semester',
  akhir_semester: 'Akhir Semester',
  krs: 'Pengisian KRS',
  ukt: 'Batas Pembayaran UKT',
  uts: 'UTS',
  uas: 'UAS',
  libur: 'Libur Akademik',
  nilai: 'Pengumuman Nilai',
  sempro: 'Seminar Proposal',
  sidang: 'Sidang Skripsi',
  yudisium: 'Yudisium',
  wisuda: 'Wisuda',
  lainnya: 'Lainnya',
};

export const EXAM_TYPE_LABELS: Record<string, string> = {
  kuis: 'Kuis',
  uts: 'Ujian Tengah Semester (UTS)',
  uas: 'Ujian Akhir Semester (UAS)',
  susulan: 'Ujian Susulan',
  praktikum: 'Ujian Praktikum',
  kompetensi: 'Ujian Kompetensi',
};

export const ASSIGNMENT_STATUS_LABELS: Record<string, string> = {
  belum_dikerjakan: 'Belum dikerjakan',
  sedang_dikerjakan: 'Sedang dikerjakan',
  menunggu_pengumpulan: 'Menunggu pengumpulan',
  sudah_dikumpulkan: 'Sudah dikumpulkan',
  perlu_revisi: 'Perlu revisi',
  selesai: 'Selesai',
};

export function createDefaultThesisChapters(): ThesisChapterItem[] {
  return [
    { chapterNo: 1, title: 'Bab 1 – Pendahuluan', status: 'belum', progress: 0, deadline: null, advisorNotes: '', revisionChecklist: [], files: [], submissionHistory: [] },
    { chapterNo: 2, title: 'Bab 2 – Tinjauan Pustaka', status: 'belum', progress: 0, deadline: null, advisorNotes: '', revisionChecklist: [], files: [], submissionHistory: [] },
    { chapterNo: 3, title: 'Bab 3 – Metodologi Penelitian', status: 'belum', progress: 0, deadline: null, advisorNotes: '', revisionChecklist: [], files: [], submissionHistory: [] },
    { chapterNo: 4, title: 'Bab 4 – Hasil dan Pembahasan', status: 'belum', progress: 0, deadline: null, advisorNotes: '', revisionChecklist: [], files: [], submissionHistory: [] },
    { chapterNo: 5, title: 'Bab 5 – Kesimpulan dan Saran', status: 'belum', progress: 0, deadline: null, advisorNotes: '', revisionChecklist: [], files: [], submissionHistory: [] },
  ];
}

export function computeWeightedScore(scores: CourseScoreComponents, weights: CourseScoreWeights): number {
  const totalWeight =
    weights.task + weights.quiz + weights.practicum + weights.uts + weights.uas + weights.attendance;
  if (totalWeight <= 0) return 0;
  const weighted =
    scores.task * weights.task +
    scores.quiz * weights.quiz +
    scores.practicum * weights.practicum +
    scores.uts * weights.uts +
    scores.uas * weights.uas +
    scores.attendance * weights.attendance;
  return Number((weighted / totalWeight).toFixed(2));
}

export function scoreToLetterAndPoint(score: number): { letter: string; point: number; passed: boolean } {
  if (score >= 85) return { letter: 'A', point: 4.0, passed: true };
  if (score >= 80) return { letter: 'A-', point: 3.7, passed: true };
  if (score >= 75) return { letter: 'B+', point: 3.3, passed: true };
  if (score >= 70) return { letter: 'B', point: 3.0, passed: true };
  if (score >= 65) return { letter: 'B-', point: 2.7, passed: true };
  if (score >= 60) return { letter: 'C+', point: 2.3, passed: true };
  if (score >= 55) return { letter: 'C', point: 2.0, passed: true };
  if (score >= 45) return { letter: 'D', point: 1.0, passed: false };
  return { letter: 'E', point: 0.0, passed: false };
}

export function letterToGradePoint(letter: string): { point: number; passed: boolean } {
  const norm = letter.trim().toUpperCase();
  const map: Record<string, number> = {
    A: 4.0,
    'A-': 3.7,
    'B+': 3.3,
    B: 3.0,
    'B-': 2.7,
    'C+': 2.3,
    C: 2.0,
    D: 1.0,
    E: 0.0,
  };
  const point = map[norm] ?? 0;
  return { point, passed: norm !== 'D' && norm !== 'E' && point >= 2.0 };
}

export function computeCourseStats(courses: CourseEntity[], targetTotalCredits = 144) {
  const graded = courses.filter((c) => c.status === 'lulus' || c.status === 'tidak_lulus' || c.finalScore > 0);
  const totalTakenCredits = courses.reduce((s, c) => s + (c.credits || 0), 0);
  const passedCourses = graded.filter((c) => c.isPassed || c.status === 'lulus');
  const failedCourses = graded.filter((c) => !c.isPassed && c.status !== 'aktif' && c.status !== 'rencana');
  const passedCredits = passedCourses.reduce((s, c) => s + (c.credits || 0), 0);
  const failedCredits = failedCourses.reduce((s, c) => s + (c.credits || 0), 0);

  let weightedSum = 0;
  let gradedCredits = 0;
  for (const c of graded) {
    weightedSum += (c.gradePoint || 0) * (c.credits || 0);
    gradedCredits += c.credits || 0;
  }
  const ipk = gradedCredits > 0 ? Number((weightedSum / gradedCredits).toFixed(2)) : 0;

  const bySemester = new Map<number, { semester: number; credits: number; weighted: number; ips: number; count: number }>();
  for (const c of courses) {
    const entry = bySemester.get(c.semester) || { semester: c.semester, credits: 0, weighted: 0, ips: 0, count: 0 };
    entry.count += 1;
    if (c.status === 'lulus' || c.status === 'tidak_lulus' || c.finalScore > 0) {
      entry.credits += c.credits || 0;
      entry.weighted += (c.gradePoint || 0) * (c.credits || 0);
    }
    bySemester.set(c.semester, entry);
  }
  const semesterStats = [...bySemester.values()]
    .sort((a, b) => a.semester - b.semester)
    .map((s) => ({
      ...s,
      ips: s.credits > 0 ? Number((s.weighted / s.credits).toFixed(2)) : 0,
    }));

  const latestIps = semesterStats.length > 0 ? semesterStats[semesterStats.length - 1].ips : 0;
  const progressPct = targetTotalCredits > 0 ? Math.min(100, Math.round((passedCredits / targetTotalCredits) * 100)) : 0;

  return {
    totalTakenCredits,
    passedCredits,
    failedCredits,
    gradedCredits,
    ipk,
    latestIps,
    progressPct,
    passedCourses,
    failedCourses,
    semesterStats,
  };
}

export interface ScheduleTermInfo {
  semester: number;
  academicYear: string;
  key: string;
  label: string;
}

export function resolveScheduleTerm(
  s: Pick<CourseScheduleEntity, 'courseId' | 'notes'> & Partial<Pick<CourseScheduleEntity, 'semester' | 'academicYear'>>,
  courseMap?: Map<string, Pick<CourseEntity, 'semester' | 'academicYear'>>,
): ScheduleTermInfo {
  const linked = s.courseId && courseMap ? courseMap.get(s.courseId) : undefined;
  const explicitYear = (s.academicYear || '').trim();
  const hasExplicitTerm = Boolean(explicitYear);

  let semester = hasExplicitTerm
    ? (typeof s.semester === 'number' && s.semester >= 1 ? s.semester : (linked?.semester ?? 1))
    : (linked?.semester ?? 0);
  let academicYear = explicitYear || (linked?.academicYear || '').trim();

  if (!semester || !academicYear) {
    const notes = s.notes || '';
    if (!academicYear) {
      const yearMatch = notes.match(/\b(20\d{2}\s*\/\s*20\d{2})\b/);
      if (yearMatch) academicYear = yearMatch[1].replace(/\s+/g, '');
    }
    if (!semester) {
      const semNumMatch = notes.match(/sem(?:ester)?\s*(\d+)/i);
      if (semNumMatch) {
        semester = Number(semNumMatch[1]) || 0;
      } else if (/sem(?:ester)?\s*genap/i.test(notes)) {
        semester = 2;
      } else if (/sem(?:ester)?\s*ganjil/i.test(notes)) {
        semester = 1;
      }
    }
  }

  const finalSem = semester >= 1 ? semester : (typeof s.semester === 'number' && s.semester >= 1 ? s.semester : 1);
  return {
    semester: finalSem,
    academicYear,
    key: `${finalSem}|${academicYear}`,
    label: academicYear ? `Sem ${finalSem} • ${academicYear}` : `Sem ${finalSem}`,
  };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n) || 0);
  return h * 60 + m;
}

export interface ScheduleLiveStatus {
  state: 'live' | 'upcoming' | 'done';
  label: string;
  detail: string;
}

export function getTodayDayNum(now = new Date()): number {
  const d = now.getDay();
  return d === 0 ? 7 : d;
}

export function formatTimeWib(now = new Date()): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatFullDateId(now = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

function getAcademicTermParityForDate(now: Date): { academicYear: string; isOdd: boolean } {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan .. 11 = Dec
  if (month >= 7) {
    return { academicYear: `${year}/${year + 1}`, isOdd: true };
  }
  if (month === 0) {
    return { academicYear: `${year - 1}/${year}`, isOdd: true };
  }
  return { academicYear: `${year - 1}/${year}`, isOdd: false };
}

export function resolveCurrentScheduleTerm<T extends ScheduleTermInfo>(
  termOptions: T[],
  agendas: Array<Pick<AcademicAgendaEntity, 'semester' | 'startDate' | 'endDate'>>,
  profileActiveSemester?: number,
  now = new Date(),
): T | null {
  if (termOptions.length === 0) return null;

  const nowTs = now.getTime();
  const semRanges = new Map<number, { minStart: number; maxEnd: number }>();
  for (const ag of agendas) {
    if (!ag.semester) continue;
    const startTs = new Date(ag.startDate).getTime();
    const endTs = new Date(ag.endDate || ag.startDate).getTime();
    if (Number.isNaN(startTs) || Number.isNaN(endTs)) continue;
    const prev = semRanges.get(ag.semester);
    if (prev) {
      prev.minStart = Math.min(prev.minStart, startTs);
      prev.maxEnd = Math.max(prev.maxEnd, endTs);
    } else {
      semRanges.set(ag.semester, { minStart: startTs, maxEnd: endTs });
    }
  }

  for (const opt of termOptions) {
    const range = semRanges.get(opt.semester);
    if (range && nowTs >= range.minStart - 86400000 && nowTs <= range.maxEnd + 86400000) {
      return opt;
    }
  }

  const candidate = getAcademicTermParityForDate(now);
  const byCalendar = termOptions.find(
    (opt) =>
      opt.academicYear === candidate.academicYear &&
      (opt.semester % 2 === 1) === candidate.isOdd,
  );
  if (byCalendar) return byCalendar;

  if (profileActiveSemester) {
    const byProfile = termOptions.find((opt) => opt.semester === profileActiveSemester);
    if (byProfile) return byProfile;
  }

  return termOptions[termOptions.length - 1];
}

export function getScheduleLiveStatus(
  s: Pick<CourseScheduleEntity, 'dayOfWeek' | 'startTime' | 'endTime'>,
  now = new Date(),
): ScheduleLiveStatus | null {
  if (s.dayOfWeek !== getTodayDayNum(now)) return null;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = toMinutes(s.startTime);
  const endMin = toMinutes(s.endTime);

  if (nowMin >= startMin && nowMin < endMin) {
    return {
      state: 'live',
      label: 'Sedang Berlangsung',
      detail: `Sisa ${endMin - nowMin} mnt`,
    };
  }
  if (nowMin < startMin) {
    const diff = startMin - nowMin;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return {
      state: 'upcoming',
      label: 'Akan Datang',
      detail: h > 0 ? `Mulai ${h}j ${m}m lagi` : `Mulai ${m} mnt lagi`,
    };
  }
  return {
    state: 'done',
    label: 'Sudah Selesai',
    detail: 'Selesai',
  };
}

export function detectScheduleConflicts(
  schedules: CourseScheduleEntity[],
  courseMap?: Map<string, Pick<CourseEntity, 'semester' | 'academicYear'>>,
): Set<string> {
  const conflicts = new Set<string>();
  const terms = schedules.map((s) => resolveScheduleTerm(s, courseMap));
  for (let i = 0; i < schedules.length; i++) {
    for (let j = i + 1; j < schedules.length; j++) {
      const a = schedules[i];
      const b = schedules[j];
      const termA = terms[i];
      const termB = terms[j];
      if (termA.semester !== termB.semester) continue;
      if (termA.academicYear && termB.academicYear && termA.academicYear !== termB.academicYear) continue;
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (a.scheduleType === 'pengganti' && b.scheduleType === 'pengganti' && a.substituteDate !== b.substituteDate) continue;
      const aStart = toMinutes(a.startTime);
      const aEnd = toMinutes(a.endTime);
      const bStart = toMinutes(b.startTime);
      const bEnd = toMinutes(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

export async function readAttachmentFromFile(file: File, maxBytes = 2.5 * 1024 * 1024): Promise<AcademicAttachment> {
  if (file.size > maxBytes) {
    throw new Error(`Ukuran file "${file.name}" melebihi batas ${(maxBytes / (1024 * 1024)).toFixed(1)} MB.`);
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Gagal membaca file "${file.name}"`));
    reader.readAsDataURL(file);
  });
  return {
    id: newId(),
    name: file.name,
    url: null,
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
    dataUrl,
    uploadedAt: new Date().toISOString(),
  };
}

export function downloadAttachment(att: AcademicAttachment) {
  if (att.url) {
    window.open(att.url, '_blank', 'noopener,noreferrer');
    return;
  }
  if (!att.dataUrl) return;
  const a = document.createElement('a');
  a.href = att.dataUrl;
  a.download = att.name || 'lampiran';
  a.click();
}

export function nextOccurrenceForDayOfWeek(dayOfWeek: number, timeHHmm: string): Date {
  const now = new Date();
  const targetJsDay = dayOfWeek % 7; // 1(Sen)..6(Sab), 7->0(Min)
  const diff = (targetJsDay - now.getDay() + 7) % 7;
  const d = new Date(now);
  d.setDate(now.getDate() + diff);
  const [h, m] = timeHHmm.split(':').map((n) => Number(n) || 0);
  d.setHours(h, m, 0, 0);
  if (d.getTime() < now.getTime() - 3600 * 1000) {
    d.setDate(d.getDate() + 7);
  }
  return d;
}

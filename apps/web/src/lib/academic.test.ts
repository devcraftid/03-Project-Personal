import type { CourseEntity, CourseScheduleEntity } from '@mylife/shared';
import { describe, expect, it } from 'vitest';
import { detectScheduleConflicts, resolveScheduleTerm } from './academic';

function makeSchedule(overrides: Partial<CourseScheduleEntity>): CourseScheduleEntity {
  const now = '2026-01-01T00:00:00.000Z';
  return {
    id: 'sched-1',
    userId: 'user-1',
    courseId: null,
    courseName: 'Algoritma',
    semester: 1,
    academicYear: '',
    lecturer: 'Dosen',
    dayOfWeek: 1,
    startTime: '18:20',
    endTime: '20:00',
    room: 'V.303',
    building: 'Viktor',
    onlineLink: '',
    notes: '',
    scheduleType: 'reguler',
    substituteDate: null,
    reminderMinutes: 15,
    calendarEventId: null,
    isArchived: false,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

describe('schedule term grouping and conflict detection', () => {
  it('does not treat overlapping hours in different semesters as conflicts', () => {
    const sem1 = makeSchedule({
      id: 'sem-1',
      courseName: 'PTI',
      semester: 1,
      academicYear: '2023/2024',
      dayOfWeek: 1,
      startTime: '18:20',
      endTime: '20:00',
    });
    const sem2 = makeSchedule({
      id: 'sem-2',
      courseName: 'Pengantar Aplikasi Komputer',
      semester: 2,
      academicYear: '2023/2024',
      dayOfWeek: 1,
      startTime: '18:20',
      endTime: '20:00',
    });

    const conflicts = detectScheduleConflicts([sem1, sem2]);
    expect(conflicts.size).toBe(0);
  });

  it('detects conflicts only when semester and academic year match on the same day', () => {
    const a = makeSchedule({
      id: 'sem2-a',
      courseName: 'Komunikasi Data',
      semester: 2,
      academicYear: '2023/2024',
      dayOfWeek: 1,
      startTime: '18:20',
      endTime: '20:00',
    });
    const b = makeSchedule({
      id: 'sem2-b',
      courseName: 'Praktikum Komunikasi Data',
      semester: 2,
      academicYear: '2023/2024',
      dayOfWeek: 1,
      startTime: '19:00',
      endTime: '21:00',
    });
    const otherYear = makeSchedule({
      id: 'sem2-next-year',
      courseName: 'Struktur Data',
      semester: 2,
      academicYear: '2024/2025',
      dayOfWeek: 1,
      startTime: '18:20',
      endTime: '20:00',
    });

    const conflicts = detectScheduleConflicts([a, b, otherYear]);
    expect(conflicts.has('sem2-a')).toBe(true);
    expect(conflicts.has('sem2-b')).toBe(true);
    expect(conflicts.has('sem2-next-year')).toBe(false);
  });

  it('falls back to linked course semester/year when schedule row lacks explicit academicYear', () => {
    const courseMap = new Map<string, Pick<CourseEntity, 'semester' | 'academicYear'>>([
      ['course-2', { semester: 2, academicYear: '2023/2024' }],
    ]);
    const legacySem2 = makeSchedule({
      id: 'legacy-2',
      courseId: 'course-2',
      semester: 1,
      academicYear: '',
    });

    const term = resolveScheduleTerm(legacySem2, courseMap);
    expect(term.semester).toBe(2);
    expect(term.academicYear).toBe('2023/2024');
  });
});

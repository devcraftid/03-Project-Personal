import type { CourseEntity, CourseScheduleEntity } from '@mylife/shared';
import { describe, expect, it } from 'vitest';
import { detectScheduleConflicts, getScheduleLiveStatus, resolveCurrentScheduleTerm, resolveScheduleTerm } from './academic';
import { getDateHolidayInfo, getWeekDatesFromOffset } from './holidays';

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

  it('picks current semester by agenda date range and computes live class status', () => {
    const terms = [
      { semester: 5, academicYear: '2025/2026', key: '5|2025/2026', label: 'Sem 5 • 2025/2026' },
      { semester: 6, academicYear: '2025/2026', key: '6|2025/2026', label: 'Sem 6 • 2025/2026' },
    ];
    const agendas = [
      { semester: 6, startDate: '2026-03-02T08:00:00+07:00', endDate: '2026-07-04T17:00:00+07:00' },
    ];
    const midSem6 = new Date('2026-05-11T19:00:00+07:00'); // Senin
    const picked = resolveCurrentScheduleTerm(terms, agendas, 7, midSem6);
    expect(picked?.semester).toBe(6);

    const liveStatus = getScheduleLiveStatus(
      { dayOfWeek: 1, startTime: '18:20', endTime: '20:00' },
      midSem6,
    );
    expect(liveStatus?.state).toBe('live');
  });

  it('flags Indonesian national holidays, Sundays, and custom academic libur with notes', () => {
    const natal = getDateHolidayInfo('2026-12-25');
    expect(natal.isRedDate).toBe(true);
    expect(natal.isHoliday).toBe(true);
    expect(natal.primaryTitle).toContain('Natal');
    expect(natal.primaryNote.length).toBeGreaterThan(10);

    const cuti = getDateHolidayInfo('2026-12-24');
    expect(cuti.isRedDate).toBe(true);
    expect(cuti.items[0].badge).toBe('Cuti Bersama');

    const sunday = getDateHolidayInfo('2026-12-20');
    expect(sunday.isRedDate).toBe(true);
    expect(sunday.isSunday).toBe(true);

    const customLibur = getDateHolidayInfo('2026-12-29', [
      {
        title: 'Libur Kampus Akhir Tahun',
        category: 'libur',
        startDate: '2026-12-29T08:00:00+07:00',
        endDate: '2026-12-30T17:00:00+07:00',
        notes: 'Kegiatan perkuliahan diliburkan oleh rektorat.',
      },
    ]);
    expect(customLibur.isHoliday).toBe(true);
    expect(customLibur.primaryNote).toContain('rektorat');

    const week = getWeekDatesFromOffset(new Date('2026-12-18T12:00:00+07:00'), 1);
    expect(week[0].ymd).toBe('2026-12-21');
    expect(week[4].ymd).toBe('2026-12-25');
  });
});

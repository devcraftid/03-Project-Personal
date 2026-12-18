import type { AcademicAgendaEntity } from '@mylife/shared';

export interface HolidayEntry {
  date: string; // YYYY-MM-DD
  title: string;
  kind: 'libur_nasional' | 'cuti_bersama';
  description: string;
}

export interface DateHolidayDetail {
  title: string;
  badge: string;
  note: string;
  kind: 'nasional' | 'cuti' | 'akademik' | 'minggu';
}

export interface DateHolidayInfo {
  ymd: string;
  isRedDate: boolean;
  isSunday: boolean;
  isHoliday: boolean;
  items: DateHolidayDetail[];
  primaryTitle: string;
  primaryNote: string;
}

/**
 * Sumber resmi: SKB 3 Menteri RI tentang Hari Libur Nasional & Cuti Bersama
 * Tahun 2026 (SKB No. 1497/2025, 2/2025, 5/2025) & Tahun 2027 (SKB No. 1205/2026, 3/2026, 2/2026).
 */
export const INDONESIAN_HOLIDAYS: HolidayEntry[] = [
  // 2026 - Hari Libur Nasional
  { date: '2026-01-01', title: 'Tahun Baru 2026 Masehi', kind: 'libur_nasional', description: 'Hari Libur Nasional resmi dalam rangka pergantian Tahun Baru Masehi 2026.' },
  { date: '2026-01-16', title: 'Isra Mikraj Nabi Muhammad SAW', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati perjalanan spiritual Isra Mikraj Nabi Muhammad SAW.' },
  { date: '2026-02-16', title: 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional sesuai SKB 3 Menteri menjelang Tahun Baru Imlek 2577 Kongzili.' },
  { date: '2026-02-17', title: 'Tahun Baru Imlek 2577 Kongzili', kind: 'libur_nasional', description: 'Hari Libur Nasional perayaan Tahun Baru Imlek 2577 Kongzili.' },
  { date: '2026-03-18', title: 'Cuti Bersama Hari Suci Nyepi 1948', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional sesuai SKB 3 Menteri menjelang Hari Suci Nyepi Tahun Baru Saka 1948.' },
  { date: '2026-03-19', title: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan umat Hindu memperingati Tahun Baru Saka 1948.' },
  { date: '2026-03-20', title: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri dalam rangka Hari Raya Idulfitri 1447 Hijriah.' },
  { date: '2026-03-21', title: 'Hari Raya Idulfitri 1447 Hijriah (Hari ke-1)', kind: 'libur_nasional', description: 'Hari Libur Nasional Hari Raya Idulfitri 1447 H (1 Syawal).' },
  { date: '2026-03-22', title: 'Hari Raya Idulfitri 1447 Hijriah (Hari ke-2)', kind: 'libur_nasional', description: 'Hari Libur Nasional Hari Raya Idulfitri 1447 H hari kedua.' },
  { date: '2026-03-23', title: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri setelah Hari Raya Idulfitri 1447 Hijriah.' },
  { date: '2026-03-24', title: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri rangkaian libur Hari Raya Idulfitri 1447 H.' },
  { date: '2026-04-03', title: 'Wafat Yesus Kristus (Jumat Agung)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Wafat Yesus Kristus.' },
  { date: '2026-04-05', title: 'Hari Kebangkitan Yesus Kristus (Paskah)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Hari Paskah.' },
  { date: '2026-05-01', title: 'Hari Buruh Internasional', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Hari Buruh Sedunia (May Day).' },
  { date: '2026-05-14', title: 'Kenaikan Yesus Kristus', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Kenaikan Yesus Kristus.' },
  { date: '2026-05-15', title: 'Cuti Bersama Kenaikan Yesus Kristus', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri setelah Hari Kenaikan Yesus Kristus.' },
  { date: '2026-05-27', title: 'Hari Raya Iduladha 1447 Hijriah', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Hari Raya Kurban (Iduladha 1447 H).' },
  { date: '2026-05-28', title: 'Cuti Bersama Iduladha 1447 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri setelah Hari Raya Iduladha 1447 H.' },
  { date: '2026-05-31', title: 'Hari Raya Waisak 2570 BE', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan umat Buddha memperingati Hari Tri Suci Waisak 2570 BE.' },
  { date: '2026-06-01', title: 'Hari Lahir Pancasila', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Hari Lahir Pancasila.' },
  { date: '2026-06-16', title: '1 Muharam Tahun Baru Islam 1448 H', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Tahun Baru Islam 1 Muharam 1448 Hijriah.' },
  { date: '2026-08-17', title: 'Hari Kemerdekaan Republik Indonesia', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Proklamasi Kemerdekaan RI ke-81 (17 Agustus 1945).' },
  { date: '2026-08-25', title: 'Maulid Nabi Muhammad SAW', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati hari kelahiran Nabi Muhammad SAW.' },
  { date: '2026-12-24', title: 'Cuti Bersama Hari Raya Natal', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional sesuai SKB 3 Menteri menjelang Hari Raya Natal.' },
  { date: '2026-12-25', title: 'Hari Raya Natal (Kelahiran Yesus Kristus)', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Kelahiran Yesus Kristus (Hari Raya Natal).' },

  // 2027 - Hari Libur Nasional & Cuti Bersama
  { date: '2027-01-01', title: 'Tahun Baru 2027 Masehi', kind: 'libur_nasional', description: 'Hari Libur Nasional resmi dalam rangka pergantian Tahun Baru Masehi 2027.' },
  { date: '2027-01-05', title: 'Isra Mikraj Nabi Muhammad SAW 1448 H', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Isra Mikraj Nabi Muhammad SAW 1448 H.' },
  { date: '2027-02-05', title: 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional sesuai SKB 3 Menteri menjelang Tahun Baru Imlek 2578 Kongzili.' },
  { date: '2027-02-06', title: 'Tahun Baru Imlek 2578 Kongzili', kind: 'libur_nasional', description: 'Hari Libur Nasional perayaan Tahun Baru Imlek 2578 Kongzili.' },
  { date: '2027-03-08', title: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan umat Hindu memperingati Tahun Baru Saka 1949.' },
  { date: '2027-03-09', title: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri menjelang Hari Raya Idulfitri 1448 Hijriah.' },
  { date: '2027-03-10', title: 'Hari Raya Idulfitri 1448 Hijriah (Hari ke-1)', kind: 'libur_nasional', description: 'Hari Libur Nasional Hari Raya Idulfitri 1448 H (1 Syawal).' },
  { date: '2027-03-11', title: 'Hari Raya Idulfitri 1448 Hijriah (Hari ke-2)', kind: 'libur_nasional', description: 'Hari Libur Nasional Hari Raya Idulfitri 1448 H hari kedua.' },
  { date: '2027-03-12', title: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri setelah Hari Raya Idulfitri 1448 H.' },
  { date: '2027-03-15', title: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri rangkaian libur Idulfitri 1448 H.' },
  { date: '2027-03-25', title: 'Cuti Bersama Wafat Yesus Kristus', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional sesuai SKB 3 Menteri menjelang Wafat Yesus Kristus.' },
  { date: '2027-03-26', title: 'Wafat Yesus Kristus (Jumat Agung)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Wafat Yesus Kristus.' },
  { date: '2027-03-28', title: 'Kebangkitan Yesus Kristus (Paskah)', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Hari Paskah.' },
  { date: '2027-05-01', title: 'Hari Buruh Internasional', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Hari Buruh Sedunia (May Day).' },
  { date: '2027-05-06', title: 'Kenaikan Yesus Kristus', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Kenaikan Yesus Kristus.' },
  { date: '2027-05-17', title: 'Hari Raya Iduladha 1448 Hijriah', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan memperingati Hari Raya Iduladha 1448 H.' },
  { date: '2027-05-18', title: 'Cuti Bersama Iduladha 1448 H', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri setelah Hari Raya Iduladha 1448 H.' },
  { date: '2027-05-19', title: 'Cuti Bersama Hari Raya Waisak 2571 BE', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri menjelang Hari Raya Waisak 2571 BE.' },
  { date: '2027-05-20', title: 'Hari Raya Waisak 2571 BE', kind: 'libur_nasional', description: 'Hari Libur Nasional keagamaan umat Buddha memperingati Hari Waisak 2571 BE.' },
  { date: '2027-06-01', title: 'Hari Lahir Pancasila', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Hari Lahir Pancasila.' },
  { date: '2027-06-06', title: '1 Muharam Tahun Baru Islam 1449 H', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Tahun Baru Islam 1 Muharam 1449 Hijriah.' },
  { date: '2027-08-15', title: 'Maulid Nabi Muhammad SAW', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati hari kelahiran Nabi Muhammad SAW.' },
  { date: '2027-08-17', title: 'Hari Kemerdekaan Republik Indonesia', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Proklamasi Kemerdekaan RI ke-82 (17 Agustus 1945).' },
  { date: '2027-12-24', title: 'Cuti Bersama Hari Raya Natal', kind: 'cuti_bersama', description: 'Cuti Bersama Nasional SKB 3 Menteri menjelang Hari Raya Natal.' },
  { date: '2027-12-25', title: 'Hari Raya Natal (Kelahiran Yesus Kristus)', kind: 'libur_nasional', description: 'Hari Libur Nasional memperingati Kelahiran Yesus Kristus (Hari Raya Natal).' },
];

const FIXED_ANNUAL_HOLIDAYS: Array<{ mmdd: string; title: string; description: string }> = [
  { mmdd: '01-01', title: 'Tahun Baru Masehi', description: 'Hari Libur Nasional tetap setiap tanggal 1 Januari.' },
  { mmdd: '05-01', title: 'Hari Buruh Internasional', description: 'Hari Libur Nasional tetap setiap tanggal 1 Mei.' },
  { mmdd: '06-01', title: 'Hari Lahir Pancasila', description: 'Hari Libur Nasional tetap setiap tanggal 1 Juni.' },
  { mmdd: '08-17', title: 'Hari Kemerdekaan Republik Indonesia', description: 'Hari Libur Nasional tetap setiap tanggal 17 Agustus.' },
  { mmdd: '12-25', title: 'Hari Raya Natal', description: 'Hari Libur Nasional tetap setiap tanggal 25 Desember.' },
];

const HOLIDAY_BY_DATE = new Map<string, HolidayEntry[]>();
for (const h of INDONESIAN_HOLIDAYS) {
  const arr = HOLIDAY_BY_DATE.get(h.date) ?? [];
  arr.push(h);
  HOLIDAY_BY_DATE.set(h.date, arr);
}

export function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map((n) => Number(n) || 1);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function getWeekDatesFromOffset(baseNow = new Date(), weekOffset = 0): Array<{ dayOfWeek: number; date: Date; ymd: string }> {
  const jsDay = baseNow.getDay();
  const todayDayNum = jsDay === 0 ? 7 : jsDay;
  const monday = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate() - (todayDayNum - 1) + weekOffset * 7, 12, 0, 0);
  const res: Array<{ dayOfWeek: number; date: Date; ymd: string }> = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 12, 0, 0);
    res.push({
      dayOfWeek: i + 1,
      date: dt,
      ymd: toLocalYmd(dt),
    });
  }
  return res;
}

export function formatShortDateId(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function getDateHolidayInfo(
  dateOrYmd: Date | string,
  academicAgendas: Array<Pick<AcademicAgendaEntity, 'title' | 'category' | 'startDate' | 'endDate' | 'notes'>> = [],
): DateHolidayInfo {
  const date = typeof dateOrYmd === 'string' ? parseLocalYmd(dateOrYmd) : dateOrYmd;
  const ymd = typeof dateOrYmd === 'string' ? dateOrYmd : toLocalYmd(date);
  const isSunday = date.getDay() === 0;
  const items: DateHolidayDetail[] = [];

  const exactList = HOLIDAY_BY_DATE.get(ymd) ?? [];
  for (const h of exactList) {
    items.push({
      title: h.title,
      badge: h.kind === 'libur_nasional' ? 'Libur Nasional' : 'Cuti Bersama',
      note: h.description,
      kind: h.kind === 'libur_nasional' ? 'nasional' : 'cuti',
    });
  }

  if (exactList.length === 0) {
    const mmdd = ymd.slice(5);
    const year = Number(ymd.slice(0, 4));
    if (year < 2026 || year > 2027) {
      const fixed = FIXED_ANNUAL_HOLIDAYS.find((f) => f.mmdd === mmdd);
      if (fixed) {
        items.push({
          title: fixed.title,
          badge: 'Libur Nasional',
          note: fixed.description,
          kind: 'nasional',
        });
      }
    }
  }

  for (const ag of academicAgendas) {
    if (ag.category !== 'libur') continue;
    const startYmd = toLocalYmd(new Date(ag.startDate));
    const endYmd = toLocalYmd(new Date(ag.endDate || ag.startDate));
    if (ymd >= startYmd && ymd <= endYmd) {
      items.push({
        title: ag.title,
        badge: 'Libur Akademik',
        note: ag.notes?.trim() || 'Jadwal libur akademik kampus sesuai kalender akademik.',
        kind: 'akademik',
      });
    }
  }

  if (isSunday) {
    items.push({
      title: 'Hari Minggu',
      badge: 'Akhir Pekan',
      note: 'Tanggal merah rutin akhir pekan (hari Minggu); tidak ada perkuliahan reguler.',
      kind: 'minggu',
    });
  }

  const isHoliday = items.some((i) => i.kind !== 'minggu');
  const isRedDate = items.length > 0;
  const primary = items[0];

  return {
    ymd,
    isRedDate,
    isSunday,
    isHoliday,
    items,
    primaryTitle: primary?.title ?? '',
    primaryNote: primary?.note ?? '',
  };
}

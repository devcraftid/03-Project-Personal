import { useLiveQuery } from 'dexie-react-hooks';
import {
  Award,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  CreditCard,
  FileCheck2,
  Flag,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/dexie';
import { useEntityList } from '@/hooks/useEntities';
import {
  AGENDA_CATEGORY_LABELS,
  ASSIGNMENT_STATUS_LABELS,
  computeCourseStats,
  DAY_NAMES,
  EXAM_TYPE_LABELS,
  formatFullDateId,
  formatTimeWib,
  getDayCardTheme,
  getScheduleLiveStatus,
  getSemesterBadgeClass,
  getTodayDayNum,
  resolveCurrentScheduleTerm,
  resolveScheduleTerm,
} from '@/lib/academic';
import { getDateHolidayInfo } from '@/lib/holidays';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

export function AcademicDashboardPage() {
  const { user } = useAuth();
  const profiles = useEntityList('studentProfiles');
  const courses = useEntityList('courses');
  const schedules = useEntityList('courseSchedules');
  const assignments = useEntityList('academicAssignments');
  const exams = useEntityList('academicExams');
  const agendas = useEntityList('academicAgendas');
  const advisings = useEntityList('academicAdvisings');
  const adminRecords = useEntityList('academicAdminRecords');

  const profile = profiles[0] ?? null;
  const activeSemester = profile?.activeSemester ?? 1;
  const targetCredits = profile?.targetCredits ?? 144;
  const targetGradYear = profile?.targetGraduationYear ?? 2028;

  const stats = useMemo(() => computeCourseStats(courses, targetCredits), [courses, targetCredits]);

  const activeCourses = useMemo(
    () => courses.filter((c) => c.status === 'aktif' || c.semester === activeSemester),
    [courses, activeSemester],
  );

  const pendingAssignments = useMemo(
    () =>
      assignments
        .filter((a) => a.status !== 'selesai' && a.status !== 'sudah_dikumpulkan')
        .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    [assignments],
  );

  const upcomingExams = useMemo(
    () =>
      exams
        .filter((e) => e.status !== 'selesai')
        .sort((a, b) => a.examDate.localeCompare(b.examDate)),
    [exams],
  );

  const upcomingAdvisings = useMemo(
    () =>
      advisings
        .filter((a) => a.status === 'terjadwal')
        .sort((a, b) => a.consultDate.localeCompare(b.consultDate)),
    [advisings],
  );

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const todayDayNum = getTodayDayNum(now);
  const todayHoliday = useMemo(() => getDateHolidayInfo(now, agendas), [now, agendas]);
  const activeScheduleTerm = useMemo(() => {
    const map = new Map<string, { key: string; semester: number; academicYear: string; label: string }>();
    for (const s of schedules) {
      const term = resolveScheduleTerm(s, courseMap);
      if (!map.has(term.key)) map.set(term.key, term);
    }
    const opts = Array.from(map.values()).sort(
      (a, b) => a.semester - b.semester || a.academicYear.localeCompare(b.academicYear),
    );
    return resolveCurrentScheduleTerm(opts, agendas, activeSemester, now);
  }, [schedules, courseMap, agendas, activeSemester, now]);

  const todayClasses = useMemo(
    () =>
      schedules
        .filter((s) => {
          if (s.dayOfWeek !== todayDayNum) return false;
          if (!activeScheduleTerm) return true;
          const term = resolveScheduleTerm(s, courseMap);
          return term.key === activeScheduleTerm.key;
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedules, courseMap, todayDayNum, activeScheduleTerm],
  );

  const weekAgendas = useMemo(() => {
    const now = Date.now();
    const weekLater = now + 7 * 86400000;
    return agendas
      .filter((ag) => {
        const ts = new Date(ag.startDate).getTime();
        return ts >= now - 86400000 && ts <= weekLater;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [agendas]);

  const unpaidUkt = useMemo(
    () => adminRecords.filter((r) => r.recordKind === 'ukt' && r.status !== 'lunas'),
    [adminRecords],
  );

  const academicLogs =
    useLiveQuery(async () => {
      if (!user) return [];
      const academicTypes = new Set([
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
      ]);
      const logs = await db.activityLogs.where('userId').equals(user.id).reverse().sortBy('createdAt');
      return logs.filter((l) => academicTypes.has(l.entityType)).slice(0, 6);
    }, [user?.id], []) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" /> Dashboard Akademik
          </h1>
          <p className="text-sm text-muted-foreground">
            {profile ? `${profile.fullName} • ${profile.nim || 'NIM belum diisi'} • ${profile.studyProgram || 'Mahasiswa'}` : 'Ringkasan seluruh aktivitas akademik, IPS/IPK, jadwal, tugas, ujian, dan bimbingan.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/academic/profile"
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Profil Mahasiswa
          </Link>
          <Link
            to="/academic/courses"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Kelola Mata Kuliah
          </Link>
        </div>
      </div>

      {/* KPI Utama */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">IPK Terakhir</p>
            <p className="text-2xl font-bold text-primary mt-1">{stats.ipk.toFixed(2)}</p>
            <p className="text-[11px] text-muted-foreground">IPS Berjalan: {stats.latestIps.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Progres SKS</p>
            <p className="text-2xl font-bold mt-1">{stats.passedCredits}/{targetCredits}</p>
            <p className="text-[11px] text-muted-foreground">Ditempuh: {stats.totalTakenCredits} SKS ({stats.progressPct}%)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Semester Saat Ini</p>
            <p className="text-2xl font-bold mt-1">Sem {activeSemester}</p>
            <p className="text-[11px] text-muted-foreground">{activeCourses.length} MK Aktif</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Tugas Belum Selesai</p>
            <p className="text-2xl font-bold text-amber-500 mt-1">{pendingAssignments.length}</p>
            <p className="text-[11px] text-muted-foreground">Total tugas: {assignments.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Ujian & Bimbingan</p>
            <p className="text-2xl font-bold mt-1">{upcomingExams.length} / {upcomingAdvisings.length}</p>
            <p className="text-[11px] text-muted-foreground">Ujian / Bimbingan mendatang</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Target Kelulusan</p>
            <p className="text-2xl font-bold text-emerald-500 mt-1">{targetGradYear}</p>
            <p className="text-[11px] text-muted-foreground">Progres kuliah {stats.progressPct}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Grafik Perkembangan IPK & Penyelesaian SKS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" /> Grafik Perkembangan IPS per Semester
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.semesterStats.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                Tambahkan mata kuliah & nilai pada menu Nilai, IPK & IPS untuk melihat grafik.
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.semesterStats.map((s) => (
                  <div key={s.semester} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Semester {s.semester} ({s.credits} SKS dinilai)</span>
                      <span className="font-semibold">IPS {s.ips.toFixed(2)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, (s.ips / 4) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-emerald-500" /> Penyelesaian SKS ({stats.passedCredits} / {targetCredits} SKS)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span>Persentase Kelulusan SKS</span>
                <span className="font-bold">{stats.progressPct}%</span>
              </div>
              <div className="h-3 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${stats.progressPct}%` }}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">Sudah Lulus</p>
                <p className="text-base font-bold text-emerald-500">{stats.passedCredits} SKS</p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">Belum Lulus</p>
                <p className="text-base font-bold text-rose-500">{stats.failedCredits} SKS</p>
              </div>
              <div className="rounded-lg border p-2.5">
                <p className="text-muted-foreground">Sisa Target</p>
                <p className="text-base font-bold">{Math.max(0, targetCredits - stats.passedCredits)} SKS</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Widget Jadwal Hari Ini, Tugas Terdekat, Ujian Terdekat */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> Kuliah Hari Ini ({DAY_NAMES[todayDayNum]})
              </CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {formatFullDateId(now)} • {formatTimeWib(now)} WIB {activeScheduleTerm ? `• ${activeScheduleTerm.label}` : ''}
              </p>
            </div>
            <Link to="/academic/schedule" className="text-xs text-primary hover:underline shrink-0">Jadwal</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {todayHoliday.isRedDate && (
              <div className="rounded-lg border border-rose-300/70 dark:border-rose-500/30 bg-rose-500/10 p-2.5 text-xs space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                  <Flag className="h-3.5 w-3.5 shrink-0" />
                  <span>Tanggal Merah: {todayHoliday.primaryTitle}</span>
                </div>
                <p className="text-rose-800/85 dark:text-rose-200/85">{todayHoliday.primaryNote}</p>
              </div>
            )}
            {todayClasses.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Tidak ada jadwal kuliah hari ini {activeScheduleTerm ? `(${activeScheduleTerm.label})` : ''}.
              </p>
            ) : (
              todayClasses.map((s) => {
                const term = resolveScheduleTerm(s, courseMap);
                const theme = getDayCardTheme(s.dayOfWeek);
                const live = getScheduleLiveStatus(s, now);
                return (
                  <div key={s.id} className={`rounded-lg border p-2.5 text-xs space-y-1 ${theme.itemCard}`}>
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span className="swipe-x min-w-0">{s.courseName}</span>
                      <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold shrink-0 ${theme.timePill}`}>
                        {s.startTime}-{s.endTime}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                      {live && (
                        <Badge
                          variant={live.state === 'live' ? 'success' : live.state === 'upcoming' ? 'default' : 'secondary'}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {live.state === 'live' ? `● ${live.label} (${live.detail})` : live.detail}
                        </Badge>
                      )}
                      <span className={`inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-semibold ${getSemesterBadgeClass(term.semester)}`}>
                        {term.label}
                      </span>
                      <span>{s.room || 'Ruang belum diatur'} {s.building ? `• ${s.building}` : ''} • {s.lecturer || '-'}</span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-amber-500" /> Tugas Tenggat Terdekat
            </CardTitle>
            <Link to="/academic/assignments" className="text-xs text-primary hover:underline">Semua</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingAssignments.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Semua tugas kuliah sudah selesai.</p>
            ) : (
              pendingAssignments.slice(0, 5).map((a) => (
                <div key={a.id} className="rounded-lg border p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold swipe-x min-w-0">{a.title}</span>
                    <Badge variant="warning" className="shrink-0">{ASSIGNMENT_STATUS_LABELS[a.status] || a.status}</Badge>
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    {a.courseName || 'Umum'} • Tenggat {formatDateTime(a.dueAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-rose-500" /> Ujian Terdekat
            </CardTitle>
            <Link to="/academic/exams" className="text-xs text-primary hover:underline">Semua</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingExams.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Belum ada ujian terjadwal.</p>
            ) : (
              upcomingExams.slice(0, 5).map((ex) => (
                <div key={ex.id} className="rounded-lg border p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold swipe-x min-w-0">{ex.title}</span>
                    <Badge variant="secondary" className="shrink-0">{EXAM_TYPE_LABELS[ex.examType] || ex.examType}</Badge>
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    {ex.courseName || '-'} • {formatDate(ex.examDate)} ({ex.startTime}) • R. {ex.room || '-'}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Agenda Minggu Ini, Pengingat UKT, Bimbingan Dosen, Aktivitas Terbaru */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-500" /> Agenda Minggu Ini & Pengingat UKT
            </CardTitle>
            <Link to="/academic/administration" className="text-xs text-primary hover:underline">Administrasi</Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {unpaidUkt.map((u) => (
              <div key={u.id} className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="font-semibold">{u.title} (Sem {u.semester})</p>
                    <p className="text-muted-foreground">
                      {formatCurrency(u.amount, 'IDR')} {u.dueDate ? `• Batas ${formatDate(u.dueDate)}` : ''}
                    </p>
                  </div>
                </div>
                <Badge variant="warning">{u.status}</Badge>
              </div>
            ))}
            {weekAgendas.length === 0 && unpaidUkt.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Tidak ada agenda akademik atau tagihan UKT minggu ini.</p>
            ) : (
              weekAgendas.map((ag) => (
                <div key={ag.id} className="rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{ag.title}</p>
                    <p className="text-muted-foreground">{formatDate(ag.startDate)}</p>
                  </div>
                  <Badge variant="outline">{AGENDA_CATEGORY_LABELS[ag.category] || ag.category}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-500" /> Bimbingan Dosen & Aktivitas Terbaru
            </CardTitle>
            <Link to="/academic/advising" className="text-xs text-primary hover:underline">Bimbingan</Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingAdvisings.slice(0, 3).map((adv) => (
              <div key={adv.id} className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{adv.topic}</p>
                  <p className="text-muted-foreground">
                    {adv.advisorName} • {formatDate(adv.consultDate)} {adv.consultTime}
                  </p>
                </div>
                <Badge variant="secondary">{adv.advisingType.toUpperCase()}</Badge>
              </div>
            ))}
            {academicLogs.length === 0 && upcomingAdvisings.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Belum ada jadwal bimbingan atau aktivitas akademik.</p>
            ) : (
              academicLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-xs rounded-lg border px-3 py-2">
                  <span className="truncate flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {log.summary}
                  </span>
                  <span className="text-muted-foreground shrink-0 ml-2">{formatDate(log.createdAt)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

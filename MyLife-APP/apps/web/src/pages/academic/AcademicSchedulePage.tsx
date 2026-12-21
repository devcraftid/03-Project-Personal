import type { AcademicAgendaCategory, AcademicAgendaEntity, CourseScheduleEntity } from '@mylife/shared';
import { AlertTriangle, BellRing, Calendar as CalIcon, CalendarSync, ChevronLeft, ChevronRight, Clock, ExternalLink, Flag, MapPin, Plus, Trash2, User } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import {
  AGENDA_CATEGORY_LABELS,
  DAY_NAMES,
  detectScheduleConflicts,
  formatFullDateId,
  formatTimeWib,
  getDayCardTheme,
  getScheduleLiveStatus,
  getSemesterBadgeClass,
  getTodayDayNum,
  nextOccurrenceForDayOfWeek,
  resolveCurrentScheduleTerm,
  resolveScheduleTerm,
} from '@/lib/academic';
import {
  formatShortDateId,
  getDateHolidayInfo,
  getWeekDatesFromOffset,
  INDONESIAN_HOLIDAYS,
  parseLocalYmd,
  toLocalYmd,
} from '@/lib/holidays';
import { formatDate, toLocalDateInput } from '@/lib/utils';

export function AcademicSchedulePage() {
  const profiles = useEntityList('studentProfiles');
  const courses = useEntityList('courses');
  const schedules = useEntityList('courseSchedules');
  const agendas = useEntityList('academicAgendas');
  const { save, remove } = useEntityActions();

  const [tab, setTab] = useState<'jadwal' | 'kalender'>('jadwal');
  const [viewMode, setViewMode] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDateOverride, setSelectedDateOverride] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedTerm, setSelectedTerm] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const realTodayYmd = toLocalYmd(now);
  const todayDayNum = getTodayDayNum(now);
  const activeDateYmd = selectedDateOverride ?? realTodayYmd;
  const activeDateObj = useMemo(() => parseLocalYmd(activeDateYmd), [activeDateYmd]);
  const selectedDay = getTodayDayNum(activeDateObj);
  const weekDays = useMemo(() => getWeekDatesFromOffset(now, weekOffset), [now, weekOffset]);
  const harianWeekDays = useMemo(() => getWeekDatesFromOffset(activeDateObj, 0), [activeDateObj]);
  const todayHoliday = useMemo(() => getDateHolidayInfo(now, agendas), [now, agendas]);
  const selectedDateHoliday = useMemo(() => getDateHolidayInfo(activeDateObj, agendas), [activeDateObj, agendas]);

  // Schedule modal
  const [schedModal, setSchedModal] = useState(false);
  const [editingSched, setEditingSched] = useState<CourseScheduleEntity | null>(null);
  const [sCourseId, setSCourseId] = useState('');
  const [sCourseName, setSCourseName] = useState('');
  const [sSemester, setSSemester] = useState(1);
  const [sAcademicYear, setSAcademicYear] = useState('');
  const [sLecturer, setSLecturer] = useState('');
  const [sDay, setSDay] = useState(1);
  const [sStart, setSStart] = useState('08:00');
  const [sEnd, setSEnd] = useState('10:00');
  const [sRoom, setSRoom] = useState('');
  const [sBuilding, setSBuilding] = useState('');
  const [sOnlineLink, setSOnlineLink] = useState('');
  const [sNotes, setSNotes] = useState('');
  const [sType, setSType] = useState<'reguler' | 'pengganti' | 'online'>('reguler');
  const [sSubDate, setSSubDate] = useState('');
  const [sRemMin, setSRemMin] = useState(15);

  // Agenda modal
  const [agModal, setAgModal] = useState(false);
  const [editingAg, setEditingAg] = useState<AcademicAgendaEntity | null>(null);
  const [aTitle, setATitle] = useState('');
  const [aCat, setACat] = useState<AcademicAgendaCategory>('uts');
  const [aStart, setAStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [aEnd, setAEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [aSem, setASem] = useState(1);
  const [aColor, setAColor] = useState('#6366f1');
  const [aNotes, setANotes] = useState('');
  const [aRemMin, setARemMin] = useState(60);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const termOptions = useMemo(() => {
    const map = new Map<string, { key: string; semester: number; academicYear: string; label: string; count: number }>();
    for (const s of schedules) {
      const term = resolveScheduleTerm(s, courseMap);
      const prev = map.get(term.key);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(term.key, { ...term, count: 1 });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => a.semester - b.semester || a.academicYear.localeCompare(b.academicYear),
    );
  }, [schedules, courseMap]);

  const currentRealTerm = useMemo(
    () => resolveCurrentScheduleTerm(termOptions, agendas, profiles[0]?.activeSemester, now),
    [termOptions, agendas, profiles, now],
  );

  const effectiveSelectedTerm = useMemo(() => {
    if (selectedTerm === 'all') return 'all';
    if (selectedTerm && termOptions.some((t) => t.key === selectedTerm)) return selectedTerm;
    return currentRealTerm?.key ?? 'all';
  }, [selectedTerm, termOptions, currentRealTerm]);

  const isViewingTodayAndCurrentTerm =
    viewMode === 'harian' &&
    activeDateYmd === realTodayYmd &&
    (currentRealTerm ? effectiveSelectedTerm === currentRealTerm.key : true);

  const resetToRealtimeToday = () => {
    setViewMode('harian');
    setSelectedDateOverride(null);
    setWeekOffset(0);
    setSelectedTerm('');
  };

  const visibleSchedules = useMemo(() => {
    if (effectiveSelectedTerm === 'all') return schedules;
    return schedules.filter((s) => resolveScheduleTerm(s, courseMap).key === effectiveSelectedTerm);
  }, [schedules, courseMap, effectiveSelectedTerm]);

  const conflictIds = useMemo(() => detectScheduleConflicts(visibleSchedules, courseMap), [visibleSchedules, courseMap]);

  const todayCurrentTermSchedules = useMemo(() => {
    const termKey = currentRealTerm?.key;
    return schedules
      .filter((s) => {
        if (s.dayOfWeek !== todayDayNum) return false;
        if (!termKey) return true;
        return resolveScheduleTerm(s, courseMap).key === termKey;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedules, courseMap, currentRealTerm, todayDayNum]);

  const liveTodaySummary = useMemo(() => {
    if (todayHoliday.isHoliday) {
      return `Tanggal Merah (${todayHoliday.primaryTitle}) • ${todayCurrentTermSchedules.length} jadwal reguler terdata hari ini.`;
    }
    if (todayCurrentTermSchedules.length === 0) {
      return 'Tidak ada jadwal kuliah hari ini.';
    }
    for (const s of todayCurrentTermSchedules) {
      const st = getScheduleLiveStatus(s, now);
      if (st?.state === 'live') {
        return `Sedang berlangsung: ${s.courseName} (${st.detail})`;
      }
    }
    for (const s of todayCurrentTermSchedules) {
      const st = getScheduleLiveStatus(s, now);
      if (st?.state === 'upcoming') {
        return `Berikutnya: ${s.courseName} jam ${s.startTime} (${st.detail})`;
      }
    }
    return `Semua ${todayCurrentTermSchedules.length} mata kuliah hari ini sudah selesai.`;
  }, [todayHoliday, todayCurrentTermSchedules, now]);

  const openHolidayNoteModal = (ymd: string, suggestedTitle = '') => {
    setEditingAg(null);
    setATitle(suggestedTitle);
    setACat('libur');
    setAStart(ymd);
    setAEnd(ymd);
    setASem(currentRealTerm?.semester ?? (profiles[0]?.activeSemester ?? 1));
    setAColor('#e11d48');
    setANotes('');
    setARemMin(60);
    setAgModal(true);
  };

  const todayTheme = getDayCardTheme(todayDayNum);

  const openNewSched = () => {
    const activeSem = profiles[0]?.activeSemester ?? 1;
    const activeYear =
      courses.find((c) => c.semester === activeSem && c.academicYear)?.academicYear ??
      termOptions[termOptions.length - 1]?.academicYear ??
      '';
    const selectedMeta =
      effectiveSelectedTerm !== 'all' ? termOptions.find((t) => t.key === effectiveSelectedTerm) : undefined;
    setEditingSched(null);
    setSCourseId('');
    setSCourseName('');
    setSSemester(selectedMeta?.semester ?? activeSem);
    setSAcademicYear(selectedMeta?.academicYear ?? activeYear);
    setSLecturer('');
    setSDay(selectedDay);
    setSStart('08:00');
    setSEnd('09:40');
    setSRoom('');
    setSBuilding('');
    setSOnlineLink('');
    setSNotes('');
    setSType('reguler');
    setSSubDate('');
    setSRemMin(15);
    setSchedModal(true);
  };

  const openEditSched = (s: CourseScheduleEntity) => {
    const term = resolveScheduleTerm(s, courseMap);
    setEditingSched(s);
    setSCourseId(s.courseId || '');
    setSCourseName(s.courseName);
    setSSemester(term.semester);
    setSAcademicYear(term.academicYear);
    setSLecturer(s.lecturer);
    setSDay(s.dayOfWeek);
    setSStart(s.startTime);
    setSEnd(s.endTime);
    setSRoom(s.room);
    setSBuilding(s.building);
    setSOnlineLink(s.onlineLink);
    setSNotes(s.notes);
    setSType(s.scheduleType);
    setSSubDate(toLocalDateInput(s.substituteDate));
    setSRemMin(s.reminderMinutes);
    setSchedModal(true);
  };

  const handleSaveSched = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sCourseName.trim()) return;
    await save('courseSchedules', {
      ...(editingSched ?? {}),
      courseId: sCourseId || null,
      courseName: sCourseName.trim(),
      semester: Number(sSemester) || 1,
      academicYear: sAcademicYear.trim(),
      lecturer: sLecturer.trim(),
      dayOfWeek: Number(sDay),
      startTime: sStart,
      endTime: sEnd,
      room: sRoom.trim(),
      building: sBuilding.trim(),
      onlineLink: sOnlineLink.trim(),
      notes: sNotes.trim(),
      scheduleType: sType,
      substituteDate: sSubDate ? new Date(`${sSubDate}T${sStart}:00`).toISOString() : null,
      reminderMinutes: Number(sRemMin),
      calendarEventId: editingSched?.calendarEventId ?? null,
      isArchived: editingSched?.isArchived ?? false,
    });
    setSchedModal(false);
  };

  const syncScheduleToMainCalendar = async (s: CourseScheduleEntity) => {
    const start = s.substituteDate ? new Date(s.substituteDate) : nextOccurrenceForDayOfWeek(s.dayOfWeek, s.startTime);
    const [eh, em] = s.endTime.split(':').map((n) => Number(n) || 0);
    const end = new Date(start);
    end.setHours(eh, em, 0, 0);

    const cal = await save('calendarEvents', {
      ...(s.calendarEventId ? { id: s.calendarEventId } : {}),
      title: `Kuliah: ${s.courseName}`,
      description: `${s.scheduleType.toUpperCase()} • ${s.lecturer || ''}\n${s.onlineLink ? `Link: ${s.onlineLink}` : ''}\n${s.notes}`.trim(),
      location: `${s.room} ${s.building}`.trim(),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      allDay: false,
      category: 'Akademik',
      color: '#0ea5e9',
      recurrence: s.scheduleType === 'pengganti' ? 'none' : 'weekly',
      isArchived: false,
    });
    await save('courseSchedules', { ...s, calendarEventId: cal.id });

    if (s.reminderMinutes > 0) {
      const remindAt = new Date(start.getTime() - s.reminderMinutes * 60000);
      await save('reminders', {
        entityType: 'academic',
        entityId: s.id,
        title: `Kuliah Segera Dimulai: ${s.courseName}`,
        message: `Jam ${s.startTime} di ${s.room || s.onlineLink || 'Kampus'} (${s.lecturer || '-'})`,
        remindAt: remindAt.toISOString(),
        repeat: s.scheduleType === 'pengganti' ? 'none' : 'weekly',
        status: 'pending',
        isArchived: false,
      });
    }
    setFeedback(`Jadwal "${s.courseName}" disinkronkan ke Kalender Utama & Pengingat MyLife.`);
  };

  const openNewAg = () => {
    setEditingAg(null);
    setATitle('');
    setACat('uts');
    setAStart(new Date().toISOString().slice(0, 10));
    setAEnd(new Date().toISOString().slice(0, 10));
    setASem(1);
    setAColor('#6366f1');
    setANotes('');
    setARemMin(60);
    setAgModal(true);
  };

  const handleSaveAg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim()) return;
    await save('academicAgendas', {
      ...(editingAg ?? {}),
      title: aTitle.trim(),
      category: aCat,
      startDate: new Date(`${aStart}T08:00:00`).toISOString(),
      endDate: new Date(`${aEnd || aStart}T17:00:00`).toISOString(),
      allDay: true,
      color: aColor,
      semester: Number(aSem),
      notes: aNotes.trim(),
      reminderMinutes: Number(aRemMin),
      calendarEventId: editingAg?.calendarEventId ?? null,
      isArchived: editingAg?.isArchived ?? false,
    });
    setAgModal(false);
  };

  const syncAgendaToMainCalendar = async (ag: AcademicAgendaEntity) => {
    const cal = await save('calendarEvents', {
      ...(ag.calendarEventId ? { id: ag.calendarEventId } : {}),
      title: `[Akademik] ${ag.title}`,
      description: ag.notes,
      location: 'Kampus',
      startAt: ag.startDate,
      endAt: ag.endDate,
      allDay: ag.allDay,
      category: AGENDA_CATEGORY_LABELS[ag.category] || 'Akademik',
      color: ag.color,
      recurrence: 'none',
      isArchived: false,
    });
    await save('academicAgendas', { ...ag, calendarEventId: cal.id });
    if (ag.reminderMinutes > 0) {
      await save('reminders', {
        entityType: 'academic',
        entityId: ag.id,
        title: `Agenda Akademik: ${ag.title}`,
        message: `${AGENDA_CATEGORY_LABELS[ag.category] || 'Agenda'} pada ${formatDate(ag.startDate)}`,
        remindAt: new Date(new Date(ag.startDate).getTime() - ag.reminderMinutes * 60000).toISOString(),
        repeat: 'none',
        status: 'pending',
        isArchived: false,
      });
    }
    setFeedback(`Agenda "${ag.title}" disinkronkan ke Kalender Utama & Pengingat.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CalIcon className="h-6 w-6 text-primary" /> Jadwal & Kalender Akademik
          </h1>
          <p className="text-sm text-muted-foreground">Jadwal kuliah mingguan, deteksi bentrok, agenda semester, dan sinkronisasi Kalender Utama.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-lg border p-0.5 bg-muted/40">
            <button
              type="button"
              onClick={() => setTab('jadwal')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'jadwal' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Jadwal Kuliah
            </button>
            <button
              type="button"
              onClick={() => setTab('kalender')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'kalender' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Kalender Akademik
            </button>
          </div>
          {tab === 'jadwal' ? (
            <Button onClick={openNewSched}><Plus className="h-4 w-4" /> Tambah Jadwal</Button>
          ) : (
            <Button onClick={openNewAg}><Plus className="h-4 w-4" /> Agenda Akademik</Button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>
      )}

      {tab === 'jadwal' && (
        <>
          <Card className={todayHoliday.isHoliday ? 'border-rose-400 dark:border-rose-500/50 bg-gradient-to-b from-rose-50/85 to-background dark:from-rose-950/30 dark:to-background' : todayTheme.dayCard}>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={todayHoliday.isHoliday ? 'bg-rose-600 text-white border-transparent' : todayTheme.dayCountBadge}>
                    <Clock className="h-3 w-3 mr-1" /> Realtime • {formatTimeWib(now)} WIB
                  </Badge>
                  {todayHoliday.isRedDate && (
                    <Badge variant="destructive">
                      <Flag className="h-3 w-3 mr-1" /> Tanggal Merah{todayHoliday.primaryTitle ? `: ${todayHoliday.primaryTitle}` : ''}
                    </Badge>
                  )}
                  {currentRealTerm && (
                    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getSemesterBadgeClass(currentRealTerm.semester)}`}>
                      Semester Ini: {currentRealTerm.label}
                    </span>
                  )}
                </div>
                <p className={`text-sm font-bold ${todayHoliday.isHoliday ? 'text-rose-700 dark:text-rose-300' : todayTheme.dayTitle}`}>
                  {formatFullDateId(now)}
                </p>
                <p className="text-xs text-muted-foreground swipe-x">{liveTodaySummary}</p>
                {todayHoliday.isHoliday && (
                  <p className="text-xs rounded-lg border border-rose-300/70 dark:border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-rose-700 dark:text-rose-300">
                    <strong>Alasan Tanggal Merah:</strong> {todayHoliday.primaryNote}
                  </p>
                )}
              </div>
              {!isViewingTodayAndCurrentTerm && (
                <Button size="sm" onClick={resetToRealtimeToday} className="shrink-0">
                  Kembali ke Hari Ini
                </Button>
              )}
            </CardContent>
          </Card>

          {conflictIds.size > 0 && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Terdeteksi <strong>{conflictIds.size}</strong> jadwal bentrok pada semester & hari yang sama. Periksa tanda merah di bawah.</span>
            </div>
          )}

          {termOptions.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Button
                size="sm"
                variant={effectiveSelectedTerm === 'all' ? 'default' : 'outline'}
                className="shrink-0 rounded-full"
                onClick={() => setSelectedTerm('all')}
              >
                Semua ({schedules.length})
              </Button>
              {termOptions.map((term) => {
                const isActive = effectiveSelectedTerm === term.key;
                const isCurrentTerm = currentRealTerm?.key === term.key;
                return (
                  <button
                    key={term.key}
                    type="button"
                    onClick={() => setSelectedTerm(term.key)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : `${getSemesterBadgeClass(term.semester)} hover:opacity-90`
                    }`}
                  >
                    <span>{isCurrentTerm ? `${term.label} (Aktif)` : term.label}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background/70 text-foreground'}`}>
                      {term.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['harian', 'mingguan', 'bulanan'] as const).map((m) => (
                <Button key={m} size="sm" variant={viewMode === m ? 'default' : 'outline'} onClick={() => setViewMode(m)}>
                  {m === 'harian' ? 'Hari Ini' : m === 'mingguan' ? 'Mingguan' : 'Daftar Semua'}
                </Button>
              ))}
            </div>
            {viewMode === 'harian' && (
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Input
                    type="date"
                    className="w-40 h-8 text-xs"
                    value={activeDateYmd}
                    onChange={(e) => setSelectedDateOverride(e.target.value || null)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openHolidayNoteModal(activeDateYmd)}
                  >
                    <Flag className="h-3.5 w-3.5 text-rose-500" /> Catatan Libur
                  </Button>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
                  {harianWeekDays.map((wd) => {
                    const isSelected = activeDateYmd === wd.ymd;
                    const isRealToday = wd.ymd === realTodayYmd;
                    const wdHoliday = getDateHolidayInfo(wd.date, agendas);
                    const dayTheme = getDayCardTheme(wd.dayOfWeek);
                    return (
                      <button
                        key={wd.ymd}
                        type="button"
                        onClick={() => setSelectedDateOverride(wd.ymd === realTodayYmd ? null : wd.ymd)}
                        className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                          isSelected
                            ? wdHoliday.isRedDate
                              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                              : `${dayTheme.dayCountBadge} shadow-xs`
                            : wdHoliday.isRedDate
                              ? 'border-rose-300/70 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15'
                              : 'bg-background hover:bg-muted/60 text-muted-foreground'
                        }`}
                      >
                        {isRealToday ? 'Hari Ini • ' : `${DAY_NAMES[wd.dayOfWeek]} • `}
                        {formatShortDateId(wd.date)}
                        {wdHoliday.isHoliday ? ' (Libur)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {viewMode === 'mingguan' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setWeekOffset((w) => w - 1)} title="Minggu Sebelumnya">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="sm" variant={weekOffset === 0 ? 'default' : 'outline'} onClick={() => setWeekOffset(0)}>
                  {weekDays[0] && weekDays[6]
                    ? `${formatShortDateId(weekDays[0].date)} – ${formatShortDateId(weekDays[6].date)} ${weekDays[6].date.getFullYear()}`
                    : 'Minggu Ini'}
                </Button>
                <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setWeekOffset((w) => w + 1)} title="Minggu Berikutnya">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {viewMode === 'harian' && selectedDateHoliday.isRedDate && (
            <Card className="border-rose-400 dark:border-rose-500/50 bg-rose-500/10">
              <CardContent className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive"><Flag className="h-3 w-3 mr-1" /> TANGGAL MERAH</Badge>
                    <span className="text-sm font-bold text-rose-700 dark:text-rose-300">{formatFullDateId(activeDateObj)}</span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openHolidayNoteModal(activeDateYmd, selectedDateHoliday.primaryTitle)}>
                    + Catatan Kampus
                  </Button>
                </div>
                <div className="space-y-1.5">
                  {selectedDateHoliday.items.map((item, idx) => (
                    <div key={`${item.title}-${idx}`} className="rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-background/85 px-3 py-2 text-xs space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={item.kind === 'minggu' ? 'secondary' : 'destructive'} className="text-[10px]">
                          {item.badge}
                        </Badge>
                        <span className="font-bold text-rose-700 dark:text-rose-300">{item.title}</span>
                      </div>
                      <p className="text-muted-foreground">{item.note}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {viewMode === 'mingguan' ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {weekDays
                .map((wd) => ({
                  wd,
                  holiday: getDateHolidayInfo(wd.date, agendas),
                  dayList: visibleSchedules
                    .filter((s) => s.dayOfWeek === wd.dayOfWeek)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime)),
                }))
                .filter(({ wd, holiday, dayList }) => wd.dayOfWeek <= 5 || holiday.isRedDate || dayList.length > 0)
                .map(({ wd, holiday, dayList }) => {
                  const dayNum = wd.dayOfWeek;
                  const isRealToday = wd.ymd === realTodayYmd;
                  const theme = getDayCardTheme(dayNum);
                  const isRedHighlight = holiday.isRedDate;
                  return (
                    <Card
                      key={wd.ymd}
                      className={`overflow-hidden transition-all ${
                        holiday.isHoliday
                          ? 'border-rose-400 dark:border-rose-500/50 bg-gradient-to-b from-rose-50/85 to-background dark:from-rose-950/35 dark:to-background'
                          : isRealToday
                            ? `${theme.dayCard} ring-2 ring-primary/40`
                            : dayList.length > 0
                              ? theme.dayCard
                              : 'opacity-70 border-dashed'
                      }`}
                    >
                      <CardHeader
                        className={`py-3 px-4 flex flex-row items-center justify-between gap-2 ${
                          holiday.isHoliday
                            ? 'border-b border-rose-300/60 dark:border-rose-500/30 bg-rose-500/12'
                            : isRedHighlight
                              ? 'border-b border-rose-200/60 dark:border-rose-500/20 bg-rose-500/8'
                              : dayList.length > 0
                                ? theme.dayHeader
                                : 'border-b bg-muted/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <CardTitle
                            className={`text-sm font-bold tracking-tight flex flex-wrap items-center gap-1.5 ${
                              isRedHighlight
                                ? 'text-rose-700 dark:text-rose-300'
                                : dayList.length > 0
                                  ? theme.dayTitle
                                  : 'text-muted-foreground'
                            }`}
                          >
                            <span>{DAY_NAMES[dayNum]}</span>
                            <span className="text-xs font-medium opacity-85">• {formatShortDateId(wd.date)}</span>
                            {isRealToday && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Hari Ini</Badge>}
                            {holiday.isRedDate && <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Tanggal Merah</Badge>}
                          </CardTitle>
                        </div>
                        <Badge className={holiday.isHoliday ? 'bg-rose-600 text-white border-transparent shrink-0' : dayList.length > 0 ? theme.dayCountBadge : 'bg-muted text-muted-foreground border-transparent shrink-0'}>
                          {dayList.length} MK
                        </Badge>
                      </CardHeader>
                      <CardContent className="p-3 space-y-2.5">
                        {holiday.isRedDate && (
                          <div className="rounded-xl border border-rose-300/70 dark:border-rose-500/30 bg-rose-500/10 p-2.5 text-xs space-y-1">
                            {holiday.items.map((item, idx) => (
                              <div key={`${item.title}-${idx}`} className="space-y-0.5">
                                <p className="font-bold text-rose-700 dark:text-rose-300 flex flex-wrap items-center gap-1.5">
                                  <Flag className="h-3 w-3 shrink-0" />
                                  <span>{item.title}</span>
                                  <Badge variant="outline" className="text-[9px] px-1 py-0 border-rose-400/60 text-rose-600 dark:text-rose-300">{item.badge}</Badge>
                                </p>
                                <p className="text-[11px] text-rose-800/85 dark:text-rose-200/85 leading-snug">{item.note}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        {dayList.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-3 text-center">
                            {holiday.isHoliday ? 'Libur tanggal merah' : 'Tidak ada jadwal'}
                          </p>
                        ) : (
                          dayList.map((s) => {
                            const isConflict = conflictIds.has(s.id);
                            const term = resolveScheduleTerm(s, courseMap);
                            return (
                              <div
                                key={s.id}
                                className={`rounded-xl border p-3 text-xs space-y-2 transition-shadow hover:shadow-md ${
                                  isConflict ? 'border-destructive border-l-4 border-l-destructive bg-destructive/10' : theme.itemCard
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${isConflict ? 'border-destructive/40 bg-destructive/15 text-destructive' : theme.timePill}`}>
                                    <Clock className="h-3 w-3 shrink-0" />
                                    {s.startTime} – {s.endTime}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {effectiveSelectedTerm === 'all' && (
                                      <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getSemesterBadgeClass(term.semester)}`}>
                                        Sem {term.semester}
                                      </span>
                                    )}
                                    {(isConflict || s.scheduleType !== 'reguler') && (
                                      <Badge variant={isConflict ? 'destructive' : s.scheduleType === 'online' ? 'default' : 'warning'} className="text-[10px] px-1.5 py-0">
                                        {isConflict ? 'Bentrok' : s.scheduleType}
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openEditSched(s)}
                                  className="block w-full text-left text-[13px] font-bold leading-snug hover:underline swipe-x"
                                >
                                  {s.courseName}
                                </button>

                                <div className="space-y-1 text-[11px] text-muted-foreground">
                                  <p className="flex items-center gap-1.5">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    <span className="font-medium text-foreground/85">{s.room || '-'}</span>
                                    {s.building ? <span className="truncate">• {s.building}</span> : null}
                                  </p>
                                  <p className="flex items-center gap-1.5 swipe-x">
                                    <User className="h-3 w-3 shrink-0" />
                                    <span>{s.lecturer || '-'}</span>
                                  </p>
                                </div>

                                <div className="flex items-center justify-between gap-1 pt-1 border-t border-border/50">
                                  <div className="flex items-center gap-1">
                                    {s.onlineLink && (
                                      <a
                                        href={s.onlineLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline mr-1"
                                      >
                                        <ExternalLink className="h-3 w-3" /> Online
                                      </a>
                                    )}
                                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => void syncScheduleToMainCalendar(s)}>
                                      <CalendarSync className="h-3 w-3" /> Sinkron
                                    </Button>
                                  </div>
                                  <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-destructive" onClick={() => void remove('courseSchedules', s.id)}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          ) : (() => {
            const listItems = visibleSchedules
              .filter((s) => (viewMode === 'harian' ? s.dayOfWeek === selectedDay : true))
              .sort((a, b) => {
                const ta = resolveScheduleTerm(a, courseMap);
                const tb = resolveScheduleTerm(b, courseMap);
                return ta.semester - tb.semester || a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime);
              });

            if (listItems.length === 0) {
              return (
                <Card className={getDayCardTheme(selectedDay).dayCard}>
                  <CardContent className="py-10 text-center space-y-3">
                    <p className="text-sm font-medium">
                      Tidak ada jadwal kuliah untuk {viewMode === 'harian' ? `hari ${DAY_NAMES[selectedDay]}` : 'periode ini'}.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {currentRealTerm ? `Periode aktif: ${currentRealTerm.label}` : 'Tambahkan jadwal baru atau buka tampilan mingguan.'}
                    </p>
                    <div className="flex justify-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => setViewMode('mingguan')}>
                        Lihat Jadwal Mingguan
                      </Button>
                      <Button size="sm" onClick={openNewSched}>
                        <Plus className="h-4 w-4" /> Tambah Jadwal
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            }

            return (
              <div className="space-y-2.5">
                {listItems.map((s) => {
                  const isConflict = conflictIds.has(s.id);
                  const term = resolveScheduleTerm(s, courseMap);
                  const theme = getDayCardTheme(s.dayOfWeek);
                  const isCurrentTermRow = !currentRealTerm || term.key === currentRealTerm.key;
                  const isRealTodayRow = viewMode === 'harian' && activeDateYmd === realTodayYmd;
                  const live = isCurrentTermRow && (viewMode !== 'harian' || isRealTodayRow) ? getScheduleLiveStatus(s, now) : null;
                  const isHolidayRow = viewMode === 'harian' && selectedDateHoliday.isHoliday;
                  return (
                    <Card key={s.id} className={isConflict ? 'border-destructive border-l-4 border-l-destructive bg-destructive/5' : theme.itemCard}>
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="cursor-pointer min-w-0 flex-1 space-y-1.5" onClick={() => openEditSched(s)}>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge className={theme.dayCountBadge}>{DAY_NAMES[s.dayOfWeek]}</Badge>
                            <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${theme.timePill}`}>
                              <Clock className="h-3 w-3" /> {s.startTime} – {s.endTime}
                            </span>
                            {isHolidayRow && (
                              <Badge variant="destructive">Libur Tanggal Merah</Badge>
                            )}
                            {live && !isHolidayRow && (
                              <Badge variant={live.state === 'live' ? 'success' : live.state === 'upcoming' ? 'default' : 'secondary'}>
                                {live.state === 'live' ? `● ${live.label} (${live.detail})` : `${live.label} • ${live.detail}`}
                              </Badge>
                            )}
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getSemesterBadgeClass(term.semester)}`}>
                              {term.label}
                            </span>
                            {isConflict && <Badge variant="destructive">Bentrok</Badge>}
                            {s.scheduleType !== 'reguler' && <Badge variant="secondary">{s.scheduleType}</Badge>}
                          </div>
                          <p className="font-bold text-sm swipe-x">{s.courseName}</p>
                          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {s.room || 'Ruang -'} {s.building ? `(${s.building})` : ''}</span>
                            <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {s.lecturer || '-'}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {s.onlineLink && (
                            <a
                              href={s.onlineLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs text-primary hover:bg-muted"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Online
                            </a>
                          )}
                          <Button size="sm" variant="outline" onClick={() => void syncScheduleToMainCalendar(s)}>
                            <BellRing className="h-3.5 w-3.5" /> Sinkron & Pengingat
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => void remove('courseSchedules', s.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            );
          })()}
        </>
      )}

      {tab === 'kalender' && (
        <div className="space-y-3">
          {agendas.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Belum ada agenda kalender akademik (KRS, Batas UKT, UTS, UAS, Sempro, Sidang, Wisuda).
              </CardContent>
            </Card>
          ) : (
            [...agendas]
              .sort((a, b) => a.startDate.localeCompare(b.startDate))
              .map((ag) => (
                <Card key={ag.id}>
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-3 w-3 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ag.color }} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm">{ag.title}</span>
                          <Badge variant="outline">{AGENDA_CATEGORY_LABELS[ag.category] || ag.category}</Badge>
                          <Badge variant="secondary">Sem {ag.semester}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(ag.startDate)} – {formatDate(ag.endDate)} {ag.notes ? `• ${ag.notes}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => void syncAgendaToMainCalendar(ag)}>
                        <CalendarSync className="h-3.5 w-3.5" /> Sinkron Kalender
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => void remove('academicAgendas', ag.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
          )}

          <Card className="border-rose-300/70 dark:border-rose-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2 text-rose-700 dark:text-rose-300">
                <Flag className="h-4 w-4" /> Tanggal Merah Nasional &amp; Cuti Bersama (2026–2027)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {INDONESIAN_HOLIDAYS.filter((h) => h.date >= '2026-08-01').map((h) => (
                <div key={`${h.date}-${h.title}`} className="rounded-xl border border-rose-200/70 dark:border-rose-500/30 bg-rose-500/5 p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-rose-700 dark:text-rose-300">{formatFullDateId(parseLocalYmd(h.date))}</span>
                    <Badge variant={h.kind === 'libur_nasional' ? 'destructive' : 'warning'} className="text-[10px]">
                      {h.kind === 'libur_nasional' ? 'Libur Nasional' : 'Cuti Bersama'}
                    </Badge>
                  </div>
                  <p className="font-semibold">{h.title}</p>
                  <p className="text-muted-foreground">{h.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Jadwal Kuliah */}
      <Modal open={schedModal} onClose={() => setSchedModal(false)} title={editingSched ? 'Edit Jadwal Kuliah' : 'Jadwal Kuliah Baru'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSaveSched} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Pilih dari Mata Kuliah (opsional)</Label>
              <Select
                value={sCourseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSCourseId(id);
                  const found = courses.find((c) => c.id === id);
                  if (found) {
                    setSCourseName(found.name);
                    setSSemester(found.semester || 1);
                    setSAcademicYear(found.academicYear || '');
                    if (!sLecturer) setSLecturer(found.lecturer);
                    if (!sRoom) setSRoom(found.room);
                  }
                }}
              >
                <option value="">Input manual</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} (Sem {c.semester}{c.academicYear ? ` • ${c.academicYear}` : ''})</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nama Mata Kuliah</Label>
              <Input required value={sCourseName} onChange={(e) => setSCourseName(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Semester</Label>
              <Input type="number" min={1} max={14} required value={sSemester} onChange={(e) => setSSemester(Number(e.target.value) || 1)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tahun Akademik</Label>
              <Input value={sAcademicYear} onChange={(e) => setSAcademicYear(e.target.value)} placeholder="mis. 2023/2024" />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Hari</Label>
              <Select value={String(sDay)} onChange={(e) => setSDay(Number(e.target.value))}>
                {Object.entries(DAY_NAMES).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Jam Mulai</Label>
              <Input type="time" required value={sStart} onChange={(e) => setSStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Jam Selesai</Label>
              <Input type="time" required value={sEnd} onChange={(e) => setSEnd(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis Jadwal</Label>
              <Select value={sType} onChange={(e) => setSType(e.target.value as 'reguler' | 'pengganti' | 'online')}>
                <option value="reguler">Reguler</option>
                <option value="online">Kuliah Online</option>
                <option value="pengganti">Kelas Pengganti</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Ruangan</Label>
              <Input value={sRoom} onChange={(e) => setSRoom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Gedung</Label>
              <Input value={sBuilding} onChange={(e) => setSBuilding(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Dosen</Label>
              <Input value={sLecturer} onChange={(e) => setSLecturer(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Link Kelas Online</Label>
              <Input value={sOnlineLink} onChange={(e) => setSOnlineLink(e.target.value)} placeholder="https://meet.google.com/..." />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal Pengganti (jika pengganti)</Label>
              <Input type="date" value={sSubDate} onChange={(e) => setSSubDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Peringatan Sebelum Kuliah (menit)</Label>
              <Input type="number" min={0} value={sRemMin} onChange={(e) => setSRemMin(Number(e.target.value))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Keterangan</Label>
            <Textarea value={sNotes} onChange={(e) => setSNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSchedModal(false)}>Batal</Button>
            <Button type="submit">Simpan Jadwal</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Agenda Akademik */}
      <Modal open={agModal} onClose={() => setAgModal(false)} title="Agenda Kalender Akademik">
        <form onSubmit={handleSaveAg} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Judul Agenda</Label>
            <Input required value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="mis. Pengisian KRS Semester Ganjil" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kategori Agenda</Label>
              <Select value={aCat} onChange={(e) => setACat(e.target.value as AcademicAgendaCategory)}>
                {Object.entries(AGENDA_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Semester</Label>
              <Input type="number" min={1} max={16} value={aSem} onChange={(e) => setASem(Number(e.target.value))} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal Mulai</Label>
              <Input type="date" required value={aStart} onChange={(e) => setAStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Selesai</Label>
              <Input type="date" value={aEnd} onChange={(e) => setAEnd(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Warna</Label>
              <Input type="color" value={aColor} onChange={(e) => setAColor(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Pengingat Otomatis (menit sebelum)</Label>
            <Input type="number" min={0} value={aRemMin} onChange={(e) => setARemMin(Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea value={aNotes} onChange={(e) => setANotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAgModal(false)}>Batal</Button>
            <Button type="submit">Simpan Agenda</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

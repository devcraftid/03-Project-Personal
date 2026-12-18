import type { CalendarEventEntity, RecurrenceType } from '@mylife/shared';
import { Archive, ChevronLeft, ChevronRight, Flag, MapPin, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { AGENDA_CATEGORY_LABELS } from '@/lib/academic';
import { getDateHolidayInfo, INDONESIAN_HOLIDAYS, parseLocalYmd, toLocalYmd } from '@/lib/holidays';
import { formatDateTime, toLocalDateTimeInput } from '@/lib/utils';

const RECURRENCE_LABEL: Record<RecurrenceType, string> = {
  none: 'Sekali',
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
};

export function CalendarPage() {
  const events = useEntityList('calendarEvents');
  const projects = useEntityList('projects');
  const agendas = useEntityList('academicAgendas');
  const { save, remove, setArchived } = useEntityActions();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => toLocalYmd(new Date()));

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEventEntity | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [category, setCategory] = useState('Umum');
  const [color, setColor] = useState('#3b82f6');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [projectId, setProjectId] = useState('');

  const calendarDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Senin pertama
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
      cells.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
    }
    return cells;
  }, [cursor]);

  const openNew = (dayStr = selectedDay) => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setLocation('');
    setStartAt(`${dayStr}T09:00`);
    setEndAt(`${dayStr}T10:00`);
    setAllDay(false);
    setCategory('Umum');
    setColor('#3b82f6');
    setRecurrence('none');
    setProjectId('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEventEntity) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setLocation(ev.location);
    setStartAt(toLocalDateTimeInput(ev.startAt));
    setEndAt(toLocalDateTimeInput(ev.endAt));
    setAllDay(ev.allDay);
    setCategory(ev.category);
    setColor(ev.color);
    setRecurrence(ev.recurrence);
    setProjectId(ev.projectId || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startAt || !endAt) return;
    await save('calendarEvents', {
      ...(editing ?? {}),
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      allDay,
      category,
      color,
      recurrence,
      projectId: projectId || null,
      taskId: editing?.taskId ?? null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const selectedDayEvents = useMemo(() => {
    return events
      .filter((ev) => toLocalYmd(new Date(ev.startAt)) === selectedDay)
      .sort((a, b) => a.startAt.localeCompare(b.startAt));
  }, [events, selectedDay]);

  const selectedHolidayInfo = useMemo(
    () => getDateHolidayInfo(selectedDay, agendas),
    [selectedDay, agendas],
  );

  const monthHolidays = useMemo(() => {
    const ym = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    const list: Array<{ ymd: string; title: string; badge: string; note: string; kind: string }> = [];
    for (const h of INDONESIAN_HOLIDAYS) {
      if (h.date.startsWith(ym)) {
        list.push({
          ymd: h.date,
          title: h.title,
          badge: h.kind === 'libur_nasional' ? 'Libur Nasional' : 'Cuti Bersama',
          note: h.description,
          kind: h.kind,
        });
      }
    }
    for (const ag of agendas) {
      const startYmd = toLocalYmd(new Date(ag.startDate));
      if (startYmd.startsWith(ym) && ag.category === 'libur') {
        list.push({
          ymd: startYmd,
          title: ag.title,
          badge: 'Libur Akademik',
          note: ag.notes?.trim() || 'Libur sesuai kalender akademik.',
          kind: 'akademik',
        });
      }
    }
    return list.sort((a, b) => a.ymd.localeCompare(b.ymd));
  }, [cursor, agendas]);

  const selectedDayAgendas = useMemo(() => {
    return agendas.filter((ag) => {
      const startYmd = toLocalYmd(new Date(ag.startDate));
      const endYmd = toLocalYmd(new Date(ag.endDate || ag.startDate));
      return selectedDay >= startYmd && selectedDay <= endYmd;
    });
  }, [agendas, selectedDay]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kalender &amp; Jadwal</h1>
          <p className="text-sm text-muted-foreground">Rencanakan waktu, pertemuan, dan jadwal berulang Anda.</p>
        </div>
        <Button onClick={() => openNew()}>
          <Plus className="h-4 w-4" /> Acara Baru
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>
              {cursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="outline"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDay(toLocalYmd(now));
                }}
              >
                Hari Ini
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground mb-2">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div key={d} className={`py-1 ${d === 'Min' ? 'text-rose-500 font-bold' : ''}`}>
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const iso = toLocalYmd(day);
                const inMonth = day.getMonth() === cursor.getMonth();
                const isSelected = iso === selectedDay;
                const isToday = iso === toLocalYmd(new Date());
                const dayEvents = events.filter((e) => toLocalYmd(new Date(e.startAt)) === iso);
                const holidayInfo = getDateHolidayInfo(day, agendas);
                const redText = holidayInfo.isRedDate;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDay(iso)}
                    title={holidayInfo.primaryTitle ? `${holidayInfo.primaryTitle}: ${holidayInfo.primaryNote}` : undefined}
                    className={`min-h-[56px] sm:min-h-[72px] rounded-xl border p-1 sm:p-1.5 text-left transition-colors flex flex-col ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary'
                        : holidayInfo.isHoliday
                          ? inMonth
                            ? 'border-rose-300/70 dark:border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/15'
                            : 'border-rose-200/40 bg-rose-500/5 text-muted-foreground'
                          : inMonth
                            ? 'bg-card hover:bg-accent/50'
                            : 'bg-muted/30 text-muted-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-0.5 w-full">
                      <span
                        className={`text-xs font-semibold ${
                          redText ? 'text-rose-600 dark:text-rose-400 font-bold' : ''
                        } ${isToday ? 'underline decoration-primary decoration-2' : ''}`}
                      >
                        {day.getDate()}
                      </span>
                      {holidayInfo.isHoliday && (
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0" />
                      )}
                    </div>
                    <div className="mt-1 space-y-0.5 overflow-hidden w-full">
                      {holidayInfo.isHoliday && (
                        <div className="truncate rounded px-1 py-0.5 text-[9px] font-semibold bg-rose-600 text-white">
                          {holidayInfo.primaryTitle}
                        </div>
                      )}
                      {dayEvents.slice(0, holidayInfo.isHoliday ? 1 : 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="truncate rounded px-1 py-0.5 text-[10px] font-medium text-white"
                          style={{ backgroundColor: ev.color }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > (holidayInfo.isHoliday ? 1 : 2) && (
                        <span className="text-[10px] text-muted-foreground">+{dayEvents.length - (holidayInfo.isHoliday ? 1 : 2)} lagi</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {monthHolidays.length > 0 && (
              <div className="mt-4 pt-3 border-t space-y-2">
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <Flag className="h-3.5 w-3.5" /> Daftar Tanggal Merah Bulan Ini ({monthHolidays.length})
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {monthHolidays.map((mh) => (
                    <button
                      key={`${mh.ymd}-${mh.title}`}
                      type="button"
                      onClick={() => setSelectedDay(mh.ymd)}
                      className="text-left rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-rose-500/5 px-3 py-2 text-xs hover:bg-rose-500/10 transition-colors space-y-0.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold text-rose-700 dark:text-rose-300">
                          {parseLocalYmd(mh.ymd).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </span>
                        <Badge variant={mh.kind === 'libur_nasional' ? 'destructive' : 'warning'} className="text-[10px] px-1.5 py-0">
                          {mh.badge}
                        </Badge>
                      </div>
                      <p className="font-semibold">{mh.title}</p>
                      <p className="text-[11px] text-muted-foreground">{mh.note}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div className="min-w-0">
              <CardTitle className={selectedHolidayInfo.isRedDate ? 'text-rose-600 dark:text-rose-400' : ''}>
                {parseLocalYmd(selectedDay).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
              </CardTitle>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => openNew(selectedDay)}>
              <Plus className="h-3.5 w-3.5" /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedHolidayInfo.isRedDate && (
              <div className="rounded-xl border border-rose-300/70 dark:border-rose-500/40 bg-rose-500/10 p-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                  <Flag className="h-3.5 w-3.5 shrink-0" /> Keterangan Tanggal Merah
                </div>
                {selectedHolidayInfo.items.map((item, idx) => (
                  <div key={`${item.title}-${idx}`} className="rounded-lg bg-background/85 border border-rose-200/70 dark:border-rose-500/20 p-2 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={item.kind === 'minggu' ? 'secondary' : 'destructive'} className="text-[10px]">
                        {item.badge}
                      </Badge>
                      <span className="font-semibold text-rose-700 dark:text-rose-300">{item.title}</span>
                    </div>
                    <p className="text-muted-foreground">{item.note}</p>
                  </div>
                ))}
              </div>
            )}

            {selectedDayAgendas.length > 0 && (
              <div className="space-y-1.5">
                {selectedDayAgendas.map((ag) => (
                  <div key={ag.id} className="rounded-xl border p-2.5 text-xs space-y-1" style={{ borderLeftWidth: 4, borderLeftColor: ag.color }}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{AGENDA_CATEGORY_LABELS[ag.category] || ag.category}</Badge>
                      <span className="font-semibold">{ag.title}</span>
                    </div>
                    {ag.notes && <p className="text-muted-foreground">{ag.notes}</p>}
                  </div>
                ))}
              </div>
            )}

            {selectedDayEvents.length === 0 && !selectedHolidayInfo.isRedDate && selectedDayAgendas.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Tidak ada acara pada hari ini.</p>
            ) : (
              selectedDayEvents.map((ev) => (
                <div key={ev.id} className="rounded-xl border p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="cursor-pointer min-w-0 flex-1" onClick={() => openEdit(ev)}>
                      <p className="font-semibold text-sm swipe-x">{ev.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(ev.startAt)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => void setArchived('calendarEvents', ev, true)}
                        title="Arsipkan"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => void remove('calendarEvents', ev.id)}
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {ev.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {ev.location}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary">{ev.category}</Badge>
                    {ev.recurrence !== 'none' && <Badge variant="outline">{RECURRENCE_LABEL[ev.recurrence]}</Badge>}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Acara' : 'Acara Baru'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ev-title">Judul Acara</Label>
            <Input id="ev-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ev-start">Mulai</Label>
              <Input
                id="ev-start"
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-end">Selesai</Label>
              <Input
                id="ev-end"
                type="datetime-local"
                required
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ev-cat">Kategori</Label>
              <Input id="ev-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-color">Warna</Label>
              <Input id="ev-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ev-rec">Pengulangan</Label>
              <Select
                id="ev-rec"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
              >
                <option value="none">Tidak berulang</option>
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-proj">Proyek</Label>
              <Select id="ev-proj" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-loc">Lokasi</Label>
            <Input id="ev-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-desc">Catatan</Label>
            <Textarea id="ev-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
            Acara seharian penuh
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Simpan Acara' : 'Buat Acara'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

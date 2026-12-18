import type { CalendarEventEntity, RecurrenceType } from '@mylife/shared';
import { Archive, ChevronLeft, ChevronRight, MapPin, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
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
  const { save, remove, setArchived } = useEntityActions();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => new Date().toISOString().slice(0, 10));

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
      .filter((ev) => ev.startAt.slice(0, 10) === selectedDay)
      .sort((a, b) => a.startAt.localeCompare(b.startAt));
  }, [events, selectedDay]);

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
                  setSelectedDay(now.toISOString().slice(0, 10));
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
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
                const inMonth = day.getMonth() === cursor.getMonth();
                const isSelected = iso === selectedDay;
                const dayEvents = events.filter((e) => e.startAt.slice(0, 10) === iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDay(iso)}
                    className={`min-h-[52px] sm:min-h-[68px] rounded-xl border p-1 sm:p-1.5 text-left transition-colors flex flex-col ${
                      isSelected
                        ? 'border-primary bg-primary/10'
                        : inMonth
                          ? 'bg-card hover:bg-accent/50'
                          : 'bg-muted/30 text-muted-foreground'
                    }`}
                  >
                    <span className="text-xs font-semibold">{day.getDate()}</span>
                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="truncate rounded px-1 py-0.5 text-[10px] font-medium text-white"
                          style={{ backgroundColor: ev.color }}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[10px] text-muted-foreground">+{dayEvents.length - 2} lagi</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Agenda: {selectedDay}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => openNew(selectedDay)}>
              <Plus className="h-3.5 w-3.5" /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedDayEvents.length === 0 ? (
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

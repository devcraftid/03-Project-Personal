import type { AcademicAttachment, AcademicChecklistItem, AcademicExamEntity, ExamType } from '@mylife/shared';
import { BellRing, CalendarSync, Download, FileCheck2, Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { downloadAttachment, EXAM_TYPE_LABELS, readAttachmentFromFile } from '@/lib/academic';
import { formatDate, newId, toLocalDateInput } from '@/lib/utils';

export function AcademicExamsPage() {
  const exams = useEntityList('academicExams');
  const courses = useEntityList('courses');
  const { save, remove } = useEntityActions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicExamEntity | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [courseId, setCourseId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [examType, setExamType] = useState<ExamType>('uts');
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');
  const [proctor, setProctor] = useState('');
  const [topics, setTopics] = useState('');
  const [prepNotes, setPrepNotes] = useState('');
  const [studyNotes, setStudyNotes] = useState('');
  const [prepChecklist, setPrepChecklist] = useState<AcademicChecklistItem[]>([]);
  const [newPrepItem, setNewPrepItem] = useState('');
  const [blueprintFile, setBlueprintFile] = useState<AcademicAttachment | null>(null);
  const [examCardFile, setExamCardFile] = useState<AcademicAttachment | null>(null);
  const [score, setScore] = useState<string>('');
  const [status, setStatus] = useState<'terjadwal' | 'selesai' | 'susulan'>('terjadwal');

  const openNew = () => {
    setEditing(null);
    setCourseId('');
    setCourseName('');
    setExamType('uts');
    setTitle('');
    setExamDate(new Date().toISOString().slice(0, 10));
    setStartTime('08:00');
    setEndTime('10:00');
    setRoom('');
    setProctor('');
    setTopics('');
    setPrepNotes('');
    setStudyNotes('');
    setPrepChecklist([
      { id: newId(), text: 'Cetak kartu ujian', done: false },
      { id: newId(), text: 'Review kisi-kisi materi', done: false },
    ]);
    setBlueprintFile(null);
    setExamCardFile(null);
    setScore('');
    setStatus('terjadwal');
    setModalOpen(true);
  };

  const openEdit = (ex: AcademicExamEntity) => {
    setEditing(ex);
    setCourseId(ex.courseId || '');
    setCourseName(ex.courseName);
    setExamType(ex.examType);
    setTitle(ex.title);
    setExamDate(toLocalDateInput(ex.examDate));
    setStartTime(ex.startTime);
    setEndTime(ex.endTime);
    setRoom(ex.room);
    setProctor(ex.proctor);
    setTopics(ex.topics);
    setPrepNotes(ex.prepNotes);
    setStudyNotes(ex.studyNotes);
    setPrepChecklist(ex.prepChecklist || []);
    setBlueprintFile(ex.blueprintFile ?? null);
    setExamCardFile(ex.examCardFile ?? null);
    setScore(ex.score !== null && ex.score !== undefined ? String(ex.score) : '');
    setStatus(ex.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await save('academicExams', {
      ...(editing ?? {}),
      courseId: courseId || null,
      courseName: courseName.trim(),
      examType,
      title: title.trim(),
      examDate: new Date(`${examDate}T${startTime || '08:00'}:00`).toISOString(),
      startTime,
      endTime,
      room: room.trim(),
      proctor: proctor.trim(),
      topics: topics.trim(),
      prepNotes: prepNotes.trim(),
      prepChecklist,
      studyNotes: studyNotes.trim(),
      blueprintFile,
      examCardFile,
      score: score !== '' ? Number(score) : null,
      status,
      calendarEventId: editing?.calendarEventId ?? null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const syncExamToCalendar = async (ex: AcademicExamEntity) => {
    const datePart = ex.examDate.slice(0, 10);
    const startIso = new Date(`${datePart}T${ex.startTime || '08:00'}:00`).toISOString();
    const endIso = new Date(`${datePart}T${ex.endTime || '10:00'}:00`).toISOString();
    const cal = await save('calendarEvents', {
      ...(ex.calendarEventId ? { id: ex.calendarEventId } : {}),
      title: `[${EXAM_TYPE_LABELS[ex.examType] || 'Ujian'}] ${ex.title}`,
      description: `MK: ${ex.courseName}\nMateri: ${ex.topics}\nPengawas: ${ex.proctor}`,
      location: ex.room || 'Kampus',
      startAt: startIso,
      endAt: endIso,
      allDay: false,
      category: 'Ujian',
      color: '#ef4444',
      recurrence: 'none',
      isArchived: false,
    });
    await save('academicExams', { ...ex, calendarEventId: cal.id });
    await save('reminders', {
      entityType: 'academic',
      entityId: ex.id,
      title: `Pengingat Ujian: ${ex.title}`,
      message: `${ex.courseName} pukul ${ex.startTime} di ${ex.room || 'Kampus'}`,
      remindAt: new Date(new Date(startIso).getTime() - 24 * 3600000).toISOString(),
      repeat: 'none',
      status: 'pending',
      isArchived: false,
    });
    setFeedback(`Ujian "${ex.title}" disinkronkan ke Kalender Utama & Pengingat H-1.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileCheck2 className="h-6 w-6 text-primary" /> Ujian & Kuis
          </h1>
          <p className="text-sm text-muted-foreground">Jadwal Kuis, UTS, UAS, ujian susulan/praktikum, kisi-kisi, kartu ujian, dan pengingat kalender.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Tambah Ujian / Kuis</Button>
      </div>

      {feedback && <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>}

      {exams.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada jadwal ujian atau kuis.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {[...exams]
            .sort((a, b) => a.examDate.localeCompare(b.examDate))
            .map((ex) => (
              <Card key={ex.id}>
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1 cursor-pointer" onClick={() => openEdit(ex)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm swipe-x min-w-0">{ex.title}</span>
                      <Badge variant="secondary">{EXAM_TYPE_LABELS[ex.examType] || ex.examType}</Badge>
                      <Badge variant={ex.status === 'selesai' ? 'success' : ex.status === 'susulan' ? 'warning' : 'outline'}>
                        {ex.status}
                      </Badge>
                      {ex.score !== null && ex.score !== undefined && <Badge variant="default">Skor: {ex.score}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {ex.courseName || 'Umum'} • {formatDate(ex.examDate)} ({ex.startTime}–{ex.endTime}) • Ruangan: {ex.room || '-'} • Pengawas: {ex.proctor || '-'}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ex.blueprintFile && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); downloadAttachment(ex.blueprintFile!); }}
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline border rounded px-2 py-0.5"
                        >
                          <Download className="h-3 w-3" /> Kisi-kisi: {ex.blueprintFile.name}
                        </button>
                      )}
                      {ex.examCardFile && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); downloadAttachment(ex.examCardFile!); }}
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline border rounded px-2 py-0.5"
                        >
                          <Download className="h-3 w-3" /> Kartu Ujian: {ex.examCardFile.name}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => void syncExamToCalendar(ex)}>
                      <CalendarSync className="h-3.5 w-3.5" /> <BellRing className="h-3.5 w-3.5" /> Kalender & Pengingat
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => void remove('academicExams', ex.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Ujian / Kuis' : 'Ujian / Kuis Baru'} maxWidthClass="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Mata Kuliah</Label>
              <Select
                value={courseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setCourseId(id);
                  const c = courses.find((x) => x.id === id);
                  if (c) setCourseName(c.name);
                }}
              >
                <option value="">Input manual</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nama Mata Kuliah</Label>
              <Input value={courseName} onChange={(e) => setCourseName(e.target.value)} />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Nama Ujian</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Jenis Ujian</Label>
              <Select value={examType} onChange={(e) => setExamType(e.target.value as ExamType)}>
                {Object.entries(EXAM_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input type="date" required value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Mulai</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Selesai</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as 'terjadwal' | 'selesai' | 'susulan')}>
                <option value="terjadwal">Terjadwal</option>
                <option value="selesai">Selesai</option>
                <option value="susulan">Susulan</option>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Ruangan</Label><Input value={room} onChange={(e) => setRoom(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Dosen Pengawas</Label><Input value={proctor} onChange={(e) => setProctor(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Nilai (opsional)</Label><Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} /></div>
          </div>

          <div className="space-y-1.5"><Label>Materi yang Diujikan</Label><Textarea value={topics} onChange={(e) => setTopics(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Catatan Belajar & Persiapan</Label><Textarea value={studyNotes} onChange={(e) => setStudyNotes(e.target.value)} /></div>

          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Checklist Persiapan Ujian</Label>
            <div className="flex gap-2">
              <Input placeholder="Tambah checklist..." value={newPrepItem} onChange={(e) => setNewPrepItem(e.target.value)} />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!newPrepItem.trim()) return;
                  setPrepChecklist((p) => [...p, { id: newId(), text: newPrepItem.trim(), done: false }]);
                  setNewPrepItem('');
                }}
              >
                Tambah
              </Button>
            </div>
            {prepChecklist.map((item) => (
              <label key={item.id} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2">
                  <input type="checkbox" checked={item.done} onChange={(e) => setPrepChecklist((p) => p.map((x) => (x.id === item.id ? { ...x, done: e.target.checked } : x)))} />
                  <span className={item.done ? 'line-through text-muted-foreground' : ''}>{item.text}</span>
                </span>
                <button type="button" className="text-destructive" onClick={() => setPrepChecklist((p) => p.filter((x) => x.id !== item.id))}>Hapus</button>
              </label>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {blueprintFile ? blueprintFile.name : 'Upload Kisi-Kisi'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBlueprintFile(await readAttachmentFromFile(f)); }} />
            </label>
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {examCardFile ? examCardFile.name : 'Upload Kartu Ujian'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setExamCardFile(await readAttachmentFromFile(f)); }} />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Ujian</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

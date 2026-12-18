import type { AcademicAssignmentEntity, AcademicAssignmentStatus, AcademicAttachment, AcademicChecklistItem, PriorityLevel } from '@mylife/shared';
import { Archive, BellRing, CheckSquare, ExternalLink, Plus, Send, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { ASSIGNMENT_STATUS_LABELS, downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { formatDate, formatDateTime, newId, toLocalDateInput, toLocalDateTimeInput } from '@/lib/utils';

export function AcademicAssignmentsPage() {
  const assignments = useEntityList('academicAssignments');
  const courses = useEntityList('courses');
  const { save, remove, setArchived } = useEntityActions();

  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicAssignmentEntity | null>(null);

  const [courseId, setCourseId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [title, setTitle] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [description, setDescription] = useState('');
  const [assignedDate, setAssignedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueAt, setDueAt] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 86400000).toISOString()));
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [status, setStatus] = useState<AcademicAssignmentStatus>('belum_dikerjakan');
  const [submissionLink, setSubmissionLink] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [attachments, setAttachments] = useState<AcademicAttachment[]>([]);
  const [checklist, setChecklist] = useState<AcademicChecklistItem[]>([]);
  const [newCheckText, setNewCheckText] = useState('');

  const filtered = useMemo(() => {
    return assignments
      .filter((a) => {
        if (courseFilter !== 'all' && a.courseId !== courseFilter) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
        return true;
      })
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  }, [assignments, courseFilter, statusFilter, priorityFilter]);

  const openNew = () => {
    setEditing(null);
    setCourseId('');
    setCourseName('');
    setTitle('');
    setLecturer('');
    setDescription('');
    setAssignedDate(new Date().toISOString().slice(0, 10));
    setDueAt(toLocalDateTimeInput(new Date(Date.now() + 86400000).toISOString()));
    setPriority('medium');
    setStatus('belum_dikerjakan');
    setSubmissionLink('');
    setWorkNotes('');
    setAttachments([]);
    setChecklist([]);
    setModalOpen(true);
  };

  const openEdit = (a: AcademicAssignmentEntity) => {
    setEditing(a);
    setCourseId(a.courseId || '');
    setCourseName(a.courseName);
    setTitle(a.title);
    setLecturer(a.lecturer);
    setDescription(a.description);
    setAssignedDate(toLocalDateInput(a.assignedDate));
    setDueAt(toLocalDateTimeInput(a.dueAt));
    setPriority(a.priority);
    setStatus(a.status);
    setSubmissionLink(a.submissionLink);
    setWorkNotes(a.workNotes);
    setAttachments(a.attachments || []);
    setChecklist(a.checklist || []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await save('academicAssignments', {
      ...(editing ?? {}),
      courseId: courseId || null,
      courseName: courseName.trim(),
      title: title.trim(),
      lecturer: lecturer.trim(),
      description: description.trim(),
      assignedDate: new Date(`${assignedDate}T08:00:00`).toISOString(),
      dueAt: new Date(dueAt).toISOString(),
      priority,
      status,
      submissionLink: submissionLink.trim(),
      attachments,
      checklist,
      workNotes: workNotes.trim(),
      submissionHistory: editing?.submissionHistory ?? [],
      linkedTaskId: editing?.linkedTaskId ?? null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const markSubmitted = async (a: AcademicAssignmentEntity) => {
    const history = [
      { id: newId(), submittedAt: new Date().toISOString(), link: a.submissionLink, note: 'Tugas dikumpulkan' },
      ...(a.submissionHistory || []),
    ];
    await save('academicAssignments', { ...a, status: 'sudah_dikumpulkan', submissionHistory: history });
    setFeedback(`"${a.title}" ditandai sudah dikumpulkan.`);
  };

  const syncToMainTasks = async (a: AcademicAssignmentEntity) => {
    const task = await save('tasks', {
      ...(a.linkedTaskId ? { id: a.linkedTaskId } : {}),
      title: `[Kuliah] ${a.title}${a.courseName ? ` (${a.courseName})` : ''}`,
      description: a.description || a.workNotes,
      priority: a.priority,
      status: a.status === 'selesai' || a.status === 'sudah_dikumpulkan' ? 'done' : a.status === 'sedang_dikerjakan' ? 'in_progress' : 'todo',
      dueDate: a.dueAt,
      tags: ['Akademik', a.courseName || 'Kuliah'].filter(Boolean),
      isArchived: false,
    });
    await save('academicAssignments', { ...a, linkedTaskId: task.id });
    setFeedback(`Tugas "${a.title}" disinkronkan ke menu Tugas MyLife.`);
  };

  const createDeadlineReminder = async (a: AcademicAssignmentEntity) => {
    const remindAt = new Date(new Date(a.dueAt).getTime() - 2 * 3600000);
    await save('reminders', {
      entityType: 'academic',
      entityId: a.id,
      title: `Tenggat Tugas: ${a.title}`,
      message: `${a.courseName || 'Kuliah'} — batas ${formatDateTime(a.dueAt)}`,
      remindAt: remindAt.toISOString(),
      repeat: 'none',
      status: 'pending',
      isArchived: false,
    });
    setFeedback(`Pengingat untuk "${a.title}" dijadwalkan 2 jam sebelum tenggat.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" /> Tugas & Pengumpulan
          </h1>
          <p className="text-sm text-muted-foreground">Pantau tugas kuliah, checklist pengerjaan, riwayat pengumpulan, dan sinkronisasi ke Tugas MyLife.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Tugas Kuliah Baru</Button>
      </div>

      {feedback && <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>}

      <div className="grid sm:grid-cols-3 gap-3">
        <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
          <option value="all">Semua Mata Kuliah</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Semua Status</option>
          {Object.entries(ASSIGNMENT_STATUS_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Select>
        <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="all">Semua Prioritas</option>
          <option value="low">Rendah</option>
          <option value="medium">Sedang</option>
          <option value="high">Tinggi</option>
          <option value="urgent">Mendesak</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada tugas perkuliahan.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5 cursor-pointer" onClick={() => openEdit(a)}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm swipe-x min-w-0">{a.title}</span>
                    <Badge variant={a.status === 'selesai' || a.status === 'sudah_dikumpulkan' ? 'success' : a.status === 'perlu_revisi' ? 'destructive' : 'warning'}>
                      {ASSIGNMENT_STATUS_LABELS[a.status] || a.status}
                    </Badge>
                    <Badge variant="outline">{a.priority}</Badge>
                    {a.courseName && <Badge variant="secondary">{a.courseName}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Tenggat: <strong>{formatDateTime(a.dueAt)}</strong> • Dosen: {a.lecturer || '-'} • {(a.checklist || []).filter((c) => c.done).length}/{(a.checklist || []).length} checklist
                  </p>
                  {(a.attachments || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {a.attachments.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          onClick={(e) => { e.stopPropagation(); downloadAttachment(att); }}
                          className="text-[11px] text-primary hover:underline border rounded px-2 py-0.5 max-w-full truncate"
                        >
                          {att.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {a.submissionLink && (
                    <a href={a.submissionLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs hover:bg-accent">
                      <ExternalLink className="h-3.5 w-3.5" /> Link Kumpul
                    </a>
                  )}
                  <Button size="sm" variant="outline" onClick={() => void markSubmitted(a)}>
                    <Send className="h-3.5 w-3.5" /> Kumpulkan
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void createDeadlineReminder(a)}>
                    <BellRing className="h-3.5 w-3.5" /> Ingatkan
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void syncToMainTasks(a)}>
                    Sinkron Tugas
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => void setArchived('academicAssignments', a, true)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => void remove('academicAssignments', a.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Tugas Kuliah' : 'Tugas Kuliah Baru'} maxWidthClass="max-w-2xl">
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
                  if (c) {
                    setCourseName(c.name);
                    if (!lecturer) setLecturer(c.lecturer);
                  }
                }}
              >
                <option value="">Pilih / Input Manual</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nama Mata Kuliah</Label>
              <Input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="mis. Algoritma" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nama Tugas</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Nama Dosen</Label>
              <Input value={lecturer} onChange={(e) => setLecturer(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Deskripsi Tugas</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal Diberikan</Label>
              <Input type="date" value={assignedDate} onChange={(e) => setAssignedDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Tenggat Pengumpulan</Label>
              <Input type="datetime-local" required value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Prioritas</Label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)}>
                <option value="low">Rendah</option>
                <option value="medium">Sedang</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as AcademicAssignmentStatus)}>
                {Object.entries(ASSIGNMENT_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Link Pengumpulan (LMS / Google Form / Drive)</Label>
            <Input value={submissionLink} onChange={(e) => setSubmissionLink(e.target.value)} placeholder="https://..." />
          </div>

          <div className="space-y-1.5">
            <Label>Catatan Pengerjaan</Label>
            <Textarea value={workNotes} onChange={(e) => setWorkNotes(e.target.value)} />
          </div>

          {/* Checklist Tugas */}
          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Checklist Pengerjaan</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Tambah sub-langkah tugas..."
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!newCheckText.trim()) return;
                  setChecklist((p) => [...p, { id: newId(), text: newCheckText.trim(), done: false }]);
                  setNewCheckText('');
                }}
              >
                Tambah
              </Button>
            </div>
            {checklist.map((item) => (
              <label key={item.id} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={(e) =>
                      setChecklist((p) => p.map((x) => (x.id === item.id ? { ...x, done: e.target.checked } : x)))
                    }
                  />
                  <span className={item.done ? 'line-through text-muted-foreground' : ''}>{item.text}</span>
                </span>
                <button type="button" className="text-destructive" onClick={() => setChecklist((p) => p.filter((x) => x.id !== item.id))}>Hapus</button>
              </label>
            ))}
          </div>

          {/* Upload Dokumen */}
          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Lampiran Dokumen Tugas</Label>
            <label className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs cursor-pointer hover:bg-accent">
              <Upload className="h-3.5 w-3.5" /> Upload Dokumen
              <input
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const att = await readAttachmentFromFile(file);
                  setAttachments((p) => [...p, att]);
                }}
              />
            </label>
            {attachments.map((att) => (
              <div key={att.id} className="flex items-center justify-between text-xs border rounded px-2 py-1">
                <span>{att.name}</span>
                <button type="button" className="text-destructive" onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}>Hapus</button>
              </div>
            ))}
          </div>

          {editing && (editing.submissionHistory || []).length > 0 && (
            <div className="rounded-xl border p-3 space-y-1 text-xs">
              <p className="font-semibold">Riwayat Pengumpulan</p>
              {editing.submissionHistory.map((h) => (
                <p key={h.id} className="text-muted-foreground">{formatDate(h.submittedAt)} — {h.note} {h.link ? `(${h.link})` : ''}</p>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">{editing ? 'Perbarui Tugas' : 'Simpan Tugas'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

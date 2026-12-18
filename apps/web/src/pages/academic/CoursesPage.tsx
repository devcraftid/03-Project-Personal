import type { AcademicAttachment, CourseEntity, CourseStatus, CourseType } from '@mylife/shared';
import { Archive, BookOpen, Download, ExternalLink, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { newId } from '@/lib/utils';

export function CoursesPage() {
  const courses = useEntityList('courses');
  const assignments = useEntityList('academicAssignments');
  const { save, remove, setArchived } = useEntityActions();

  const [semesterFilter, setSemesterFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailCourse, setDetailCourse] = useState<CourseEntity | null>(null);
  const [editing, setEditing] = useState<CourseEntity | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState(3);
  const [lecturer, setLecturer] = useState('');
  const [className, setClassName] = useState('');
  const [semester, setSemester] = useState(1);
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [room, setRoom] = useState('');
  const [courseType, setCourseType] = useState<CourseType>('wajib');
  const [status, setStatus] = useState<CourseStatus>('aktif');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AcademicAttachment[]>([]);
  const [materialUrl, setMaterialUrl] = useState('');
  const [materialLabel, setMaterialLabel] = useState('');

  const semesters = useMemo(() => {
    const set = new Set(courses.map((c) => c.semester));
    return [...set].sort((a, b) => a - b);
  }, [courses]);

  const groupedBySemester = useMemo(() => {
    const filtered = courses.filter((c) => semesterFilter === 'all' || String(c.semester) === semesterFilter);
    const map = new Map<number, CourseEntity[]>();
    for (const c of filtered) {
      const list = map.get(c.semester) ?? [];
      list.push(c);
      map.set(c.semester, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [courses, semesterFilter]);

  const openNew = () => {
    setEditing(null);
    setCode('');
    setName('');
    setCredits(3);
    setLecturer('');
    setClassName('A');
    setSemester(1);
    setAcademicYear('2025/2026');
    setRoom('');
    setCourseType('wajib');
    setStatus('aktif');
    setNotes('');
    setAttachments([]);
    setModalOpen(true);
  };

  const openEdit = (c: CourseEntity) => {
    setEditing(c);
    setCode(c.code);
    setName(c.name);
    setCredits(c.credits);
    setLecturer(c.lecturer);
    setClassName(c.className);
    setSemester(c.semester);
    setAcademicYear(c.academicYear);
    setRoom(c.room);
    setCourseType(c.courseType);
    setStatus(c.status);
    setNotes(c.notes);
    setAttachments(c.attachments || []);
    setModalOpen(true);
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const att = await readAttachmentFromFile(file);
    setAttachments((prev) => [...prev, att]);
  };

  const addLinkAttachment = () => {
    if (!materialUrl.trim()) return;
    setAttachments((prev) => [
      ...prev,
      {
        id: newId(),
        name: materialLabel.trim() || materialUrl.trim(),
        url: materialUrl.trim(),
        uploadedAt: new Date().toISOString(),
      },
    ]);
    setMaterialUrl('');
    setMaterialLabel('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await save('courses', {
      ...(editing ?? {}),
      code: code.trim(),
      name: name.trim(),
      credits: Number(credits),
      lecturer: lecturer.trim(),
      className: className.trim(),
      semester: Number(semester),
      academicYear: academicYear.trim(),
      room: room.trim(),
      courseType,
      status,
      notes: notes.trim(),
      attachments,
      scores: editing?.scores ?? { task: 0, quiz: 0, practicum: 0, uts: 0, uas: 0, attendance: 100 },
      weights: editing?.weights ?? { task: 20, quiz: 10, practicum: 10, uts: 25, uas: 25, attendance: 10 },
      finalScore: editing?.finalScore ?? 0,
      letterGrade: editing?.letterGrade ?? 'E',
      gradePoint: editing?.gradePoint ?? 0,
      isPassed: editing?.isPassed ?? (status === 'lulus'),
      retakeHistory: editing?.retakeHistory ?? [],
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" /> Mata Kuliah
          </h1>
          <p className="text-sm text-muted-foreground">Kelola daftar mata kuliah per semester, materi, tugas terkait, dan riwayat nilai.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select className="flex-1 sm:flex-none sm:w-40 min-w-[140px]" value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
            <option value="all">Semua Semester</option>
            {semesters.map((s) => (
              <option key={s} value={String(s)}>Semester {s}</option>
            ))}
          </Select>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Tambah MK
          </Button>
        </div>
      </div>

      {groupedBySemester.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada mata kuliah yang ditambahkan.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedBySemester.map(([sem, list]) => {
            const semCredits = list.reduce((s, c) => s + c.credits, 0);
            return (
              <section key={sem} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Semester {sem}</h2>
                  <Badge variant="secondary">{list.length} MK • {semCredits} SKS</Badge>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.map((c) => {
                    const courseTasks = assignments.filter((a) => a.courseId === c.id);
                    return (
                      <Card key={c.id} className="hover:border-primary/40 transition-colors">
                        <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setDetailCourse(c)}>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {c.code && <Badge variant="outline">{c.code}</Badge>}
                              <Badge variant={c.status === 'lulus' ? 'success' : c.status === 'tidak_lulus' ? 'destructive' : 'secondary'}>
                                {c.status.replace('_', ' ')}
                              </Badge>
                            </div>
                            <CardTitle className="mt-1.5 swipe-x">{c.name}</CardTitle>
                            <p className="text-xs text-muted-foreground mt-0.5 swipe-x">{c.lecturer || 'Dosen belum diisi'}</p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>Edit</Button>
                            <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('courses', c, true)}>
                              <Archive className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('courses', c.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="text-xs space-y-2 cursor-pointer" onClick={() => setDetailCourse(c)}>
                          <div className="flex flex-wrap gap-2 text-muted-foreground">
                            <span>{c.credits} SKS</span>
                            <span>• Kelas {c.className || '-'}</span>
                            <span>• {c.room || 'Ruang -'}</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t">
                            <span>{courseTasks.length} tugas • {(c.attachments || []).length} materi</span>
                            <span className="font-bold text-primary">
                              Nilai: {c.finalScore > 0 ? `${c.letterGrade} (${c.finalScore})` : 'Belum dinilai'}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Detail Mata Kuliah */}
      <Modal
        open={Boolean(detailCourse)}
        onClose={() => setDetailCourse(null)}
        title={detailCourse ? `${detailCourse.code ? `${detailCourse.code} — ` : ''}${detailCourse.name}` : 'Detail Mata Kuliah'}
        maxWidthClass="max-w-2xl"
      >
        {detailCourse && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">SKS</p><p className="font-semibold">{detailCourse.credits}</p></div>
              <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Dosen</p><p className="font-semibold">{detailCourse.lecturer || '-'}</p></div>
              <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Semester</p><p className="font-semibold">{detailCourse.semester} ({detailCourse.academicYear})</p></div>
              <div className="rounded-lg border p-2.5"><p className="text-muted-foreground">Nilai Akhir</p><p className="font-semibold text-primary">{detailCourse.letterGrade} ({detailCourse.finalScore})</p></div>
            </div>
            {detailCourse.notes && (
              <div>
                <h4 className="font-semibold text-xs uppercase text-muted-foreground mb-1">Catatan Khusus Mata Kuliah</h4>
                <p className="rounded-lg border p-3 text-xs whitespace-pre-wrap">{detailCourse.notes}</p>
              </div>
            )}
            <div>
              <h4 className="font-semibold text-xs uppercase text-muted-foreground mb-1.5">Materi Perkuliahan</h4>
              {(detailCourse.attachments || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada materi terlampir.</p>
              ) : (
                <div className="space-y-1.5">
                  {detailCourse.attachments.map((att) => (
                    <div key={att.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 truncate"><FileText className="h-3.5 w-3.5 text-primary" /> {att.name}</span>
                      <Button size="sm" variant="outline" onClick={() => downloadAttachment(att)}>
                        {att.url ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />} Buka
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h4 className="font-semibold text-xs uppercase text-muted-foreground mb-1.5">Tugas Mata Kuliah Ini</h4>
              {assignments.filter((a) => a.courseId === detailCourse.id).length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada tugas pada mata kuliah ini.</p>
              ) : (
                <div className="space-y-1.5">
                  {assignments
                    .filter((a) => a.courseId === detailCourse.id)
                    .map((a) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                        <span>{a.title}</span>
                        <Badge variant="outline">{a.status.replace(/_/g, ' ')}</Badge>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Form Tambah / Edit MK */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Mata Kuliah' : 'Mata Kuliah Baru'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Kode MK</Label>
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="IF101" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Nama Mata Kuliah</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Jumlah SKS</Label>
              <Input type="number" min={1} max={12} value={credits} onChange={(e) => setCredits(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Semester</Label>
              <Input type="number" min={1} max={16} value={semester} onChange={(e) => setSemester(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Tahun Akademik</Label>
              <Input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Dosen</Label>
              <Input value={lecturer} onChange={(e) => setLecturer(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Kelas</Label>
              <Input value={className} onChange={(e) => setClassName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Ruangan</Label>
              <Input value={room} onChange={(e) => setRoom(e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis MK</Label>
              <Select value={courseType} onChange={(e) => setCourseType(e.target.value as CourseType)}>
                <option value="wajib">Wajib</option>
                <option value="pilihan">Pilihan</option>
                <option value="praktikum">Praktikum</option>
                <option value="umum">Mata Kuliah Umum</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as CourseStatus)}>
                <option value="aktif">Aktif</option>
                <option value="lulus">Lulus</option>
                <option value="tidak_lulus">Tidak Lulus</option>
                <option value="mengulang">Mengulang</option>
                <option value="rencana">Rencana</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Catatan Khusus</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Aturan penilaian, silabus, atau catatan dosen..." />
          </div>
          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Lampiran Materi Perkuliahan</Label>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer hover:bg-accent">
                <Upload className="h-3.5 w-3.5" /> Upload File
                <input type="file" className="hidden" onChange={(e) => void handleAttachFile(e)} />
              </label>
              <Input
                className="flex-1 min-w-[140px]"
                placeholder="Nama materi (opsional)"
                value={materialLabel}
                onChange={(e) => setMaterialLabel(e.target.value)}
              />
              <Input
                className="flex-1 min-w-[160px]"
                placeholder="https://drive.google.com/..."
                value={materialUrl}
                onChange={(e) => setMaterialUrl(e.target.value)}
              />
              <Button type="button" size="sm" variant="outline" onClick={addLinkAttachment}>Tambah Link</Button>
            </div>
            {attachments.map((att) => (
              <div key={att.id} className="flex items-center justify-between text-xs border rounded px-2.5 py-1">
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                  className="text-destructive ml-2"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">{editing ? 'Perbarui MK' : 'Simpan MK'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

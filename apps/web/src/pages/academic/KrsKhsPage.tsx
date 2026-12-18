import type { AcademicAttachment, AcademicEnrollmentEntity, EnrollmentCourseItem } from '@mylife/shared';
import { AlertCircle, ClipboardList, Download, Plus, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { downloadAttachment, letterToGradePoint, readAttachmentFromFile } from '@/lib/academic';
import { newId } from '@/lib/utils';

export function KrsKhsPage() {
  const enrollments = useEntityList('academicEnrollments');
  const courses = useEntityList('courses');
  const { save, remove } = useEntityActions();

  const [tab, setTab] = useState<'krs' | 'khs' | 'compare'>('krs');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicEnrollmentEntity | null>(null);

  const [semester, setSemester] = useState(1);
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [krsStatus, setKrsStatus] = useState<'draft' | 'diajukan' | 'disetujui' | 'revisi'>('disetujui');
  const [notes, setNotes] = useState('');
  const [krsProofFile, setKrsProofFile] = useState<AcademicAttachment | null>(null);
  const [khsProofFile, setKhsProofFile] = useState<AcademicAttachment | null>(null);
  const [courseItems, setCourseItems] = useState<EnrollmentCourseItem[]>([]);

  // Quick add course item inside modal
  const [pickedCourseId, setPickedCourseId] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [itemLecturer, setItemLecturer] = useState('');
  const [itemClass, setItemClass] = useState('A');
  const [itemCredits, setItemCredits] = useState(3);
  const [itemGrade, setItemGrade] = useState('A');
  const [itemInKrs, setItemInKrs] = useState(true);
  const [itemInKhs, setItemInKhs] = useState(true);

  const summary = useMemo(() => {
    const sorted = [...enrollments].sort((a, b) => a.semester - b.semester);
    const totalCredits = sorted.reduce((s, e) => s + e.totalCredits, 0);
    const failedItems: Array<{ semester: number; item: EnrollmentCourseItem }> = [];
    let weighted = 0;
    let khsCredits = 0;
    for (const en of sorted) {
      for (const it of en.courseItems || []) {
        if (it.inKhs) {
          khsCredits += it.credits;
          weighted += it.gradePoint * it.credits;
          if (!it.passed) failedItems.push({ semester: en.semester, item: it });
        }
      }
    }
    const overallIpk = khsCredits > 0 ? Number((weighted / khsCredits).toFixed(2)) : 0;
    return { sorted, totalCredits, khsCredits, overallIpk, failedItems };
  }, [enrollments]);

  const openNew = () => {
    setEditing(null);
    setSemester(enrollments.length + 1);
    setAcademicYear('2025/2026');
    setKrsStatus('disetujui');
    setNotes('');
    setKrsProofFile(null);
    setKhsProofFile(null);
    setCourseItems([]);
    setModalOpen(true);
  };

  const openEdit = (en: AcademicEnrollmentEntity) => {
    setEditing(en);
    setSemester(en.semester);
    setAcademicYear(en.academicYear);
    setKrsStatus(en.krsStatus);
    setNotes(en.notes);
    setKrsProofFile(en.krsProofFile ?? null);
    setKhsProofFile(en.khsProofFile ?? null);
    setCourseItems(en.courseItems || []);
    setModalOpen(true);
  };

  const addItemToList = () => {
    if (!itemName.trim()) return;
    const conv = letterToGradePoint(itemGrade);
    setCourseItems((prev) => [
      ...prev,
      {
        id: newId(),
        courseId: pickedCourseId || null,
        code: itemCode.trim(),
        name: itemName.trim(),
        lecturer: itemLecturer.trim(),
        className: itemClass.trim(),
        credits: Number(itemCredits),
        finalScore: Math.round((conv.point / 4) * 100),
        letterGrade: itemGrade,
        gradePoint: conv.point,
        inKrs: itemInKrs,
        inKhs: itemInKhs,
        passed: conv.passed,
      },
    ]);
    setPickedCourseId('');
    setItemName('');
    setItemCode('');
    setItemLecturer('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalCredits = courseItems.filter((x) => x.inKrs).reduce((s, x) => s + x.credits, 0);
    const khsList = courseItems.filter((x) => x.inKhs);
    const khsCredits = khsList.reduce((s, x) => s + x.credits, 0);
    const weighted = khsList.reduce((s, x) => s + x.gradePoint * x.credits, 0);
    const ips = khsCredits > 0 ? Number((weighted / khsCredits).toFixed(2)) : 0;

    await save('academicEnrollments', {
      ...(editing ?? {}),
      semester: Number(semester),
      academicYear: academicYear.trim(),
      krsStatus,
      krsProofFile,
      khsProofFile,
      totalCredits,
      ips,
      ipk: summary.overallIpk || ips,
      courseItems,
      notes: notes.trim(),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" /> KRS & KHS
          </h1>
          <p className="text-sm text-muted-foreground">Kelola Kartu Rencana Studi, Kartu Hasil Studi, perbandingan KRS vs KHS, dan rekap SKS.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Tambah Semester KRS/KHS</Button>
      </div>

      {/* Ringkasan Rekap SKS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Semester</p><p className="text-2xl font-bold mt-1">{summary.sorted.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Rekap SKS KRS</p><p className="text-2xl font-bold mt-1">{summary.totalCredits} SKS</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">IPK KHS Keseluruhan</p><p className="text-2xl font-bold text-primary mt-1">{summary.overallIpk.toFixed(2)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">MK Belum Lulus</p><p className="text-2xl font-bold text-rose-500 mt-1">{summary.failedItems.length}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border p-1 bg-muted/40 w-full sm:w-fit">
        {([
          ['krs', 'Riwayat KRS'],
          ['khs', 'Riwayat KHS'],
          ['compare', 'Perbandingan & Deteksi'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === key ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {summary.sorted.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada data KRS / KHS semester.</CardContent></Card>
      ) : tab === 'compare' ? (
        <div className="space-y-4">
          {summary.failedItems.length > 0 && (
            <Card className="border-rose-500/40">
              <CardHeader><CardTitle className="text-sm text-rose-500 flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Deteksi Mata Kuliah Belum Lulus</CardTitle></CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {summary.failedItems.map(({ semester: sem, item }) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 border rounded px-3 py-2">
                    <span className="swipe-x min-w-0 flex-1">Sem {sem} — {item.name} ({item.credits} SKS)</span>
                    <Badge variant="destructive" className="shrink-0">{item.letterGrade}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {summary.sorted.map((en) => {
            const onlyKrs = (en.courseItems || []).filter((x) => x.inKrs && !x.inKhs);
            const onlyKhs = (en.courseItems || []).filter((x) => !x.inKrs && x.inKhs);
            return (
              <Card key={en.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Perbandingan KRS vs KHS — Semester {en.semester} ({en.academicYear})</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2">
                  <p>Total MK di KRS: <strong>{(en.courseItems || []).filter((x) => x.inKrs).length}</strong> • Di KHS: <strong>{(en.courseItems || []).filter((x) => x.inKhs).length}</strong> • IPS: <strong>{en.ips.toFixed(2)}</strong></p>
                  {onlyKrs.length > 0 && <p className="text-amber-500">Ada di KRS tapi belum ada di KHS: {onlyKrs.map((x) => x.name).join(', ')}</p>}
                  {onlyKhs.length > 0 && <p className="text-sky-500">Ada di KHS tapi tidak di KRS: {onlyKhs.map((x) => x.name).join(', ')}</p>}
                  {onlyKrs.length === 0 && onlyKhs.length === 0 && <p className="text-emerald-500">Seluruh mata kuliah KRS & KHS sinkron.</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {summary.sorted.map((en) => (
            <Card key={en.id}>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                <div className="min-w-0">
                  <CardTitle className="text-base">Semester {en.semester} ({en.academicYear})</CardTitle>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <Badge variant={en.krsStatus === 'disetujui' ? 'success' : 'warning'}>KRS: {en.krsStatus}</Badge>
                    <Badge variant="secondary">{en.totalCredits} SKS</Badge>
                    {tab === 'khs' && <Badge variant="default">IPS {en.ips.toFixed(2)}</Badge>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {tab === 'krs' && en.krsProofFile && (
                    <Button size="sm" variant="outline" onClick={() => downloadAttachment(en.krsProofFile!)}>
                      <Download className="h-3.5 w-3.5" /> Bukti KRS
                    </Button>
                  )}
                  {tab === 'khs' && en.khsProofFile && (
                    <Button size="sm" variant="outline" onClick={() => downloadAttachment(en.khsProofFile!)}>
                      <Download className="h-3.5 w-3.5" /> Dokumen KHS
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openEdit(en)}>Edit</Button>
                  <Button size="icon" variant="ghost" onClick={() => void remove('academicEnrollments', en.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {(en.courseItems || [])
                  .filter((it) => (tab === 'krs' ? it.inKrs : it.inKhs))
                  .map((it) => (
                    <div key={it.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold swipe-x">{it.code ? `${it.code} • ` : ''}{it.name}</p>
                        <p className="text-muted-foreground swipe-x">({it.credits} SKS • Kelas {it.className || '-'} • {it.lecturer || '-'})</p>
                      </div>
                      {tab === 'khs' && (
                        <Badge variant={it.passed ? 'success' : 'destructive'} className="self-start sm:self-auto shrink-0">
                          {it.letterGrade} (Mutu {it.gradePoint.toFixed(1)})
                        </Badge>
                      )}
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit KRS/KHS Sem ${semester}` : 'Data KRS & KHS Semester'} maxWidthClass="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Semester</Label><Input type="number" min={1} max={16} value={semester} onChange={(e) => setSemester(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Tahun Akademik</Label><Input required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Status Persetujuan KRS</Label>
              <Select value={krsStatus} onChange={(e) => setKrsStatus(e.target.value as 'draft' | 'diajukan' | 'disetujui' | 'revisi')}>
                <option value="draft">Draft</option>
                <option value="diajukan">Diajukan</option>
                <option value="disetujui">Disetujui</option>
                <option value="revisi">Perlu Revisi</option>
              </Select>
            </div>
          </div>

          {/* Upload Bukti KRS & KHS */}
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {krsProofFile ? `KRS: ${krsProofFile.name}` : 'Upload Bukti KRS'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setKrsProofFile(await readAttachmentFromFile(f)); }} />
            </label>
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {khsProofFile ? `KHS: ${khsProofFile.name}` : 'Upload Dokumen KHS'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setKhsProofFile(await readAttachmentFromFile(f)); }} />
            </label>
          </div>

          {/* Tambah MK ke KRS/KHS */}
          <div className="rounded-xl border p-3 space-y-3">
            <Label className="text-xs font-semibold">Tambah Mata Kuliah ke KRS & KHS</Label>
            <div className="grid sm:grid-cols-3 gap-2">
              <Select
                value={pickedCourseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setPickedCourseId(id);
                  const found = courses.find((c) => c.id === id);
                  if (found) {
                    setItemName(found.name);
                    setItemCode(found.code);
                    setItemLecturer(found.lecturer);
                    setItemClass(found.className);
                    setItemCredits(found.credits);
                    if (found.letterGrade) setItemGrade(found.letterGrade);
                  }
                }}
              >
                <option value="">Pilih dari daftar MK</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Input placeholder="Kode MK" value={itemCode} onChange={(e) => setItemCode(e.target.value)} />
              <Input placeholder="Nama Mata Kuliah" value={itemName} onChange={(e) => setItemName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Input placeholder="Dosen" value={itemLecturer} onChange={(e) => setItemLecturer(e.target.value)} />
              <Input placeholder="Kelas" value={itemClass} onChange={(e) => setItemClass(e.target.value)} />
              <Input type="number" min={1} max={10} placeholder="SKS" value={itemCredits} onChange={(e) => setItemCredits(Number(e.target.value))} />
              <Select value={itemGrade} onChange={(e) => setItemGrade(e.target.value)}>
                {['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'E'].map((g) => <option key={g} value={g}>Nilai {g}</option>)}
              </Select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex gap-4">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={itemInKrs} onChange={(e) => setItemInKrs(e.target.checked)} /> Masuk KRS</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={itemInKhs} onChange={(e) => setItemInKhs(e.target.checked)} /> Masuk KHS</label>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addItemToList}>Tambahkan MK</Button>
            </div>

            {courseItems.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t max-h-40 overflow-y-auto">
                {courseItems.map((it) => (
                  <div key={it.id} className="flex items-center justify-between text-xs border rounded px-2.5 py-1">
                    <span>{it.name} ({it.credits} SKS • {it.letterGrade})</span>
                    <button type="button" className="text-destructive" onClick={() => setCourseItems((p) => p.filter((x) => x.id !== it.id))}>Hapus</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5"><Label>Catatan</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan KRS / KHS</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

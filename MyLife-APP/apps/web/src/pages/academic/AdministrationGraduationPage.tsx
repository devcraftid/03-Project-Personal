import type { AcademicAdminRecordEntity, AcademicAttachment, AcademicChecklistItem } from '@mylife/shared';
import { CheckCircle2, CreditCard, Download, FileBadge, GraduationCap, Plus, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { computeCourseStats, downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { formatCurrency, formatDate, newId, toLocalDateInput } from '@/lib/utils';

const DEFAULT_GRADUATION_CHECKLIST: Array<{ label: string; category: string }> = [
  { label: 'Total SKS minimum terpenuhi', category: 'SKS' },
  { label: 'Tidak ada nilai D/E (MK wajib lulus semua)', category: 'Nilai' },
  { label: 'Bebas administrasi keuangan / UKT lunas', category: 'Bebas Administrasi' },
  { label: 'Bebas pustaka / perpustakaan kampus', category: 'Bebas Perpustakaan' },
  { label: 'Pengumpulan naskah & dokumen Skripsi final', category: 'Skripsi Final' },
  { label: 'Pendaftaran Yudisium fakultas', category: 'Yudisium' },
  { label: 'Pendaftaran Wisuda & toga', category: 'Wisuda' },
];

export function AdministrationGraduationPage() {
  const records = useEntityList('academicAdminRecords');
  const courses = useEntityList('courses');
  const profiles = useEntityList('studentProfiles');
  const { save, remove } = useEntityActions();

  const [tab, setTab] = useState<'ukt' | 'surat' | 'kelulusan'>('ukt');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicAdminRecordEntity | null>(null);

  const [recordKind, setRecordKind] = useState<'ukt' | 'surat' | 'kelulusan'>('ukt');
  const [title, setTitle] = useState('');
  const [semester, setSemester] = useState(1);
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [paidAt, setPaidAt] = useState('');
  const [status, setStatus] = useState('belum');
  const [letterType, setLetterType] = useState<AcademicAdminRecordEntity['letterType']>('aktif_kuliah');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AcademicAttachment[]>([]);
  const [checklist, setChecklist] = useState<AcademicChecklistItem[]>([]);

  const targetCredits = profiles[0]?.targetCredits ?? 144;
  const stats = useMemo(() => computeCourseStats(courses, targetCredits), [courses, targetCredits]);

  const uktRecords = records.filter((r) => r.recordKind === 'ukt');
  const letterRecords = records.filter((r) => r.recordKind === 'surat');
  const gradRecords = records.filter((r) => r.recordKind === 'kelulusan');

  const openNew = (kind: 'ukt' | 'surat' | 'kelulusan') => {
    setEditing(null);
    setRecordKind(kind);
    setTitle(kind === 'ukt' ? `UKT Semester ${uktRecords.length + 1}` : kind === 'surat' ? 'Pengajuan Surat Aktif Kuliah' : 'Persiapan Kelulusan & Wisuda');
    setSemester(1);
    setAmount(0);
    setDueDate('');
    setPaidAt('');
    setStatus(kind === 'ukt' ? 'belum_bayar' : kind === 'surat' ? 'diajukan' : 'proses');
    setLetterType('aktif_kuliah');
    setNotes('');
    setAttachments([]);
    setChecklist(
      kind === 'kelulusan'
        ? DEFAULT_GRADUATION_CHECKLIST.map((c) => ({ id: newId(), text: `[${c.category}] ${c.label}`, done: false }))
        : [],
    );
    setModalOpen(true);
  };

  const openEdit = (r: AcademicAdminRecordEntity) => {
    setEditing(r);
    setRecordKind(r.recordKind);
    setTitle(r.title);
    setSemester(r.semester);
    setAmount(r.amount);
    setDueDate(toLocalDateInput(r.dueDate));
    setPaidAt(toLocalDateInput(r.paidAt));
    setStatus(r.status);
    setLetterType(r.letterType);
    setNotes(r.notes);
    setAttachments(r.attachments || []);
    setChecklist(r.checklist || []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await save('academicAdminRecords', {
      ...(editing ?? {}),
      recordKind,
      title: title.trim(),
      semester: Number(semester),
      amount: Number(amount),
      dueDate: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null,
      paidAt: paidAt ? new Date(`${paidAt}T12:00:00`).toISOString() : null,
      status: status.trim(),
      letterType,
      checklist,
      attachments,
      notes: notes.trim(),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const createDefaultGradChecklist = async () => {
    await save('academicAdminRecords', {
      recordKind: 'kelulusan',
      title: 'Checklist Kelulusan, Yudisium & Wisuda',
      semester: profiles[0]?.activeSemester ?? 8,
      amount: 0,
      dueDate: null,
      paidAt: null,
      status: 'proses',
      letterType: 'lainnya',
      checklist: DEFAULT_GRADUATION_CHECKLIST.map((c) => ({ id: newId(), text: `[${c.category}] ${c.label}`, done: false })),
      attachments: [],
      notes: 'Checklist otomatis persiapan kelulusan',
      isArchived: false,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-primary" /> Administrasi & Kelulusan
          </h1>
          <p className="text-sm text-muted-foreground">Pembayaran UKT, pengajuan surat kampus, pemeriksaan SKS/nilai, yudisium, dan wisuda.</p>
        </div>
        <Button onClick={() => openNew(tab)}>
          <Plus className="h-4 w-4" /> Tambah {tab === 'ukt' ? 'Pembayaran UKT' : tab === 'surat' ? 'Surat / Dokumen' : 'Persiapan Kelulusan'}
        </Button>
      </div>

      <div className="inline-flex rounded-lg border p-0.5 bg-muted/40">
        {([
          ['ukt', 'Pembayaran UKT'],
          ['surat', 'Pengajuan Surat & Dokumen'],
          ['kelulusan', 'Persiapan Kelulusan & Wisuda'],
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

      {tab === 'ukt' && (
        <div className="space-y-3">
          {uktRecords.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada catatan pembayaran UKT.</CardContent></Card>
          ) : (
            uktRecords.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="cursor-pointer min-w-0 flex-1" onClick={() => openEdit(r)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <CreditCard className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-semibold text-sm swipe-x min-w-0">{r.title}</span>
                      <Badge variant="outline">Sem {r.semester}</Badge>
                      <Badge variant={r.status === 'lunas' ? 'success' : 'warning'}>{r.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 break-words">
                      Nominal: <strong>{formatCurrency(r.amount, 'IDR')}</strong> • Batas: {r.dueDate ? formatDate(r.dueDate) : '-'} {r.paidAt ? `• Dibayar: ${formatDate(r.paidAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                    {r.status !== 'lunas' && (
                      <Button size="sm" variant="outline" onClick={() => void save('academicAdminRecords', { ...r, status: 'lunas', paidAt: new Date().toISOString() })}>
                        Tandai Lunas
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={() => void remove('academicAdminRecords', r.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'surat' && (
        <div className="space-y-3">
          {letterRecords.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada pengajuan surat atau dokumen akademik.</CardContent></Card>
          ) : (
            letterRecords.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="cursor-pointer min-w-0 flex-1 space-y-1" onClick={() => openEdit(r)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <FileBadge className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-semibold text-sm swipe-x min-w-0">{r.title}</span>
                      <Badge variant="secondary">{r.letterType.replace(/_/g, ' ')}</Badge>
                      <Badge variant={r.status === 'selesai' ? 'success' : 'warning'}>{r.status}</Badge>
                    </div>
                    {r.notes && <p className="text-xs text-muted-foreground break-words">{r.notes}</p>}
                    <div className="flex flex-wrap gap-1.5">
                      {(r.attachments || []).map((att) => (
                        <button key={att.id} type="button" onClick={(e) => { e.stopPropagation(); downloadAttachment(att); }} className="inline-flex items-center gap-1 text-[11px] text-primary border rounded px-2 py-0.5 hover:underline max-w-full truncate">
                          <Download className="h-3 w-3 shrink-0" /> {att.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" className="shrink-0 self-end sm:self-auto" onClick={() => void remove('academicAdminRecords', r.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'kelulusan' && (
        <div className="space-y-4">
          {/* Pemeriksaan SKS & Nilai Otomatis */}
          <div className="grid sm:grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-4 text-xs">
                <p className="text-muted-foreground">Pemeriksaan SKS</p>
                <p className="text-lg font-bold mt-1">{stats.passedCredits} / {targetCredits} SKS</p>
                <Badge variant={stats.passedCredits >= targetCredits ? 'success' : 'warning'} className="mt-1">
                  {stats.passedCredits >= targetCredits ? 'SKS Memenuhi Syarat' : `Kurang ${targetCredits - stats.passedCredits} SKS`}
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-xs">
                <p className="text-muted-foreground">Pemeriksaan Nilai & IPK</p>
                <p className="text-lg font-bold mt-1">IPK {stats.ipk.toFixed(2)}</p>
                <Badge variant={stats.failedCourses.length === 0 ? 'success' : 'destructive'} className="mt-1">
                  {stats.failedCourses.length === 0 ? 'Tidak ada nilai D/E' : `${stats.failedCourses.length} MK belum lulus`}
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-xs">
                <p className="text-muted-foreground">Status Bebas UKT</p>
                <p className="text-lg font-bold mt-1">{uktRecords.filter((u) => u.status !== 'lunas').length} Tagihan Aktif</p>
                <Badge variant={uktRecords.every((u) => u.status === 'lunas') ? 'success' : 'warning'} className="mt-1">
                  {uktRecords.every((u) => u.status === 'lunas') ? 'Bebas Administrasi' : 'Ada UKT Belum Lunas'}
                </Badge>
              </CardContent>
            </Card>
          </div>

          {gradRecords.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-3">
                <p className="text-sm text-muted-foreground">Belum ada checklist persiapan yudisium, bebas perpustakaan, skripsi final & wisuda.</p>
                <Button onClick={() => void createDefaultGradChecklist()}><CheckCircle2 className="h-4 w-4" /> Buat Checklist Kelulusan Standar</Button>
              </CardContent>
            </Card>
          ) : (
            gradRecords.map((r) => (
              <Card key={r.id}>
                <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                  <CardTitle className="text-base cursor-pointer swipe-x min-w-0 flex-1" onClick={() => openEdit(r)}>{r.title}</CardTitle>
                  <Button size="icon" variant="ghost" className="shrink-0" onClick={() => void remove('academicAdminRecords', r.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {(r.checklist || []).map((c) => (
                    <label key={c.id} className="flex items-center gap-2 border rounded-lg px-3 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.done}
                        onChange={(e) => {
                          const next = r.checklist.map((x) => (x.id === c.id ? { ...x, done: e.target.checked } : x));
                          void save('academicAdminRecords', { ...r, checklist: next });
                        }}
                      />
                      <span className={c.done ? 'line-through text-muted-foreground' : ''}>{c.text}</span>
                    </label>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(r.attachments || []).map((att) => (
                      <Button key={att.id} size="sm" variant="outline" onClick={() => downloadAttachment(att)}>
                        <Download className="h-3.5 w-3.5" /> {att.name}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Catatan Administrasi' : 'Tambah Catatan Administrasi'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Judul</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Semester</Label><Input type="number" min={1} max={16} value={semester} onChange={(e) => setSemester(Number(e.target.value))} /></div>
          </div>

          {recordKind === 'ukt' && (
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label>Nominal UKT</Label><Input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
              <div className="space-y-1.5"><Label>Batas Pembayaran</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="belum_bayar">Belum Bayar</option>
                  <option value="lunas">Lunas</option>
                  <option value="cicilan">Cicilan</option>
                </Select>
              </div>
            </div>
          )}

          {recordKind === 'surat' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Jenis Dokumen / Surat</Label>
                <Select value={letterType} onChange={(e) => setLetterType(e.target.value as AcademicAdminRecordEntity['letterType'])}>
                  <option value="aktif_kuliah">Surat Aktif Kuliah</option>
                  <option value="keterangan_mahasiswa">Surat Keterangan Mahasiswa</option>
                  <option value="transkrip">Transkrip Nilai</option>
                  <option value="kartu_mahasiswa">Kartu Mahasiswa</option>
                  <option value="lainnya">Dokumen Akademik Lainnya</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="diajukan">Diajukan</option>
                  <option value="diproses">Diproses</option>
                  <option value="selesai">Selesai / Diterima</option>
                </Select>
              </div>
            </div>
          )}

          <div className="space-y-1.5"><Label>Catatan / Keterangan</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></div>

          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Upload Bukti / Dokumen</Label>
            <label className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs cursor-pointer hover:bg-accent">
              <Upload className="h-3.5 w-3.5" /> Pilih File
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const att = await readAttachmentFromFile(f); setAttachments((p) => [...p, att]); } }} />
            </label>
            {attachments.map((att) => (
              <div key={att.id} className="flex items-center justify-between text-xs border rounded px-2 py-1">
                <span>{att.name}</span>
                <button type="button" className="text-destructive" onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}>Hapus</button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

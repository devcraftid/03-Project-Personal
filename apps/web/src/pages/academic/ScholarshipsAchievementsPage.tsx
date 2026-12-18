import type { AcademicAttachment, ScholarshipAchievementEntity } from '@mylife/shared';
import { Award, Download, ExternalLink, Plus, Trash2, Trophy, Upload } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { formatCurrency, formatDate, toLocalDateInput } from '@/lib/utils';

export function ScholarshipsAchievementsPage() {
  const items = useEntityList('scholarshipsAchievements');
  const { save, remove } = useEntityActions();

  const [tab, setTab] = useState<'beasiswa' | 'prestasi'>('beasiswa');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScholarshipAchievementEntity | null>(null);

  const [entryKind, setEntryKind] = useState<'beasiswa' | 'prestasi'>('beasiswa');
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [category, setCategory] = useState<ScholarshipAchievementEntity['category']>('akademik');
  const [level, setLevel] = useState('Nasional');
  const [amount, setAmount] = useState(0);
  const [deadlineOrDate, setDeadlineOrDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [registrationLink, setRegistrationLink] = useState('');
  const [requirements, setRequirements] = useState('');
  const [status, setStatus] = useState('terdaftar');
  const [description, setDescription] = useState('');
  const [certificateFile, setCertificateFile] = useState<AcademicAttachment | null>(null);
  const [documentationFile, setDocumentationFile] = useState<AcademicAttachment | null>(null);

  const filtered = items.filter((x) => x.entryKind === tab);

  const openNew = () => {
    setEditing(null);
    setEntryKind(tab);
    setTitle('');
    setOrganizer('');
    setCategory(tab === 'beasiswa' ? 'akademik' : 'kompetisi');
    setLevel('Nasional');
    setAmount(0);
    setDeadlineOrDate(new Date().toISOString().slice(0, 10));
    setRegistrationLink('');
    setRequirements('');
    setStatus(tab === 'beasiswa' ? 'persiapan_berkas' : 'diraih');
    setDescription('');
    setCertificateFile(null);
    setDocumentationFile(null);
    setModalOpen(true);
  };

  const openEdit = (x: ScholarshipAchievementEntity) => {
    setEditing(x);
    setEntryKind(x.entryKind);
    setTitle(x.title);
    setOrganizer(x.organizer);
    setCategory(x.category);
    setLevel(x.level);
    setAmount(x.amount);
    setDeadlineOrDate(toLocalDateInput(x.deadlineOrDate));
    setRegistrationLink(x.registrationLink);
    setRequirements(x.requirements);
    setStatus(x.status);
    setDescription(x.description);
    setCertificateFile(x.certificateFile ?? null);
    setDocumentationFile(x.documentationFile ?? null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await save('scholarshipsAchievements', {
      ...(editing ?? {}),
      entryKind,
      title: title.trim(),
      organizer: organizer.trim(),
      category,
      level: level.trim(),
      amount: Number(amount),
      deadlineOrDate: new Date(`${deadlineOrDate}T09:00:00`).toISOString(),
      registrationLink: registrationLink.trim(),
      requirements: requirements.trim(),
      status: status.trim(),
      description: description.trim(),
      certificateFile,
      documentationFile,
      history: editing?.history ?? [],
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" /> Beasiswa & Prestasi
          </h1>
          <p className="text-sm text-muted-foreground">Kelola pendaftaran beasiswa serta dokumentasi dan sertifikat prestasi mahasiswa.</p>
        </div>
        <div className="flex gap-2">
          <div className="inline-flex rounded-lg border p-0.5 bg-muted/40">
            <button
              type="button"
              onClick={() => setTab('beasiswa')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'beasiswa' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Beasiswa
            </button>
            <button
              type="button"
              onClick={() => setTab('prestasi')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${tab === 'prestasi' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Prestasi
            </button>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Tambah {tab === 'beasiswa' ? 'Beasiswa' : 'Prestasi'}
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada data {tab}.</CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="cursor-pointer min-w-0 flex-1" onClick={() => openEdit(item)}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Award className="h-4 w-4 text-amber-500 shrink-0" />
                      <span className="font-semibold text-sm swipe-x min-w-0">{item.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 swipe-x">{item.organizer || 'Penyelenggara -'}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="shrink-0" onClick={() => void remove('scholarshipsAchievements', item.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  <Badge variant="outline">{item.category}</Badge>
                  {item.entryKind === 'prestasi' ? (
                    <Badge variant="secondary">Tingkat {item.level}</Badge>
                  ) : (
                    <Badge variant="success">{formatCurrency(item.amount, 'IDR')}</Badge>
                  )}
                  <Badge>{item.status}</Badge>
                </div>

                <p className="text-xs text-muted-foreground">
                  {item.entryKind === 'beasiswa' ? 'Batas daftar:' : 'Tanggal pencapaian:'} {formatDate(item.deadlineOrDate)}
                </p>
                {item.requirements && <p className="text-xs text-muted-foreground line-clamp-2">Syarat: {item.requirements}</p>}
                {item.description && <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>}

                <div className="flex flex-wrap gap-2 pt-1">
                  {item.registrationLink && (
                    <a href={item.registrationLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <ExternalLink className="h-3.5 w-3.5" /> Link Pendaftaran
                    </a>
                  )}
                  {item.certificateFile && (
                    <Button size="sm" variant="outline" onClick={() => downloadAttachment(item.certificateFile!)}>
                      <Download className="h-3.5 w-3.5" /> Sertifikat
                    </Button>
                  )}
                  {item.documentationFile && (
                    <Button size="sm" variant="outline" onClick={() => downloadAttachment(item.documentationFile!)}>
                      <Download className="h-3.5 w-3.5" /> Dokumentasi
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Data' : entryKind === 'beasiswa' ? 'Beasiswa Baru' : 'Prestasi Baru'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{entryKind === 'beasiswa' ? 'Nama Beasiswa' : 'Nama Prestasi'}</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5"><Label>Penyelenggara</Label><Input value={organizer} onChange={(e) => setOrganizer(e.target.value)} /></div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as ScholarshipAchievementEntity['category'])}>
                <option value="akademik">Akademik</option>
                <option value="nonakademik">Nonakademik</option>
                <option value="organisasi">Organisasi</option>
                <option value="kompetisi">Kompetisi</option>
                <option value="seminar">Seminar</option>
                <option value="pelatihan">Pelatihan</option>
              </Select>
            </div>
            {entryKind === 'beasiswa' ? (
              <div className="space-y-1.5"><Label>Nominal Beasiswa (Rp)</Label><Input type="number" min={0} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
            ) : (
              <div className="space-y-1.5"><Label>Tingkat Prestasi</Label><Input value={level} onChange={(e) => setLevel(e.target.value)} placeholder="Kampus / Nasional / Internasional" /></div>
            )}
            <div className="space-y-1.5"><Label>{entryKind === 'beasiswa' ? 'Batas Pendaftaran' : 'Tanggal Pencapaian'}</Label><Input type="date" required value={deadlineOrDate} onChange={(e) => setDeadlineOrDate(e.target.value)} /></div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Status Pengajuan / Pencapaian</Label><Input value={status} onChange={(e) => setStatus(e.target.value)} placeholder="terdaftar / lolos / diraih" /></div>
            {entryKind === 'beasiswa' && (
              <div className="space-y-1.5"><Label>Link Pendaftaran</Label><Input value={registrationLink} onChange={(e) => setRegistrationLink(e.target.value)} /></div>
            )}
          </div>

          {entryKind === 'beasiswa' && (
            <div className="space-y-1.5"><Label>Persyaratan Beasiswa</Label><Textarea value={requirements} onChange={(e) => setRequirements(e.target.value)} /></div>
          )}
          <div className="space-y-1.5"><Label>Keterangan</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {certificateFile ? certificateFile.name : 'Upload Sertifikat'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCertificateFile(await readAttachmentFromFile(f)); }} />
            </label>
            <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent">
              <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {documentationFile ? documentationFile.name : 'Upload Dokumentasi'}</span>
              <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setDocumentationFile(await readAttachmentFromFile(f)); }} />
            </label>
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

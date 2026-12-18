import type { AcademicAdvisingEntity, AcademicAttachment, AcademicChecklistItem } from '@mylife/shared';
import { BellRing, Download, Plus, Trash2, Upload, Users } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { formatDate, newId, toLocalDateInput, toLocalDateTimeInput } from '@/lib/utils';

export function AcademicAdvisingPage() {
  const advisings = useEntityList('academicAdvisings');
  const { save, remove } = useEntityActions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicAdvisingEntity | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [advisorName, setAdvisorName] = useState('');
  const [advisingType, setAdvisingType] = useState<'pa' | 'skripsi' | 'lainnya'>('pa');
  const [consultDate, setConsultDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [consultTime, setConsultTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [topic, setTopic] = useState('');
  const [resultNotes, setResultNotes] = useState('');
  const [followUpAction, setFollowUpAction] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [nextScheduleAt, setNextScheduleAt] = useState('');
  const [status, setStatus] = useState<'terjadwal' | 'selesai' | 'dibatalkan'>('terjadwal');
  const [questionsChecklist, setQuestionsChecklist] = useState<AcademicChecklistItem[]>([]);
  const [newQ, setNewQ] = useState('');
  const [attachments, setAttachments] = useState<AcademicAttachment[]>([]);

  const openNew = () => {
    setEditing(null);
    setAdvisorName('');
    setAdvisingType('pa');
    setConsultDate(new Date().toISOString().slice(0, 10));
    setConsultTime('10:00');
    setLocation('');
    setTopic('');
    setResultNotes('');
    setFollowUpAction('');
    setRevisionNotes('');
    setNextScheduleAt('');
    setStatus('terjadwal');
    setQuestionsChecklist([]);
    setAttachments([]);
    setModalOpen(true);
  };

  const openEdit = (adv: AcademicAdvisingEntity) => {
    setEditing(adv);
    setAdvisorName(adv.advisorName);
    setAdvisingType(adv.advisingType);
    setConsultDate(toLocalDateInput(adv.consultDate));
    setConsultTime(adv.consultTime);
    setLocation(adv.location);
    setTopic(adv.topic);
    setResultNotes(adv.resultNotes);
    setFollowUpAction(adv.followUpAction);
    setRevisionNotes(adv.revisionNotes);
    setNextScheduleAt(toLocalDateTimeInput(adv.nextScheduleAt));
    setStatus(adv.status);
    setQuestionsChecklist(adv.questionsChecklist || []);
    setAttachments(adv.attachments || []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!advisorName.trim() || !topic.trim()) return;
    await save('academicAdvisings', {
      ...(editing ?? {}),
      advisorName: advisorName.trim(),
      advisingType,
      consultDate: new Date(`${consultDate}T${consultTime || '10:00'}:00`).toISOString(),
      consultTime,
      location: location.trim(),
      topic: topic.trim(),
      resultNotes: resultNotes.trim(),
      followUpAction: followUpAction.trim(),
      revisionNotes: revisionNotes.trim(),
      nextScheduleAt: nextScheduleAt ? new Date(nextScheduleAt).toISOString() : null,
      questionsChecklist,
      attachments,
      status,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const createReminder = async (adv: AcademicAdvisingEntity) => {
    await save('reminders', {
      entityType: 'academic',
      entityId: adv.id,
      title: `Bimbingan ${adv.advisingType.toUpperCase()}: ${adv.topic}`,
      message: `Dengan ${adv.advisorName} jam ${adv.consultTime} di ${adv.location || 'Kampus'}`,
      remindAt: new Date(new Date(adv.consultDate).getTime() - 3600000).toISOString(),
      repeat: 'none',
      status: 'pending',
      isArchived: false,
    });
    setFeedback(`Pengingat bimbingan dengan ${adv.advisorName} dijadwalkan 1 jam sebelumnya.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Bimbingan Akademik
          </h1>
          <p className="text-sm text-muted-foreground">Konsultasi Dosen Pembimbing Akademik (PA) maupun Skripsi, daftar pertanyaan, revisi, dan tindak lanjut.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Jadwal Konsultasi Baru</Button>
      </div>

      {feedback && <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>}

      {advisings.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada catatan atau jadwal bimbingan akademik.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {[...advisings]
            .sort((a, b) => b.consultDate.localeCompare(a.consultDate))
            .map((adv) => (
              <Card key={adv.id}>
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1 cursor-pointer" onClick={() => openEdit(adv)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm swipe-x min-w-0">{adv.topic}</span>
                      <Badge variant="outline">{adv.advisingType === 'pa' ? 'Bimbingan PA' : adv.advisingType === 'skripsi' ? 'Bimbingan Skripsi' : 'Lainnya'}</Badge>
                      <Badge variant={adv.status === 'selesai' ? 'success' : adv.status === 'dibatalkan' ? 'destructive' : 'warning'}>
                        {adv.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Dosen: <strong>{adv.advisorName}</strong> • {formatDate(adv.consultDate)} ({adv.consultTime}) • Lokasi: {adv.location || '-'}
                    </p>
                    {adv.resultNotes && <p className="text-xs text-muted-foreground line-clamp-2">Hasil: {adv.resultNotes}</p>}
                    {adv.revisionNotes && <p className="text-xs text-amber-500">Revisi: {adv.revisionNotes}</p>}
                    {(adv.attachments || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {adv.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={(e) => { e.stopPropagation(); downloadAttachment(att); }}
                            className="inline-flex items-center gap-1 text-[11px] text-primary border rounded px-2 py-0.5 hover:underline"
                          >
                            <Download className="h-3 w-3" /> {att.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => void createReminder(adv)}>
                      <BellRing className="h-3.5 w-3.5" /> Pengingat
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => void remove('academicAdvisings', adv.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Bimbingan' : 'Jadwal Bimbingan Baru'} maxWidthClass="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Nama Dosen</Label><Input required value={advisorName} onChange={(e) => setAdvisorName(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Jenis Bimbingan</Label>
              <Select value={advisingType} onChange={(e) => setAdvisingType(e.target.value as 'pa' | 'skripsi' | 'lainnya')}>
                <option value="pa">Pembimbing Akademik (PA)</option>
                <option value="skripsi">Pembimbing Skripsi</option>
                <option value="lainnya">Lainnya</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5"><Label>Tanggal</Label><Input type="date" required value={consultDate} onChange={(e) => setConsultDate(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Jam</Label><Input type="time" value={consultTime} onChange={(e) => setConsultTime(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Lokasi / Ruang</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as 'terjadwal' | 'selesai' | 'dibatalkan')}>
                <option value="terjadwal">Terjadwal</option>
                <option value="selesai">Selesai</option>
                <option value="dibatalkan">Dibatalkan</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Topik Pembahasan</Label><Input required value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Daftar Hal yang Perlu Ditanyakan</Label>
            <div className="flex gap-2">
              <Input placeholder="Tambah pertanyaan..." value={newQ} onChange={(e) => setNewQ(e.target.value)} />
              <Button type="button" size="sm" variant="outline" onClick={() => { if (newQ.trim()) { setQuestionsChecklist((p) => [...p, { id: newId(), text: newQ.trim(), done: false }]); setNewQ(''); } }}>Tambah</Button>
            </div>
            {questionsChecklist.map((q) => (
              <label key={q.id} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2 min-w-0 flex-1">
                  <input type="checkbox" checked={q.done} onChange={(e) => setQuestionsChecklist((p) => p.map((x) => (x.id === q.id ? { ...x, done: e.target.checked } : x)))} />
                  <span className={`break-words ${q.done ? 'line-through text-muted-foreground' : ''}`}>{q.text}</span>
                </span>
                <button type="button" className="text-destructive" onClick={() => setQuestionsChecklist((p) => p.filter((x) => x.id !== q.id))}>Hapus</button>
              </label>
            ))}
          </div>
          <div className="space-y-1.5"><Label>Catatan Hasil Konsultasi</Label><Textarea value={resultNotes} onChange={(e) => setResultNotes(e.target.value)} /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Catatan Revisi</Label><Textarea value={revisionNotes} onChange={(e) => setRevisionNotes(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Tindak Lanjut & Jadwal Berikutnya</Label><Textarea value={followUpAction} onChange={(e) => setFollowUpAction(e.target.value)} /><Input type="datetime-local" value={nextScheduleAt} onChange={(e) => setNextScheduleAt(e.target.value)} /></div>
          </div>
          <div className="rounded-xl border p-3 space-y-2">
            <Label className="text-xs">Upload Dokumen Konsultasi</Label>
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
            <Button type="submit">Simpan Bimbingan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

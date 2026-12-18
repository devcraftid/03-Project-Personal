import type { ThesisChapterItem, ThesisRecordEntity, ThesisSessionInfo } from '@mylife/shared';
import { BookMarked, CheckSquare, Download, Plus, Save, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { createDefaultThesisChapters, downloadAttachment, readAttachmentFromFile } from '@/lib/academic';
import { formatDate, newId, toLocalDateInput, toLocalDateTimeInput } from '@/lib/utils';

const EMPTY_SESSION: ThesisSessionInfo = {
  scheduledAt: null,
  room: '',
  examiners: '',
  requirements: '',
  checklist: [],
  status: 'belum',
  resultNotes: '',
  revisions: '',
};

export function ThesisPage() {
  const records = useEntityList('thesisRecords');
  const { save } = useEntityActions();
  const current = records[0] ?? null;

  const [tab, setTab] = useState<'info' | 'bab' | 'referensi' | 'sidang'>('info');
  const [msg, setMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [background, setBackground] = useState('');
  const [problemIdentification, setProblemIdentification] = useState('');
  const [problemFormulation, setProblemFormulation] = useState('');
  const [scopeLimitation, setScopeLimitation] = useState('');
  const [researchObjective, setResearchObjective] = useState('');
  const [researchBenefit, setResearchBenefit] = useState('');
  const [researchMethod, setResearchMethod] = useState('');
  const [researchObject, setResearchObject] = useState('');
  const [researchLocation, setResearchLocation] = useState('');
  const [advisor1, setAdvisor1] = useState('');
  const [advisor2, setAdvisor2] = useState('');
  const [overallStatus, setOverallStatus] = useState<ThesisRecordEntity['overallStatus']>('persiapan');
  const [targetDeadline, setTargetDeadline] = useState('');
  const [chapters, setChapters] = useState<ThesisChapterItem[]>(createDefaultThesisChapters);
  const [references, setReferences] = useState<ThesisRecordEntity['references']>([]);
  const [seminarProposal, setSeminarProposal] = useState<ThesisSessionInfo>(EMPTY_SESSION);
  const [defense, setDefense] = useState<ThesisSessionInfo>(EMPTY_SESSION);

  // Reference draft
  const [refTitle, setRefTitle] = useState('');
  const [refAuthor, setRefAuthor] = useState('');
  const [refYear, setRefYear] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [newRevisionItem, setNewRevisionItem] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!current) return;
    setTitle(current.title);
    setBackground(current.background);
    setProblemIdentification(current.problemIdentification);
    setProblemFormulation(current.problemFormulation);
    setScopeLimitation(current.scopeLimitation);
    setResearchObjective(current.researchObjective);
    setResearchBenefit(current.researchBenefit);
    setResearchMethod(current.researchMethod);
    setResearchObject(current.researchObject);
    setResearchLocation(current.researchLocation);
    setAdvisor1(current.advisor1);
    setAdvisor2(current.advisor2);
    setOverallStatus(current.overallStatus);
    setTargetDeadline(toLocalDateInput(current.targetDeadline));
    setChapters(current.chapters?.length ? current.chapters : createDefaultThesisChapters());
    setReferences(current.references || []);
    setSeminarProposal(current.seminarProposal || EMPTY_SESSION);
    setDefense(current.defense || EMPTY_SESSION);
  }, [current?.id, current?.updatedAt]);

  const totalProgress = useMemo(() => {
    if (chapters.length === 0) return 0;
    return Math.round(chapters.reduce((s, c) => s + (c.progress || 0), 0) / chapters.length);
  }, [chapters]);

  const saveAll = async (customMsg?: string) => {
    if (!title.trim()) {
      setMsg('Judul penelitian wajib diisi terlebih dahulu.');
      return;
    }
    await save('thesisRecords', {
      ...(current ?? {}),
      title: title.trim(),
      background,
      problemIdentification,
      problemFormulation,
      scopeLimitation,
      researchObjective,
      researchBenefit,
      researchMethod,
      researchObject,
      researchLocation,
      advisor1,
      advisor2,
      overallStatus,
      targetDeadline: targetDeadline ? new Date(`${targetDeadline}T23:59:00`).toISOString() : null,
      chapters,
      references,
      seminarProposal,
      defense,
      isArchived: false,
    });
    setMsg(customMsg || 'Data Skripsi / Tugas Akhir berhasil disimpan.');
  };

  const updateChapter = (no: number, patch: Partial<ThesisChapterItem>) => {
    setChapters((prev) => prev.map((c) => (c.chapterNo === no ? { ...c, ...patch } : c)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookMarked className="h-6 w-6 text-primary" /> Skripsi / Tugas Akhir
          </h1>
          <p className="text-sm text-muted-foreground">Pengelolaan proposal penelitian, progres Bab 1–5, revisi pembimbing, sempro, dan sidang skripsi.</p>
        </div>
        <Button onClick={() => void saveAll()}><Save className="h-4 w-4" /> Simpan Perubahan</Button>
      </div>

      {msg && <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{msg}</div>}

      {/* Progress Bar Total */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold">Progres Keseluruhan Skripsi ({overallStatus.replace(/_/g, ' ')})</span>
            <Badge variant="default">{totalProgress}%</Badge>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${totalProgress}%` }} />
          </div>
        </CardContent>
      </Card>

      <div className="inline-flex flex-wrap rounded-lg border p-0.5 bg-muted/40">
        {([
          ['info', 'Informasi Penelitian'],
          ['bab', 'Bab 1 – Bab 5 & Revisi'],
          ['referensi', 'Referensi Penelitian'],
          ['sidang', 'Sempro & Sidang Skripsi'],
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

      {tab === 'info' && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-1.5"><Label>Judul Penelitian</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul lengkap skripsi / tugas akhir..." /></div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5"><Label>Dosen Pembimbing 1</Label><Input value={advisor1} onChange={(e) => setAdvisor1(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Dosen Pembimbing 2</Label><Input value={advisor2} onChange={(e) => setAdvisor2(e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label>Status Penyelesaian</Label>
                <Select value={overallStatus} onChange={(e) => setOverallStatus(e.target.value as ThesisRecordEntity['overallStatus'])}>
                  <option value="persiapan">Persiapan</option>
                  <option value="proposal">Penyusunan Proposal</option>
                  <option value="penelitian">Penelitian / Bab 3-4</option>
                  <option value="pembahasan">Pembahasan</option>
                  <option value="sidang">Persiapan Sidang</option>
                  <option value="revisi_sidang">Revisi Pasca Sidang</option>
                  <option value="selesai">Selesai / Lulus</option>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Target Deadline</Label><Input type="date" value={targetDeadline} onChange={(e) => setTargetDeadline(e.target.value)} /></div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label>Metode Penelitian</Label><Input value={researchMethod} onChange={(e) => setResearchMethod(e.target.value)} placeholder="Kualitatif / Kuantitatif / R&D" /></div>
              <div className="space-y-1.5"><Label>Objek Penelitian</Label><Input value={researchObject} onChange={(e) => setResearchObject(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Lokasi Penelitian</Label><Input value={researchLocation} onChange={(e) => setResearchLocation(e.target.value)} /></div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Latar Belakang</Label><Textarea value={background} onChange={(e) => setBackground(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Identifikasi Masalah</Label><Textarea value={problemIdentification} onChange={(e) => setProblemIdentification(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Rumusan Masalah</Label><Textarea value={problemFormulation} onChange={(e) => setProblemFormulation(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Batasan Masalah</Label><Textarea value={scopeLimitation} onChange={(e) => setScopeLimitation(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Tujuan Penelitian</Label><Textarea value={researchObjective} onChange={(e) => setResearchObjective(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Manfaat Penelitian</Label><Textarea value={researchBenefit} onChange={(e) => setResearchBenefit(e.target.value)} /></div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'bab' && (
        <div className="space-y-4">
          {chapters.map((ch) => (
            <Card key={ch.chapterNo}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">{ch.title}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant={ch.status === 'disetujui' ? 'success' : ch.status === 'revisi' ? 'destructive' : 'secondary'}>
                    {ch.status} ({ch.progress}%)
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Status Bab</Label>
                    <Select
                      value={ch.status}
                      onChange={(e) => updateChapter(ch.chapterNo, { status: e.target.value as ThesisChapterItem['status'] })}
                    >
                      <option value="belum">Belum Mulai</option>
                      <option value="draf">Draf Pengerjaan</option>
                      <option value="revisi">Revisi Dosen</option>
                      <option value="disetujui">Disetujui / ACC</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Progres (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={ch.progress}
                      onChange={(e) => updateChapter(ch.chapterNo, { progress: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Deadline Pengerjaan</Label>
                    <Input
                      type="date"
                      value={toLocalDateInput(ch.deadline)}
                      onChange={(e) => updateChapter(ch.chapterNo, { deadline: e.target.value ? new Date(`${e.target.value}T23:59:00`).toISOString() : null })}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Catatan Dosen Pembimbing</Label>
                  <Textarea value={ch.advisorNotes} onChange={(e) => updateChapter(ch.chapterNo, { advisorNotes: e.target.value })} />
                </div>

                {/* Checklist Perbaikan */}
                <div className="rounded-lg border p-2.5 space-y-2">
                  <Label className="text-xs flex items-center gap-1"><CheckSquare className="h-3.5 w-3.5" /> Checklist Perbaikan & Revisi</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Tambah poin revisi..."
                      value={newRevisionItem[ch.chapterNo] || ''}
                      onChange={(e) => setNewRevisionItem((p) => ({ ...p, [ch.chapterNo]: e.target.value }))}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const txt = (newRevisionItem[ch.chapterNo] || '').trim();
                        if (!txt) return;
                        updateChapter(ch.chapterNo, {
                          revisionChecklist: [...(ch.revisionChecklist || []), { id: newId(), text: txt, done: false }],
                        });
                        setNewRevisionItem((p) => ({ ...p, [ch.chapterNo]: '' }));
                      }}
                    >
                      Tambah
                    </Button>
                  </div>
                  {(ch.revisionChecklist || []).map((rc) => (
                    <label key={rc.id} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={rc.done}
                          onChange={(e) =>
                            updateChapter(ch.chapterNo, {
                              revisionChecklist: ch.revisionChecklist.map((x) => (x.id === rc.id ? { ...x, done: e.target.checked } : x)),
                            })
                          }
                        />
                        <span className={rc.done ? 'line-through text-muted-foreground' : ''}>{rc.text}</span>
                      </span>
                      <button
                        type="button"
                        className="text-destructive"
                        onClick={() => updateChapter(ch.chapterNo, { revisionChecklist: ch.revisionChecklist.filter((x) => x.id !== rc.id) })}
                      >
                        Hapus
                      </button>
                    </label>
                  ))}
                </div>

                {/* Upload File Bab + Riwayat */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 cursor-pointer hover:bg-accent">
                    <Upload className="h-3.5 w-3.5" /> Upload File Bab
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        const att = await readAttachmentFromFile(f);
                        updateChapter(ch.chapterNo, {
                          files: [...(ch.files || []), att],
                          submissionHistory: [
                            { id: newId(), submittedAt: new Date().toISOString(), note: 'Unggah file revisi/bab', fileName: f.name },
                            ...(ch.submissionHistory || []),
                          ],
                        });
                      }}
                    />
                  </label>
                  {(ch.files || []).map((att) => (
                    <button key={att.id} type="button" onClick={() => downloadAttachment(att)} className="inline-flex items-center gap-1 text-primary border rounded px-2 py-1 hover:underline">
                      <Download className="h-3 w-3" /> {att.name}
                    </button>
                  ))}
                </div>
                {(ch.submissionHistory || []).length > 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Riwayat pengumpulan terakhir: {formatDate(ch.submissionHistory[0].submittedAt)} ({ch.submissionHistory[0].fileName})
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === 'referensi' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Penyimpanan Referensi Penelitian</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
              <Input className="lg:col-span-2" placeholder="Judul Jurnal / Buku" value={refTitle} onChange={(e) => setRefTitle(e.target.value)} />
              <Input placeholder="Penulis" value={refAuthor} onChange={(e) => setRefAuthor(e.target.value)} />
              <Input placeholder="Tahun" value={refYear} onChange={(e) => setRefYear(e.target.value)} />
              <div className="flex gap-2">
                <Input placeholder="URL / DOI" value={refUrl} onChange={(e) => setRefUrl(e.target.value)} />
                <Button
                  type="button"
                  onClick={() => {
                    if (!refTitle.trim()) return;
                    setReferences((p) => [...p, { id: newId(), title: refTitle.trim(), author: refAuthor.trim(), year: refYear.trim(), url: refUrl.trim(), notes: '' }]);
                    setRefTitle(''); setRefAuthor(''); setRefYear(''); setRefUrl('');
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {references.length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada referensi tersimpan.</p>
              ) : (
                references.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold">{r.title}</p>
                      <p className="text-muted-foreground">{r.author || '-'} ({r.year || '-'}) {r.url ? `• ${r.url}` : ''}</p>
                    </div>
                    <button type="button" className="text-destructive" onClick={() => setReferences((p) => p.filter((x) => x.id !== r.id))}>Hapus</button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'sidang' && (
        <div className="grid lg:grid-cols-2 gap-5">
          {([
            ['Seminar Proposal (Sempro)', seminarProposal, setSeminarProposal],
            ['Sidang Skripsi / Tugas Akhir', defense, setDefense],
          ] as const).map(([label, sess, setSess]) => (
            <Card key={label}>
              <CardHeader><CardTitle className="text-base">{label}</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Jadwal Pelaksanaan</Label>
                    <Input
                      type="datetime-local"
                      value={toLocalDateTimeInput(sess.scheduledAt)}
                      onChange={(e) => setSess({ ...sess, scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : null })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Status</Label>
                    <Select value={sess.status} onChange={(e) => setSess({ ...sess, status: e.target.value as ThesisSessionInfo['status'] })}>
                      <option value="belum">Belum Daftar</option>
                      <option value="terjadwal">Terjadwal</option>
                      <option value="revisi">Lulus dengan Revisi</option>
                      <option value="lulus">Lulus</option>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Ruangan</Label><Input value={sess.room} onChange={(e) => setSess({ ...sess, room: e.target.value })} /></div>
                  <div className="space-y-1"><Label className="text-xs">Data Dosen Penguji</Label><Input value={sess.examiners} onChange={(e) => setSess({ ...sess, examiners: e.target.value })} /></div>
                </div>
                <div className="space-y-1"><Label className="text-xs">Persyaratan & Berkas</Label><Textarea value={sess.requirements} onChange={(e) => setSess({ ...sess, requirements: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Catatan Hasil Sidang / Seminar</Label><Textarea value={sess.resultNotes} onChange={(e) => setSess({ ...sess, resultNotes: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Daftar Revisi Setelah Sidang</Label><Textarea value={sess.revisions} onChange={(e) => setSess({ ...sess, revisions: e.target.value })} /></div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

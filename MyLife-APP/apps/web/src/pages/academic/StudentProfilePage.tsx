import type { StudentProfileEntity, StudentStatusType } from '@mylife/shared';
import { CreditCard, History, Pencil, Save, Upload, UserCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { readAttachmentFromFile } from '@/lib/academic';
import { formatDateTime, newId } from '@/lib/utils';

export function StudentProfilePage() {
  const { user } = useAuth();
  const profiles = useEntityList('studentProfiles');
  const { save } = useEntityActions();
  const current = profiles[0] ?? null;

  const [isEditing, setIsEditing] = useState(false);
  const [ktmPreviewOpen, setKtmPreviewOpen] = useState(false);

  const [fullName, setFullName] = useState(user?.name || '');
  const [nim, setNim] = useState('');
  const [studentEmail, setStudentEmail] = useState(user?.email || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [university, setUniversity] = useState('');
  const [faculty, setFaculty] = useState('');
  const [studyProgram, setStudyProgram] = useState('');
  const [degreeLevel, setDegreeLevel] = useState('S1');
  const [entryYear, setEntryYear] = useState(2024);
  const [activeSemester, setActiveSemester] = useState(1);
  const [className, setClassName] = useState('');
  const [studentStatus, setStudentStatus] = useState<StudentStatusType>('aktif');
  const [academicAdvisor, setAcademicAdvisor] = useState('');
  const [thesisAdvisor, setThesisAdvisor] = useState('');
  const [targetGraduationYear, setTargetGraduationYear] = useState(2028);
  const [targetCredits, setTargetCredits] = useState(144);
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [studentCardData, setStudentCardData] = useState<string | null>(null);
  const [campusContact, setCampusContact] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!current) return;
    setFullName(current.fullName);
    setNim(current.nim);
    setStudentEmail(current.studentEmail);
    setWhatsapp(current.whatsapp);
    setUniversity(current.university);
    setFaculty(current.faculty);
    setStudyProgram(current.studyProgram);
    setDegreeLevel(current.degreeLevel);
    setEntryYear(current.entryYear);
    setActiveSemester(current.activeSemester);
    setClassName(current.className);
    setStudentStatus(current.studentStatus);
    setAcademicAdvisor(current.academicAdvisor);
    setThesisAdvisor(current.thesisAdvisor);
    setTargetGraduationYear(current.targetGraduationYear);
    setTargetCredits(current.targetCredits);
    setPhotoData(current.photoData);
    setStudentCardData(current.studentCardData);
    setCampusContact(current.campusContact);
  }, [current?.id, current?.updatedAt]);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'photo' | 'ktm',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const att = await readAttachmentFromFile(file, 2.5 * 1024 * 1024);
      if (target === 'photo') setPhotoData(att.dataUrl || null);
      else setStudentCardData(att.dataUrl || null);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Gagal membaca gambar');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const historyEntry = {
      id: newId(),
      changedAt: new Date().toISOString(),
      summary: `Profil diperbarui: Sem ${activeSemester} • ${studyProgram || university || fullName}`,
    };
    const nextHistory = [historyEntry, ...(current?.changeHistory ?? [])].slice(0, 30);

    await save('studentProfiles', {
      ...(current ?? ({} as Partial<StudentProfileEntity>)),
      fullName: fullName.trim(),
      nim: nim.trim(),
      studentEmail: studentEmail.trim(),
      whatsapp: whatsapp.trim(),
      university: university.trim(),
      faculty: faculty.trim(),
      studyProgram: studyProgram.trim(),
      degreeLevel: degreeLevel.trim() || 'S1',
      entryYear: Number(entryYear),
      activeSemester: Number(activeSemester),
      className: className.trim(),
      studentStatus,
      academicAdvisor: academicAdvisor.trim(),
      thesisAdvisor: thesisAdvisor.trim(),
      targetGraduationYear: Number(targetGraduationYear),
      targetCredits: Number(targetCredits),
      photoData,
      studentCardData,
      campusContact: campusContact.trim(),
      changeHistory: nextHistory,
      isArchived: false,
    });
    setIsEditing(false);
    setMsg('Profil mahasiswa berhasil disimpan dan siap disinkronkan.');
  };

  const showForm = !current || isEditing;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-primary" /> Profil Mahasiswa
          </h1>
          <p className="text-sm text-muted-foreground">Identitas mahasiswa, dosen pembimbing, kartu mahasiswa, dan riwayat perubahan.</p>
        </div>
        {current && (
          <Button
            type="button"
            variant={isEditing ? 'outline' : 'default'}
            onClick={() => setIsEditing((v) => !v)}
          >
            {isEditing ? (
              <>
                <X className="h-4 w-4" /> Batal Edit
              </>
            ) : (
              <>
                <Pencil className="h-4 w-4" /> Edit Profil
              </>
            )}
          </Button>
        )}
      </div>

      {msg && <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{msg}</div>}

      {!showForm && current ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-5">
            <Card>
              <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
                <div className="h-28 w-28 rounded-full overflow-hidden border-2 border-primary/30 bg-muted flex items-center justify-center">
                  {current.photoData ? (
                    <img src={current.photoData} alt={current.fullName} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold text-muted-foreground">
                      {(current.fullName || 'M')[0].toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 w-full">
                  <h2 className="text-lg font-bold swipe-x">{current.fullName}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{current.nim || 'NIM belum diisi'}</p>
                  <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                    <Badge variant="outline" className="capitalize">{current.studentStatus}</Badge>
                    <Badge variant="secondary">Semester {current.activeSemester}</Badge>
                    {current.className && <Badge variant="secondary">Kelas {current.className}</Badge>}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> Kartu Mahasiswa (KTM)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {current.studentCardData ? (
                  <button
                    type="button"
                    onClick={() => setKtmPreviewOpen(true)}
                    className="w-full rounded-xl overflow-hidden border hover:opacity-90 transition-opacity"
                  >
                    <img src={current.studentCardData} alt="KTM" className="w-full object-cover max-h-48" />
                  </button>
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">Belum ada Kartu Mahasiswa.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Informasi Identitas & Akademik</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Universitas</p><p className="font-semibold mt-0.5 swipe-x">{current.university || '—'}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Fakultas / Program Studi</p><p className="font-semibold mt-0.5 swipe-x">{[current.faculty, current.studyProgram].filter(Boolean).join(' • ') || '—'}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Jenjang & Tahun Masuk</p><p className="font-semibold mt-0.5">{current.degreeLevel} • Angkatan {current.entryYear}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Target Kelulusan</p><p className="font-semibold mt-0.5">Tahun {current.targetGraduationYear} ({current.targetCredits} SKS)</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Email Mahasiswa</p><p className="font-semibold mt-0.5 swipe-x">{current.studentEmail || '—'}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Nomor WhatsApp</p><p className="font-semibold mt-0.5 swipe-x">{current.whatsapp || '—'}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Dosen Pembimbing Akademik (PA)</p><p className="font-semibold mt-0.5 swipe-x">{current.academicAdvisor || '—'}</p></div>
                <div className="rounded-xl border p-3 min-w-0"><p className="text-muted-foreground">Dosen Pembimbing Skripsi</p><p className="font-semibold mt-0.5 swipe-x">{current.thesisAdvisor || '—'}</p></div>
              </div>
              {current.campusContact && (
                <div className="rounded-xl border p-3 text-xs min-w-0">
                  <p className="text-muted-foreground mb-1">Informasi Kontak Kampus / TU</p>
                  <p className="whitespace-pre-wrap break-words">{current.campusContact}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Foto Profil</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <div className="h-32 w-32 rounded-full overflow-hidden border-2 border-primary/30 bg-muted flex items-center justify-center">
                {photoData ? (
                  <img src={photoData} alt={fullName} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-muted-foreground">
                    {(fullName || 'M')[0].toUpperCase()}
                  </span>
                )}
              </div>
              <div className="text-center">
                <p className="font-semibold">{fullName || 'Nama Mahasiswa'}</p>
                <p className="text-xs text-muted-foreground">{nim || 'NIM belum diisi'}</p>
                <Badge variant="outline" className="mt-1.5 capitalize">{studentStatus}</Badge>
              </div>
              <label className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-accent">
                <Upload className="h-3.5 w-3.5" /> Upload Foto Profil
                <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleImageUpload(e, 'photo')} />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" /> Kartu Mahasiswa (KTM)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {studentCardData ? (
                <img src={studentCardData} alt="KTM" className="w-full rounded-xl border object-cover max-h-48" />
              ) : (
                <div className="rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground">
                  Belum ada foto/scan Kartu Mahasiswa.
                </div>
              )}
              <label className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-accent w-full justify-center">
                <Upload className="h-3.5 w-3.5" /> Upload Kartu Mahasiswa
                <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleImageUpload(e, 'ktm')} />
              </label>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Data Identitas & Akademik</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Nama Lengkap</Label>
                  <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>NIM</Label>
                  <Input value={nim} onChange={(e) => setNim(e.target.value)} placeholder="mis. 240101001" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Email Mahasiswa</Label>
                  <Input type="email" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Nomor WhatsApp</Label>
                  <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="08xxxxxxxxxx" />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Universitas</Label>
                  <Input value={university} onChange={(e) => setUniversity(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Fakultas</Label>
                  <Input value={faculty} onChange={(e) => setFaculty(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Program Studi</Label>
                  <Input value={studyProgram} onChange={(e) => setStudyProgram(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <Label>Jenjang</Label>
                  <Select value={degreeLevel} onChange={(e) => setDegreeLevel(e.target.value)}>
                    <option value="D3">D3</option>
                    <option value="D4">D4</option>
                    <option value="S1">S1</option>
                    <option value="S2">S2</option>
                    <option value="S3">S3</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Tahun Masuk</Label>
                  <Input type="number" value={entryYear} onChange={(e) => setEntryYear(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Semester Aktif</Label>
                  <Input type="number" min={1} max={16} value={activeSemester} onChange={(e) => setActiveSemester(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Kelas</Label>
                  <Input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="A / Reguler" />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Status Mahasiswa</Label>
                  <Select value={studentStatus} onChange={(e) => setStudentStatus(e.target.value as StudentStatusType)}>
                    <option value="aktif">Aktif</option>
                    <option value="cuti">Cuti</option>
                    <option value="lulus">Lulus</option>
                    <option value="nonaktif">Nonaktif</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Target Tahun Lulus</Label>
                  <Input type="number" value={targetGraduationYear} onChange={(e) => setTargetGraduationYear(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Target Total SKS</Label>
                  <Input type="number" min={20} max={250} value={targetCredits} onChange={(e) => setTargetCredits(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Dosen Pembimbing Akademik (PA)</Label>
                  <Input value={academicAdvisor} onChange={(e) => setAcademicAdvisor(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Dosen Pembimbing Skripsi</Label>
                  <Input value={thesisAdvisor} onChange={(e) => setThesisAdvisor(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Informasi Kontak Kampus / Akademik / TU</Label>
                <Textarea
                  value={campusContact}
                  onChange={(e) => setCampusContact(e.target.value)}
                  placeholder="Nomor TU Fakultas, email akademik, alamat portal SIAKAD, dll."
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {current && (
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                    Batal
                  </Button>
                )}
                <Button type="submit">
                  <Save className="h-4 w-4" /> Simpan Profil Mahasiswa
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      )}

      <Modal open={ktmPreviewOpen} onClose={() => setKtmPreviewOpen(false)} title="Kartu Mahasiswa (KTM)">
        {current?.studentCardData && (
          <img src={current.studentCardData} alt="KTM" className="w-full rounded-xl object-contain max-h-[70vh]" />
        )}
      </Modal>

      {/* Riwayat Perubahan Profil */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4 text-primary" /> Riwayat Perubahan Profil
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(current?.changeHistory ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">Belum ada riwayat perubahan.</p>
          ) : (
            current!.changeHistory.map((h) => (
              <div key={h.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                <span>{h.summary}</span>
                <span className="text-muted-foreground">{formatDateTime(h.changedAt)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

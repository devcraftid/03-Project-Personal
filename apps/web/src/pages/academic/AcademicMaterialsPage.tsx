import type { AcademicMaterialEntity } from '@mylife/shared';
import { Bookmark, Download, ExternalLink, FolderOpen, Library, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { readAttachmentFromFile } from '@/lib/academic';
import { formatDate, formatFileSize, newId } from '@/lib/utils';

export function AcademicMaterialsPage() {
  const materials = useEntityList('academicMaterials');
  const courses = useEntityList('courses');
  const { save, remove } = useEntityActions();

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [bookmarkOnly, setBookmarkOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicMaterialEntity | null>(null);

  const [courseId, setCourseId] = useState('');
  const [courseName, setCourseName] = useState('Umum');
  const [semester, setSemester] = useState(1);
  const [title, setTitle] = useState('');
  const [materialType, setMaterialType] = useState<AcademicMaterialEntity['materialType']>('pdf');
  const [externalUrl, setExternalUrl] = useState('');
  const [fileData, setFileData] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [studyNotes, setStudyNotes] = useState('');
  const [referencesText, setReferencesText] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (courseFilter !== 'all' && m.courseName !== courseFilter) return false;
      if (semesterFilter !== 'all' && String(m.semester) !== semesterFilter) return false;
      if (bookmarkOnly && !m.isBookmarked) return false;
      if (!q) return true;
      return `${m.title} ${m.courseName} ${m.studyNotes} ${m.referencesText}`.toLowerCase().includes(q);
    });
  }, [materials, search, courseFilter, semesterFilter, bookmarkOnly]);

  const folderNames = useMemo(
    () => [...new Set(materials.map((m) => m.courseName || 'Umum'))].sort(),
    [materials],
  );

  const openNew = () => {
    setEditing(null);
    setCourseId('');
    setCourseName('Umum');
    setSemester(1);
    setTitle('');
    setMaterialType('pdf');
    setExternalUrl('');
    setFileData(null);
    setFileName('');
    setMimeType('');
    setFileSize(0);
    setStudyNotes('');
    setReferencesText('');
    setIsBookmarked(false);
    setModalOpen(true);
  };

  const openEdit = (m: AcademicMaterialEntity) => {
    setEditing(m);
    setCourseId(m.courseId || '');
    setCourseName(m.courseName);
    setSemester(m.semester);
    setTitle(m.title);
    setMaterialType(m.materialType);
    setExternalUrl(m.externalUrl);
    setFileData(m.fileData);
    setFileName(m.fileName);
    setMimeType(m.mimeType);
    setFileSize(m.fileSize);
    setStudyNotes(m.studyNotes);
    setReferencesText(m.referencesText);
    setIsBookmarked(m.isBookmarked);
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const att = await readAttachmentFromFile(f, 3 * 1024 * 1024);
    setFileData(att.dataUrl || null);
    setFileName(att.name);
    setMimeType(att.mimeType || '');
    setFileSize(att.fileSize || 0);
    if (!title.trim()) setTitle(att.name);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const historyEntry = {
      id: newId(),
      date: new Date().toISOString(),
      note: editing ? 'Materi diperbarui' : 'Materi ditambahkan',
    };
    await save('academicMaterials', {
      ...(editing ?? {}),
      courseId: courseId || null,
      courseName: courseName.trim() || 'Umum',
      semester: Number(semester),
      title: title.trim(),
      materialType,
      externalUrl: externalUrl.trim(),
      fileData,
      fileName,
      mimeType,
      fileSize,
      studyNotes: studyNotes.trim(),
      referencesText: referencesText.trim(),
      isBookmarked,
      history: [historyEntry, ...(editing?.history || [])].slice(0, 20),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const downloadMat = (m: AcademicMaterialEntity) => {
    if (m.externalUrl) {
      window.open(m.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!m.fileData) return;
    const a = document.createElement('a');
    a.href = m.fileData;
    a.download = m.fileName || `${m.title}`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Library className="h-6 w-6 text-primary" /> Materi & Referensi
          </h1>
          <p className="text-sm text-muted-foreground">Bahan belajar PDF/Word/PPT/Excel/Gambar/Link Jurnal/E-book dikelompokkan per mata kuliah.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4" /> Tambah Materi / Referensi</Button>
      </div>

      {/* Filter & Pencarian */}
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari judul, catatan belajar, atau referensi..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
          <option value="all">Semua Folder Mata Kuliah</option>
          {folderNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
        <div className="flex gap-2">
          <Select className="flex-1" value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
            <option value="all">Semua Sem</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={String(s)}>Sem {s}</option>)}
          </Select>
          <Button variant={bookmarkOnly ? 'default' : 'outline'} size="icon" title="Bookmark" onClick={() => setBookmarkOnly((b) => !b)}>
            <Bookmark className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada materi atau referensi kuliah.</CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 cursor-pointer" onClick={() => openEdit(m)}>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <FolderOpen className="h-3.5 w-3.5 text-primary" />
                      <span className="truncate">{m.courseName} • Sem {m.semester}</span>
                    </div>
                    <p className="font-semibold text-sm truncate mt-1">{m.title}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void save('academicMaterials', { ...m, isBookmarked: !m.isBookmarked })}
                      className={`p-1 rounded ${m.isBookmarked ? 'text-amber-500' : 'text-muted-foreground'}`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => void remove('academicMaterials', m.id)} className="p-1 text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="uppercase">{m.materialType}</Badge>
                  {m.fileSize > 0 && <Badge variant="secondary">{formatFileSize(m.fileSize)}</Badge>}
                </div>

                {m.studyNotes && <p className="text-xs text-muted-foreground line-clamp-2">{m.studyNotes}</p>}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground">{formatDate(m.updatedAt)}</span>
                  {(m.externalUrl || m.fileData) && (
                    <Button size="sm" variant="outline" onClick={() => downloadMat(m)}>
                      {m.externalUrl ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                      {m.externalUrl ? 'Buka Link' : 'Unduh'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Materi / Referensi' : 'Materi / Referensi Baru'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Mata Kuliah</Label>
              <Select
                value={courseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setCourseId(id);
                  const c = courses.find((x) => x.id === id);
                  if (c) { setCourseName(c.name); setSemester(c.semester); }
                }}
              >
                <option value="">Umum / Manual</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Folder MK</Label><Input value={courseName} onChange={(e) => setCourseName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Semester</Label><Input type="number" min={1} max={16} value={semester} onChange={(e) => setSemester(Number(e.target.value))} /></div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-2"><Label>Judul Materi</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Jenis Dokumen</Label>
              <Select value={materialType} onChange={(e) => setMaterialType(e.target.value as AcademicMaterialEntity['materialType'])}>
                <option value="pdf">PDF</option>
                <option value="word">Word</option>
                <option value="ppt">PowerPoint</option>
                <option value="excel">Excel</option>
                <option value="image">Gambar</option>
                <option value="journal">Link Jurnal</option>
                <option value="website">Link Website</option>
                <option value="ebook">E-book</option>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Link Jurnal / Website / Drive</Label><Input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://..." /></div>
            <div className="space-y-1.5">
              <Label>Upload File Materi (Maks 3 MB)</Label>
              <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer hover:bg-accent h-9">
                <span className="truncate flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> {fileName || 'Pilih File...'}</span>
                <input type="file" className="hidden" onChange={(e) => void handleFileChange(e)} />
              </label>
            </div>
          </div>

          <div className="space-y-1.5"><Label>Catatan Pembelajaran</Label><Textarea value={studyNotes} onChange={(e) => setStudyNotes(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Daftar Referensi</Label><Textarea value={referencesText} onChange={(e) => setReferencesText(e.target.value)} /></div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={isBookmarked} onChange={(e) => setIsBookmarked(e.target.checked)} /> Bookmark sumber belajar ini</label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Materi</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

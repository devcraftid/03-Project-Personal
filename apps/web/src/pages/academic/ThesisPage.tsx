import type { AcademicAttachment, ThesisRecordEntity } from '@mylife/shared';
import {
  ArrowLeft,
  Cloud,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Link2,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { readAttachmentFromFile } from '@/lib/academic';
import { formatDate, formatFileSize, newId } from '@/lib/utils';

const FOLDER_COLORS = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#ef4444',
];

function getFolderFiles(folder: ThesisRecordEntity): AcademicAttachment[] {
  const list: AcademicAttachment[] = [];
  for (const ch of folder.chapters || []) {
    if (Array.isArray(ch.files)) {
      list.push(...ch.files);
    }
  }
  return list;
}

function buildUpdatedChapters(folder: ThesisRecordEntity | null, nextFiles: AcademicAttachment[]) {
  const baseChapter = folder?.chapters?.[0] ?? {
    chapterNo: 1,
    title: 'Dokumen Folder',
    status: 'belum' as const,
    progress: 0,
    deadline: null,
    advisorNotes: '',
    revisionChecklist: [],
    files: [],
    submissionHistory: [],
  };
  return [{ ...baseChapter, files: nextFiles }];
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function ThesisPage() {
  const folders = useEntityList('thesisRecords');
  const { save, remove } = useEntityActions();

  const [search, setSearch] = useState('');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal Tambah/Edit Folder
  const [folderModal, setFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ThesisRecordEntity | null>(null);
  const [folderName, setFolderName] = useState('');
  const [folderDesc, setFolderDesc] = useState('');
  const [folderColor, setFolderColor] = useState('#6366f1');

  // Modal Tambah Link Drive / URL
  const [linkModal, setLinkModal] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  // Modal Pratinjau File Upload
  const [previewFile, setPreviewFile] = useState<AcademicAttachment | null>(null);

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) ?? null,
    [folders, activeFolderId],
  );

  const filteredFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => {
      const files = getFolderFiles(f);
      return (
        f.title.toLowerCase().includes(q) ||
        f.background.toLowerCase().includes(q) ||
        files.some((att) => att.name.toLowerCase().includes(q))
      );
    });
  }, [folders, search]);

  const activeFiles = useMemo(() => {
    if (!activeFolder) return [];
    const files = getFolderFiles(activeFolder);
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.name.toLowerCase().includes(q));
  }, [activeFolder, search]);

  const openNewFolder = () => {
    setEditingFolder(null);
    setFolderName('');
    setFolderDesc('');
    setFolderColor('#6366f1');
    setFolderModal(true);
  };

  const openEditFolder = (f: ThesisRecordEntity) => {
    setEditingFolder(f);
    setFolderName(f.title);
    setFolderDesc(f.background);
    setFolderColor(f.researchLocation || '#6366f1');
    setFolderModal(true);
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    await save('thesisRecords', {
      ...(editingFolder ?? {}),
      title: folderName.trim(),
      background: folderDesc.trim(),
      researchLocation: folderColor,
      chapters: editingFolder?.chapters?.length
        ? editingFolder.chapters
        : buildUpdatedChapters(null, []),
      isArchived: editingFolder?.isArchived ?? false,
    });
    setFolderModal(false);
    setFeedback(editingFolder ? `Folder "${folderName.trim()}" diperbarui.` : `Folder "${folderName.trim()}" dibuat.`);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (!activeFolder || selectedFiles.length === 0) return;

    try {
      const uploaded: AcademicAttachment[] = [];
      for (const file of selectedFiles) {
        const att = await readAttachmentFromFile(file, 2.5 * 1024 * 1024);
        uploaded.push(att);
      }
      const nextFiles = [...uploaded, ...getFolderFiles(activeFolder)];
      await save('thesisRecords', {
        ...activeFolder,
        chapters: buildUpdatedChapters(activeFolder, nextFiles),
      });
      setFeedback(`${uploaded.length} file berhasil diunggah ke folder "${activeFolder.title}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengunggah file (maks 2.5 MB per file).');
    }
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFolder || !linkUrl.trim()) return;
    const url = normalizeUrl(linkUrl);
    const newAtt: AcademicAttachment = {
      id: newId(),
      name: linkTitle.trim() || url,
      url,
      mimeType: 'text/uri-list',
      fileSize: 0,
      dataUrl: null,
      uploadedAt: new Date().toISOString(),
    };
    const nextFiles = [newAtt, ...getFolderFiles(activeFolder)];
    await save('thesisRecords', {
      ...activeFolder,
      chapters: buildUpdatedChapters(activeFolder, nextFiles),
    });
    setLinkModal(false);
    setLinkTitle('');
    setLinkUrl('');
    setFeedback(`Link "${newAtt.name}" ditambahkan ke folder "${activeFolder.title}".`);
  };

  const removeFileFromFolder = async (fileId: string) => {
    if (!activeFolder) return;
    const nextFiles = getFolderFiles(activeFolder).filter((f) => f.id !== fileId);
    await save('thesisRecords', {
      ...activeFolder,
      chapters: buildUpdatedChapters(activeFolder, nextFiles),
    });
  };

  const openFileItem = (att: AcademicAttachment) => {
    if (att.url) {
      window.open(normalizeUrl(att.url), '_blank', 'noopener,noreferrer');
      return;
    }
    if (att.dataUrl) {
      if ((att.mimeType || '').includes('pdf') || (att.mimeType || '').startsWith('image/')) {
        setPreviewFile(att);
      } else {
        downloadFileItem(att);
      }
    }
  };

  const downloadFileItem = (att: AcademicAttachment) => {
    if (att.url) {
      window.open(normalizeUrl(att.url), '_blank', 'noopener,noreferrer');
      return;
    }
    if (!att.dataUrl) return;
    const a = document.createElement('a');
    a.href = att.dataUrl;
    a.download = att.name || 'dokumen';
    a.click();
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {activeFolder ? (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveFolderId(null);
                  setSearch('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Semua Folder
              </button>
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 min-w-0">
                <FolderOpen
                  className="h-6 w-6 shrink-0"
                  style={{ color: activeFolder.researchLocation || '#6366f1' }}
                />
                <span className="swipe-x">{activeFolder.title}</span>
              </h1>
              {activeFolder.background && (
                <p className="text-sm text-muted-foreground break-words">{activeFolder.background}</p>
              )}
            </div>
          ) : (
            <div>
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Folder className="h-6 w-6 text-primary shrink-0" /> Folder / Dokumen
              </h1>
              <p className="text-sm text-muted-foreground">
                Buat folder dokumen kampus & skripsi, lalu tambahkan file melalui upload langsung atau link Google Drive.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {activeFolder ? (
            <>
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground cursor-pointer hover:bg-primary/90 transition-colors">
                <Upload className="h-3.5 w-3.5" /> Upload File
                <input type="file" multiple className="hidden" onChange={(e) => void handleUploadFiles(e)} />
              </label>
              <Button variant="outline" size="sm" onClick={() => setLinkModal(true)}>
                <Link2 className="h-3.5 w-3.5" /> Link Drive / URL
              </Button>
            </>
          ) : (
            <Button onClick={openNewFolder}>
              <FolderPlus className="h-4 w-4" /> Tambah Folder
            </Button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder={activeFolder ? 'Cari file di folder ini...' : 'Cari nama folder atau nama file...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {feedback && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>
      )}

      {/* TAMPILAN DAFTAR FOLDER vs ISI FOLDER */}
      {!activeFolder ? (
        filteredFolders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <Folder className="h-10 w-10 text-muted-foreground mx-auto opacity-60" />
              <p className="text-sm text-muted-foreground">
                Belum ada folder dokumen. Buat folder pertama Anda (mis. Skripsi, Proposal, Berkas Kampus).
              </p>
              <Button onClick={openNewFolder}>
                <FolderPlus className="h-4 w-4" /> Buat Folder Baru
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFolders.map((folder) => {
              const files = getFolderFiles(folder);
              const linkCount = files.filter((x) => Boolean(x.url)).length;
              const uploadCount = files.length - linkCount;
              const color = folder.researchLocation || '#6366f1';

              return (
                <Card key={folder.id} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4 space-y-3 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                        onClick={() => {
                          setActiveFolderId(folder.id);
                          setSearch('');
                        }}
                      >
                        <div
                          className="h-11 w-11 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                          style={{ backgroundColor: color }}
                        >
                          <Folder className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm swipe-x text-foreground">{folder.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {files.length} file {linkCount > 0 ? `(${linkCount} Drive)` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button size="icon" variant="ghost" title="Edit Folder" onClick={() => openEditFolder(folder)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Hapus Folder"
                          onClick={() => {
                            if (activeFolderId === folder.id) setActiveFolderId(null);
                            void remove('thesisRecords', folder.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    {folder.background && (
                      <p
                        className="text-xs text-muted-foreground swipe-x cursor-pointer"
                        onClick={() => {
                          setActiveFolderId(folder.id);
                          setSearch('');
                        }}
                      >
                        {folder.background}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t text-xs">
                      <div className="flex gap-1.5">
                        {uploadCount > 0 && <Badge variant="secondary">{uploadCount} Upload</Badge>}
                        {linkCount > 0 && <Badge variant="outline">{linkCount} Link Drive</Badge>}
                        {files.length === 0 && <span className="text-muted-foreground">Folder kosong</span>}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-primary"
                        onClick={() => {
                          setActiveFolderId(folder.id);
                          setSearch('');
                        }}
                      >
                        Buka Folder →
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : activeFiles.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <FileText className="h-10 w-10 text-muted-foreground mx-auto opacity-60" />
            <p className="text-sm text-muted-foreground">
              Folder ini masih kosong. Tambahkan file dengan mengunggah dokumen atau menempelkan link Google Drive.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground cursor-pointer hover:bg-primary/90">
                <Upload className="h-3.5 w-3.5" /> Upload File
                <input type="file" multiple className="hidden" onChange={(e) => void handleUploadFiles(e)} />
              </label>
              <Button variant="outline" size="sm" onClick={() => setLinkModal(true)}>
                <Link2 className="h-3.5 w-3.5" /> Tambah Link Drive
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {activeFiles.map((att) => {
            const isLink = Boolean(att.url);
            const isImg = (att.mimeType || '').startsWith('image/');
            return (
              <Card key={att.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="p-3.5 flex items-center justify-between gap-3 min-w-0">
                  <div
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                    onClick={() => openFileItem(att)}
                  >
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isLink
                          ? 'bg-sky-500/15 text-sky-500'
                          : isImg
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-primary/15 text-primary'
                      }`}
                    >
                      {isLink ? (
                        <Cloud className="h-4 w-4" />
                      ) : isImg ? (
                        <ImageIcon className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm swipe-x text-primary hover:underline">{att.name}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                        <Badge variant="outline" className="text-[10px]">
                          {isLink ? 'Link Drive / URL' : 'File Upload'}
                        </Badge>
                        {att.fileSize ? <span>{formatFileSize(att.fileSize)}</span> : null}
                        <span>{formatDate(att.uploadedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => openFileItem(att)}>
                      {isLink ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                      <span className="hidden sm:inline">{isLink ? 'Buka' : 'Lihat'}</span>
                    </Button>
                    <Button size="icon" variant="ghost" title="Hapus file" onClick={() => void removeFileFromFolder(att.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Tambah/Edit Folder */}
      <Modal
        open={folderModal}
        onClose={() => setFolderModal(false)}
        title={editingFolder ? 'Edit Folder' : 'Buat Folder Baru'}
      >
        <form onSubmit={handleSaveFolder} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Folder</Label>
            <Input
              required
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="mis. Skripsi / Proposal / Tugas Akhir / Berkas Kampus"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Deskripsi (opsional)</Label>
            <Textarea
              value={folderDesc}
              onChange={(e) => setFolderDesc(e.target.value)}
              placeholder="Catatan isi folder..."
            />
          </div>
          <div className="space-y-1.5">
            <Label>Warna Folder</Label>
            <div className="flex flex-wrap gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFolderColor(c)}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${
                    folderColor === c ? 'border-foreground scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Warna ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFolderModal(false)}>
              Batal
            </Button>
            <Button type="submit">{editingFolder ? 'Simpan Folder' : 'Buat Folder'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tambah Link Drive */}
      <Modal open={linkModal} onClose={() => setLinkModal(false)} title="Tambah File via Link Drive / URL">
        <form onSubmit={handleSaveLink} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Dokumen / File</Label>
            <Input
              required
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="mis. Draft Skripsi Bab 1-3 (PDF)"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Link Google Drive / URL</Label>
            <Input
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setLinkModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Link</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Pratinjau File Upload (PDF / Gambar) */}
      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name || 'Pratinjau Dokumen'}
        maxWidthClass="max-w-3xl"
      >
        {previewFile?.dataUrl && (
          <div className="space-y-3">
            {(previewFile.mimeType || '').startsWith('image/') ? (
              <img
                src={previewFile.dataUrl}
                alt={previewFile.name}
                className="w-full rounded-xl object-contain max-h-[65vh]"
              />
            ) : (
              <iframe
                src={previewFile.dataUrl}
                title={previewFile.name}
                className="w-full h-[65vh] rounded-xl border bg-white"
              />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPreviewFile(null)}>
                Tutup
              </Button>
              <Button type="button" onClick={() => downloadFileItem(previewFile)}>
                <Download className="h-4 w-4" /> Unduh File
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

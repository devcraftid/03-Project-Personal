import type { DocumentEntity } from '@mylife/shared';
import {
  Archive,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  File,
  FileText,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDate } from '@/lib/utils';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractDriveInfo(url: string | null): {
  isDrive: boolean;
  providerLabel: string;
  previewUrl: string | null;
} {
  if (!url) return { isDrive: false, providerLabel: '', previewUrl: null };
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (host.includes('drive.google.com') || host.includes('docs.google.com')) {
      const fileMatch = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const docMatch = u.pathname.match(/\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = u.searchParams.get('id');
      const fileId = fileMatch?.[1] || idParam;

      let previewUrl: string | null = null;
      if (fileId) {
        previewUrl = `https://drive.google.com/file/d/${fileId}/preview`;
      } else if (docMatch) {
        previewUrl = `https://docs.google.com/${docMatch[1]}/d/${docMatch[2]}/preview`;
      }

      const providerLabel = host.includes('docs.google.com')
        ? u.pathname.includes('spreadsheets')
          ? 'Google Sheets'
          : u.pathname.includes('presentation')
            ? 'Google Slides'
            : 'Google Docs'
        : 'Google Drive';

      return { isDrive: true, providerLabel, previewUrl };
    }
    if (host.includes('onedrive.live.com') || host.includes('1drv.ms')) {
      return { isDrive: true, providerLabel: 'OneDrive', previewUrl: null };
    }
    if (host.includes('dropbox.com')) {
      return { isDrive: true, providerLabel: 'Dropbox', previewUrl: null };
    }
    return { isDrive: false, providerLabel: 'Link Eksternal', previewUrl: null };
  } catch {
    return { isDrive: false, providerLabel: '', previewUrl: null };
  }
}

function isImageMime(mimeType: string, fileName = ''): boolean {
  if (mimeType.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(fileName);
}

function isPdfMime(mimeType: string, fileName = ''): boolean {
  return mimeType === 'application/pdf' || /\.pdf$/i.test(fileName);
}

export function DocumentsPage() {
  const documents = useEntityList('documents');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'file' | 'drive'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentEntity | null>(null);
  const [sourceMode, setSourceMode] = useState<'upload' | 'drive'>('upload');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Umum');
  const [externalUrl, setExternalUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [projectId, setProjectId] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('text/plain');
  const [fileSize, setFileSize] = useState(0);
  const [contentData, setContentData] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<DocumentEntity | null>(null);

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setCategory('Umum');
    setExternalUrl('');
    setNotes('');
    setProjectId('');
    setTagsText('');
    setFileName('');
    setMimeType('text/plain');
    setFileSize(0);
    setContentData(null);
    setFileError(null);
    setSourceMode('upload');
  };

  const openNew = (mode: 'upload' | 'drive' = 'upload') => {
    resetForm();
    setSourceMode(mode);
    setModalOpen(true);
  };

  const openEdit = (doc: DocumentEntity) => {
    setEditing(doc);
    setTitle(doc.title);
    setCategory(doc.category);
    setExternalUrl(doc.externalUrl || '');
    setNotes(doc.notes);
    setProjectId(doc.projectId || '');
    setTagsText(doc.tags.join(', '));
    setFileName(doc.fileName);
    setMimeType(doc.mimeType);
    setFileSize(doc.fileSize);
    setContentData(doc.contentData);
    setFileError(null);
    setSourceMode(doc.externalUrl && !doc.contentData ? 'drive' : 'upload');
    setModalOpen(true);
  };

  const processFile = (file: File) => {
    setFileError(null);
    if (file.size > MAX_UPLOAD_BYTES) {
      setFileError('Ukuran file melebihi batas 5 MB untuk penyimpanan offline. Gunakan opsi Link Google Drive untuk file besar.');
      return;
    }
    setFileName(file.name);
    setMimeType(file.type || 'application/octet-stream');
    setFileSize(file.size);
    if (!title.trim()) {
      setTitle(file.name);
    }
    if (isImageMime(file.type, file.name) && (category === 'Umum' || category === 'General')) {
      setCategory('Gambar');
    } else if (isPdfMime(file.type, file.name) && (category === 'Umum' || category === 'General')) {
      setCategory('Dokumen');
    }

    const reader = new FileReader();
    reader.onload = () => {
      setContentData(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFileError(null);
    const cleanUrl = externalUrl.trim();

    if (cleanUrl) {
      try {
        new URL(cleanUrl);
      } catch {
        setFileError('Format URL link tidak valid. Pastikan diawali dengan https://');
        return;
      }
    }

    if (!contentData && !cleanUrl) {
      setFileError('Silakan upload file/gambar langsung atau masukkan Link Google Drive / URL.');
      return;
    }

    const fallbackTitle =
      title.trim() || fileName || (cleanUrl ? extractDriveInfo(cleanUrl).providerLabel || 'Dokumen Link' : '');
    if (!fallbackTitle) return;

    await save('documents', {
      ...(editing ?? {}),
      title: fallbackTitle,
      category: category.trim() || 'Umum',
      fileName,
      mimeType,
      fileSize,
      externalUrl: cleanUrl || null,
      contentData,
      notes: notes.trim(),
      projectId: projectId || null,
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
    resetForm();
  };

  const downloadDoc = (doc: DocumentEntity) => {
    if (!doc.contentData) return;
    const a = document.createElement('a');
    a.href = doc.contentData;
    a.download = doc.fileName || `${doc.title}.bin`;
    a.click();
  };

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (typeFilter === 'image' && !isImageMime(doc.mimeType, doc.fileName)) return false;
      if (typeFilter === 'file' && (!doc.contentData || isImageMime(doc.mimeType, doc.fileName))) return false;
      if (typeFilter === 'drive' && !doc.externalUrl) return false;
      if (!q) return true;
      return `${doc.title} ${doc.category} ${doc.fileName} ${doc.notes} ${doc.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [documents, search, typeFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dokumen & Media</h1>
          <p className="text-sm text-muted-foreground">
            Upload langsung file/gambar (hingga 5 MB offline) atau tautkan link Google Drive & cloud.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openNew('drive')}>
            <Link2 className="h-4 w-4" /> Link Drive
          </Button>
          <Button onClick={() => openNew('upload')}>
            <Plus className="h-4 w-4" /> Upload File / Gambar
          </Button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Cari judul, nama file, catatan, atau tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'Semua'],
              ['image', 'Gambar'],
              ['file', 'Dokumen Upload'],
              ['drive', 'Link Drive / URL'],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={typeFilter === key ? 'default' : 'outline'}
              onClick={() => setTypeFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada dokumen atau gambar yang cocok. Klik &ldquo;Upload File / Gambar&rdquo; atau &ldquo;Link Drive&rdquo; untuk menambahkan.
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const isImg = Boolean(doc.contentData && isImageMime(doc.mimeType, doc.fileName));
            const isPdf = Boolean(doc.contentData && isPdfMime(doc.mimeType, doc.fileName));
            const driveInfo = extractDriveInfo(doc.externalUrl);

            return (
              <Card key={doc.id} className="overflow-hidden flex flex-col">
                {isImg && doc.contentData && (
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="relative h-44 w-full bg-muted overflow-hidden group"
                    title="Klik untuk memperbesar gambar"
                  >
                    <img
                      src={doc.contentData}
                      alt={doc.title}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                )}

                <CardContent className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {isImg ? (
                          <ImageIcon className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
                        ) : driveInfo.isDrive ? (
                          <Cloud className="h-5 w-5 text-sky-500 mt-0.5 shrink-0" />
                        ) : (
                          <FileText className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm swipe-x">{doc.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.category} • {formatDate(doc.updatedAt)}
                            {doc.fileSize > 0 ? ` • ${formatBytes(doc.fileSize)}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button size="icon" variant="ghost" title="Edit" onClick={() => openEdit(doc)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Arsipkan"
                          onClick={() => void setArchived('documents', doc, true)}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Hapus"
                          onClick={() => void remove('documents', doc.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    {doc.notes && <p className="text-xs text-muted-foreground line-clamp-2">{doc.notes}</p>}

                    <div className="flex flex-wrap gap-1">
                      {doc.fileName && <Badge variant="secondary">{doc.fileName}</Badge>}
                      {doc.externalUrl && (
                        <Badge variant={driveInfo.isDrive ? 'default' : 'outline'}>
                          {driveInfo.providerLabel || 'Link'}
                        </Badge>
                      )}
                      {doc.tags.map((t) => (
                        <Badge key={t} variant="outline">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(isImg || isPdf || driveInfo.previewUrl) && (
                      <Button size="sm" variant="outline" onClick={() => setPreviewDoc(doc)}>
                        <Eye className="h-3.5 w-3.5" /> Pratinjau
                      </Button>
                    )}
                    {doc.contentData && (
                      <Button size="sm" variant="outline" onClick={() => downloadDoc(doc)}>
                        <Download className="h-3.5 w-3.5" /> Unduh
                      </Button>
                    )}
                    {doc.externalUrl && (
                      <a href={doc.externalUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">
                          <ExternalLink className="h-3.5 w-3.5" /> Buka Link
                        </Button>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Document Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Dokumen & Media' : 'Tambah Dokumen / Gambar'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border p-1 bg-muted/40">
            <Button
              type="button"
              size="sm"
              variant={sourceMode === 'upload' ? 'default' : 'ghost'}
              onClick={() => setSourceMode('upload')}
            >
              <UploadCloud className="h-4 w-4" /> Upload Langsung
            </Button>
            <Button
              type="button"
              size="sm"
              variant={sourceMode === 'drive' ? 'default' : 'ghost'}
              onClick={() => setSourceMode('drive')}
            >
              <Link2 className="h-4 w-4" /> Link Google Drive
            </Button>
          </div>

          {sourceMode === 'upload' ? (
            <div className="space-y-2">
              <Label>Pilih atau Tarik File / Gambar (Maks 5 MB offline)</Label>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
                  dragOver ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/60'
                }`}
              >
                <UploadCloud className="h-7 w-7 text-primary mb-2" />
                <span className="text-xs font-medium">
                  Ketuk untuk memilih gambar, PDF, dokumen, atau foto kamera
                </span>
                <span className="text-[11px] text-muted-foreground mt-0.5">
                  Mendukung JPG, PNG, WebP, PDF, DOCX, XLSX, TXT, ZIP (≤ 5 MB)
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>

              {contentData && (
                <div className="rounded-xl border p-2.5 flex items-center justify-between gap-3 bg-muted/30">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isImageMime(mimeType, fileName) ? (
                      <img src={contentData} alt={fileName} className="h-10 w-10 rounded-lg object-cover shrink-0" />
                    ) : (
                      <File className="h-6 w-6 text-primary shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{fileName || 'Lampiran tersimpan'}</p>
                      <p className="text-[11px] text-muted-foreground">{formatBytes(fileSize)}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setContentData(null);
                      setFileName('');
                      setFileSize(0);
                    }}
                    title="Hapus lampiran"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Link Google Drive / Docs / Sheets / Cloud</Label>
              <Input
                type="url"
                placeholder="https://drive.google.com/file/d/... atau link cloud lainnya"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Tips: Di Google Drive, pastikan akses link disetel sesuai kebutuhan agar dapat dipratinjau langsung.
              </p>
            </div>
          )}

          {sourceMode === 'upload' && (
            <div className="space-y-1.5">
              <Label>Link Google Drive / URL Tambahan (opsional)</Label>
              <Input
                type="url"
                placeholder="https://drive.google.com/..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Judul Dokumen / Gambar</Label>
            <Input
              required
              placeholder="Contoh: KTP, Bukti Transfer, Desain UI, Laporan Q4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Proyek Terkait</Label>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Tag (pisahkan dengan koma)</Label>
            <Input
              placeholder="penting, kerja, foto"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          {fileError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {fileError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Simpan Perubahan' : 'Simpan Dokumen'}</Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal (Images, PDFs, & Google Drive Embed) */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Pratinjau Dokumen'}
        maxWidthClass="max-w-3xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            {previewDoc.contentData && isImageMime(previewDoc.mimeType, previewDoc.fileName) && (
              <div className="rounded-xl border bg-muted/30 overflow-hidden flex items-center justify-center max-h-[65vh]">
                <img
                  src={previewDoc.contentData}
                  alt={previewDoc.title}
                  className="max-h-[65vh] w-auto object-contain"
                />
              </div>
            )}

            {previewDoc.contentData && isPdfMime(previewDoc.mimeType, previewDoc.fileName) && (
              <iframe
                title={previewDoc.title}
                src={previewDoc.contentData}
                className="w-full h-[65vh] rounded-xl border"
              />
            )}

            {!previewDoc.contentData && extractDriveInfo(previewDoc.externalUrl).previewUrl && (
              <iframe
                title={previewDoc.title}
                src={extractDriveInfo(previewDoc.externalUrl).previewUrl!}
                className="w-full h-[65vh] rounded-xl border"
                allow="autoplay"
              />
            )}

            <div className="flex flex-wrap justify-end gap-2">
              {previewDoc.contentData && (
                <Button variant="outline" onClick={() => downloadDoc(previewDoc)}>
                  <Download className="h-4 w-4" /> Unduh File
                </Button>
              )}
              {previewDoc.externalUrl && (
                <a href={previewDoc.externalUrl} target="_blank" rel="noreferrer">
                  <Button>
                    <ExternalLink className="h-4 w-4" /> Buka di Tab Baru
                  </Button>
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

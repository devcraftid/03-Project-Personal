import type { NoteEntity } from '@mylife/shared';
import { Archive, Pin, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDateTime } from '@/lib/utils';

const NOTE_COLORS: Record<string, string> = {
  default: '',
  sky: 'border-sky-500/40 bg-sky-500/5',
  amber: 'border-amber-500/40 bg-amber-500/5',
  emerald: 'border-emerald-500/40 bg-emerald-500/5',
  rose: 'border-rose-500/40 bg-rose-500/5',
};

export function NotesPage() {
  const notes = useEntityList('notes');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NoteEntity | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [color, setColor] = useState('default');
  const [projectId, setProjectId] = useState('');

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => !q || `${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, search]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setTagsText('');
    setIsPinned(false);
    setColor('default');
    setProjectId('');
    setModalOpen(true);
  };

  const openEdit = (n: NoteEntity) => {
    setEditing(n);
    setTitle(n.title);
    setContent(n.content);
    setTagsText(n.tags.join(', '));
    setIsPinned(n.isPinned);
    setColor(n.color);
    setProjectId(n.projectId || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await save('notes', {
      ...(editing ?? {}),
      title: title.trim(),
      content,
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isPinned,
      color,
      projectId: projectId || null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catatan &amp; Memo</h1>
          <p className="text-sm text-muted-foreground">Simpan ide, memo rapat, dan catatan pribadi secara offline.</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Catatan Baru
        </Button>
      </div>

      <Input
        placeholder="Cari catatan berdasarkan judul, isi, atau tag..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      {sorted.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada catatan. Buat memo pertama Anda!
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((note) => (
            <Card key={note.id} className={`flex flex-col ${NOTE_COLORS[note.color] || ''}`}>
              <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                <CardTitle
                  className="text-base cursor-pointer hover:text-primary transition-colors swipe-x min-w-0 flex-1"
                  onClick={() => openEdit(note)}
                >
                  {note.title}
                </CardTitle>
                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => void save('notes', { ...note, isPinned: !note.isPinned })}
                    title={note.isPinned ? 'Lepas sematan' : 'Sematkan'}
                  >
                    <Pin className={`h-3.5 w-3.5 ${note.isPinned ? 'text-primary fill-primary' : ''}`} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => void setArchived('notes', note, true)}
                    title="Arsipkan"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => void remove('notes', note.id)}
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between gap-3 cursor-pointer" onClick={() => openEdit(note)}>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words line-clamp-5">{note.content || 'Catatan kosong'}</p>
                <div className="space-y-2">
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {note.tags.map((t) => (
                        <Badge key={t} variant="secondary">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-muted-foreground">Diperbarui {formatDateTime(note.updatedAt)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Catatan' : 'Catatan Baru'} maxWidthClass="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Judul</Label>
            <Input id="note-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-content">Isi Catatan</Label>
            <Textarea
              id="note-content"
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tulis catatan atau memo Anda..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="note-color">Warna Kartu</Label>
              <Select id="note-color" value={color} onChange={(e) => setColor(e.target.value)}>
                <option value="default">Default</option>
                <option value="sky">Biru Langit</option>
                <option value="amber">Kuning Amber</option>
                <option value="emerald">Hijau Zamrud</option>
                <option value="rose">Merah Mawar</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-proj">Proyek</Label>
              <Select id="note-proj" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-tags">Tag</Label>
              <Input
                id="note-tags"
                placeholder="ide, jurnal"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
            Sematkan catatan ini ke atas
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Simpan Perubahan' : 'Simpan Catatan'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

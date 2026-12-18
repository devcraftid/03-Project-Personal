import type { PriorityLevel, TaskEntity, TaskStatus } from '@mylife/shared';
import { Archive, CheckCircle2, Circle, Columns3, List, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDate, toLocalDateTimeInput } from '@/lib/utils';

const STATUS_COLUMNS: { key: TaskStatus; label: string }[] = [
  { key: 'todo', label: 'Akan Dikerjakan' },
  { key: 'in_progress', label: 'Sedang Berjalan' },
  { key: 'done', label: 'Selesai' },
  { key: 'cancelled', label: 'Dibatalkan' },
];

const PRIORITY_LABEL: Record<PriorityLevel, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
  urgent: 'Mendesak',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Akan Dikerjakan',
  in_progress: 'Berjalan',
  done: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function TasksPage() {
  const tasks = useEntityList('tasks');
  const projects = useEntityList('projects');
  const goals = useEntityList('goals');
  const { save, remove, setArchived } = useEntityActions();

  const [view, setView] = useState<'list' | 'board'>('list');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskEntity | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [dueDate, setDueDate] = useState('');
  const [projectId, setProjectId] = useState('');
  const [goalId, setGoalId] = useState('');
  const [tagsText, setTagsText] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setStatus('todo');
    setPriority('medium');
    setDueDate('');
    setProjectId('');
    setGoalId('');
    setTagsText('');
    setModalOpen(true);
  };

  const openEdit = (t: TaskEntity) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description);
    setStatus(t.status);
    setPriority(t.priority);
    setDueDate(toLocalDateTimeInput(t.dueDate));
    setProjectId(t.projectId || '');
    setGoalId(t.goalId || '');
    setTagsText(t.tags.join(', '));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const dueIso = dueDate ? new Date(dueDate).toISOString() : null;
    await save('tasks', {
      ...(editing ?? {}),
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate: dueIso,
      completedAt: status === 'done' ? editing?.completedAt ?? new Date().toISOString() : null,
      projectId: projectId || null,
      goalId: goalId || null,
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false;
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!`${t.title} ${t.description} ${t.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, filterStatus, filterPriority, search]);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const toggleDone = async (t: TaskEntity) => {
    const nextStatus: TaskStatus = t.status === 'done' ? 'todo' : 'done';
    await save('tasks', {
      ...t,
      status: nextStatus,
      completedAt: nextStatus === 'done' ? new Date().toISOString() : null,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tugas</h1>
          <p className="text-sm text-muted-foreground">Kelola tugas lintas proyek dan target, baik online maupun offline.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-0.5 bg-card">
            <Button size="sm" variant={view === 'list' ? 'default' : 'ghost'} onClick={() => setView('list')}>
              <List className="h-4 w-4" /> Daftar
            </Button>
            <Button size="sm" variant={view === 'board' ? 'default' : 'ghost'} onClick={() => setView('board')}>
              <Columns3 className="h-4 w-4" /> Papan
            </Button>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Tugas Baru
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-3">
        <Input
          placeholder="Cari tugas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:col-span-2"
        />
        <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">Semua Status</option>
          <option value="todo">Akan Dikerjakan</option>
          <option value="in_progress">Sedang Berjalan</option>
          <option value="done">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </Select>
        <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
          <option value="all">Semua Prioritas</option>
          <option value="urgent">Mendesak</option>
          <option value="high">Tinggi</option>
          <option value="medium">Sedang</option>
          <option value="low">Rendah</option>
        </Select>
      </div>

      {view === 'list' ? (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Tidak ada tugas yang cocok dengan filter.
              </CardContent>
            </Card>
          ) : (
            filtered.map((t) => {
              const proj = t.projectId ? projectMap.get(t.projectId) : null;
              return (
                <Card key={t.id} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => void toggleDone(t)}
                        className="mt-0.5 text-primary shrink-0"
                        aria-label="Ubah status tugas"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEdit(t)}>
                        <p className={`text-sm font-semibold swipe-x ${t.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                          {t.title}
                        </p>
                        {t.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{t.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <Badge
                            variant={
                              t.priority === 'urgent'
                                ? 'destructive'
                                : t.priority === 'high'
                                  ? 'warning'
                                  : 'secondary'
                            }
                          >
                            {PRIORITY_LABEL[t.priority]}
                          </Badge>
                          <Badge variant="outline">{STATUS_LABEL[t.status]}</Badge>
                          {proj && (
                            <Badge variant="default" style={{ backgroundColor: `${proj.color}22`, color: proj.color }}>
                              {proj.name}
                            </Badge>
                          )}
                          {t.dueDate && <span className="text-xs text-muted-foreground">Tenggat {formatDate(t.dueDate)}</span>}
                          {t.tags.map((tag) => (
                            <Badge key={tag} variant="secondary">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 self-end sm:self-auto shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Arsipkan"
                        onClick={() => void setArchived('tasks', t, true)}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Hapus"
                        onClick={() => void remove('tasks', t.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUS_COLUMNS.map((col) => {
            const colItems = filtered.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="rounded-xl border bg-muted/30 p-3 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold">{col.label}</h3>
                  <Badge variant="secondary">{colItems.length}</Badge>
                </div>
                <div className="space-y-2">
                  {colItems.map((t) => (
                    <Card key={t.id} className="cursor-pointer hover:border-primary/40" onClick={() => openEdit(t)}>
                      <CardContent className="p-3 space-y-2">
                        <p className="text-sm font-medium swipe-x">{t.title}</p>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                          <Badge variant={t.priority === 'urgent' ? 'destructive' : 'secondary'}>
                            {PRIORITY_LABEL[t.priority]}
                          </Badge>
                          {t.dueDate && <span className="text-muted-foreground">{formatDate(t.dueDate)}</span>}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Tugas' : 'Tugas Baru'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Judul</Label>
            <Input id="task-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Deskripsi</Label>
            <Textarea id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-status">Status</Label>
              <Select id="task-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="todo">Akan Dikerjakan</option>
                <option value="in_progress">Sedang Berjalan</option>
                <option value="done">Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-priority">Prioritas</Label>
              <Select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              >
                <option value="low">Rendah</option>
                <option value="medium">Sedang</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Tenggat Waktu</Label>
              <Input
                id="task-due"
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-project">Proyek</Label>
              <Select id="task-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-goal">Target</Label>
              <Select id="task-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                <option value="">Tidak ada</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-tags">Tag (pisahkan dengan koma)</Label>
              <Input
                id="task-tags"
                placeholder="kerja, penting"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Simpan Tugas' : 'Buat Tugas'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

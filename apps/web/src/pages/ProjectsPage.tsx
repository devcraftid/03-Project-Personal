import type { ProjectEntity, ProjectStatus } from '@mylife/shared';
import { Archive, FolderKanban, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDate, toLocalDateInput } from '@/lib/utils';

export function ProjectsPage() {
  const projects = useEntityList('projects');
  const tasks = useEntityList('tasks');
  const notes = useEntityList('notes');
  const { save, remove, setArchived } = useEntityActions();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectEntity | null>(null);
  const [editing, setEditing] = useState<ProjectEntity | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [deadline, setDeadline] = useState('');
  const [progress, setProgress] = useState(0);

  const statsByProject = useMemo(() => {
    const map = new Map<string, { totalTasks: number; doneTasks: number; notesCount: number }>();
    for (const p of projects) {
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      const pNotes = notes.filter((n) => n.projectId === p.id);
      map.set(p.id, {
        totalTasks: pTasks.length,
        doneTasks: pTasks.filter((t) => t.status === 'done').length,
        notesCount: pNotes.length,
      });
    }
    return map;
  }, [projects, tasks, notes]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setColor('#6366f1');
    setStatus('active');
    setDeadline('');
    setProgress(0);
    setModalOpen(true);
  };

  const openEdit = (p: ProjectEntity) => {
    setEditing(p);
    setName(p.name);
    setDescription(p.description);
    setColor(p.color);
    setStatus(p.status);
    setDeadline(toLocalDateInput(p.deadline));
    setProgress(p.progress);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await save('projects', {
      ...(editing ?? {}),
      name: name.trim(),
      description: description.trim(),
      color,
      status,
      deadline: deadline ? new Date(`${deadline}T23:59:00`).toISOString() : null,
      progress: Number(progress),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Proyek</h1>
          <p className="text-sm text-muted-foreground">Kelompokkan tugas, catatan, dan pencapaian ke dalam proyek terfokus.</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Proyek Baru
        </Button>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada proyek. Buat proyek untuk mengatur pekerjaan dan area hidup Anda.
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj) => {
            const st = statsByProject.get(proj.id) ?? { totalTasks: 0, doneTasks: 0, notesCount: 0 };
            const computedProgress =
              st.totalTasks > 0 ? Math.round((st.doneTasks / st.totalTasks) * 100) : proj.progress;
            const statusLabel =
              proj.status === 'active' ? 'Aktif' : proj.status === 'paused' ? 'Dijeda' : 'Selesai';

            return (
              <Card key={proj.id} className="hover:border-primary/40 transition-colors">
                <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer" onClick={() => setSelectedProject(proj)}>
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: proj.color }}
                    >
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="swipe-x">{proj.name}</CardTitle>
                      <Badge variant="outline" className="mt-1">
                        {statusLabel}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(proj)}>
                      Edit
                    </Button>
                    <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('projects', proj, true)}>
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('projects', proj.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 cursor-pointer" onClick={() => setSelectedProject(proj)}>
                  {proj.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{proj.description}</p>
                  )}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Progres</span>
                      <span className="font-semibold">{computedProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${computedProgress}%`, backgroundColor: proj.color }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {st.doneTasks}/{st.totalTasks} tugas • {st.notesCount} catatan
                    </span>
                    <span>{proj.deadline ? `Tenggat ${formatDate(proj.deadline)}` : 'Tanpa tenggat'}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.name || 'Detail Proyek'}
        maxWidthClass="max-w-xl"
      >
        {selectedProject && (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">{selectedProject.description || 'Belum ada deskripsi.'}</p>
            <div>
              <h4 className="font-semibold mb-2">Tugas Terkait</h4>
              <div className="space-y-1.5">
                {tasks.filter((t) => t.projectId === selectedProject.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada tugas yang tertaut.</p>
                ) : (
                  tasks
                    .filter((t) => t.projectId === selectedProject.id)
                    .map((t) => (
                      <div key={t.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                        <span className={t.status === 'done' ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
                        <Badge variant="secondary">
                          {t.status === 'done' ? 'Selesai' : t.status === 'in_progress' ? 'Dikerjakan' : 'Belum'}
                        </Badge>
                      </div>
                    ))
                )}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Catatan Terkait</h4>
              <div className="space-y-1.5">
                {notes.filter((n) => n.projectId === selectedProject.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada catatan yang tertaut.</p>
                ) : (
                  notes
                    .filter((n) => n.projectId === selectedProject.id)
                    .map((n) => (
                      <div key={n.id} className="rounded-lg border px-3 py-2 text-xs font-medium">
                        {n.title}
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Proyek' : 'Proyek Baru'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="proj-name">Nama Proyek</Label>
            <Input id="proj-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="proj-desc">Deskripsi</Label>
            <Textarea id="proj-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="proj-status">Status</Label>
              <Select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="active">Aktif</option>
                <option value="paused">Dijeda</option>
                <option value="completed">Selesai</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-color">Warna</Label>
              <Input id="proj-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="proj-deadline">Tenggat Waktu</Label>
              <Input
                id="proj-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-progress">Progres Manual (%)</Label>
              <Input
                id="proj-progress"
                type="number"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Perbarui Proyek' : 'Buat Proyek'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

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
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
  { key: 'cancelled', label: 'Cancelled' },
];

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
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">Organize tasks across projects and goals, online or offline.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-0.5 bg-card">
            <Button size="sm" variant={view === 'list' ? 'default' : 'ghost'} onClick={() => setView('list')}>
              <List className="h-4 w-4" /> List
            </Button>
            <Button size="sm" variant={view === 'board' ? 'default' : 'ghost'} onClick={() => setView('board')}>
              <Columns3 className="h-4 w-4" /> Board
            </Button>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> New Task
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-3">
        <Input
          placeholder="Filter tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:col-span-2"
        />
        <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
      </div>

      {view === 'list' ? (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No tasks match your filters.
              </CardContent>
            </Card>
          ) : (
            filtered.map((t) => {
              const proj = t.projectId ? projectMap.get(t.projectId) : null;
              return (
                <Card key={t.id} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void toggleDone(t)}
                        className="mt-0.5 text-primary shrink-0"
                        aria-label="Toggle task status"
                      >
                        {t.status === 'done' ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <div className="min-w-0 cursor-pointer" onClick={() => openEdit(t)}>
                        <p className={`text-sm font-semibold ${t.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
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
                            {t.priority}
                          </Badge>
                          <Badge variant="outline">{t.status.replace('_', ' ')}</Badge>
                          {proj && (
                            <Badge variant="default" style={{ backgroundColor: `${proj.color}22`, color: proj.color }}>
                              {proj.name}
                            </Badge>
                          )}
                          {t.dueDate && <span className="text-xs text-muted-foreground">Due {formatDate(t.dueDate)}</span>}
                          {t.tags.map((tag) => (
                            <Badge key={tag} variant="secondary">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Archive"
                        onClick={() => void setArchived('tasks', t, true)}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete"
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
                        <p className="text-sm font-medium">{t.title}</p>
                        <div className="flex items-center justify-between text-xs">
                          <Badge variant={t.priority === 'urgent' ? 'destructive' : 'secondary'}>
                            {t.priority}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'New Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-status">Status</Label>
              <Select id="task-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-priority">Priority</Label>
              <Select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due Date & Time</Label>
              <Input
                id="task-due"
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-project">Project</Label>
              <Select id="task-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">None</option>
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
              <Label htmlFor="task-goal">Goal</Label>
              <Select id="task-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-tags">Tags (comma separated)</Label>
              <Input
                id="task-tags"
                placeholder="work, urgent"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Task' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

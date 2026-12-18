import {
  Bell,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderKanban,
  Plus,
  StickyNote,
  Target,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

export function DashboardPage() {
  const { user } = useAuth();
  const tasks = useEntityList('tasks');
  const events = useEntityList('calendarEvents');
  const notes = useEntityList('notes');
  const reminders = useEntityList('reminders');
  const projects = useEntityList('projects');
  const goals = useEntityList('goals');
  const habits = useEntityList('habits');
  const transactions = useEntityList('financeTransactions');
  const waitingItems = useEntityList('waitingItems');
  const followUps = useEntityList('followUps');
  const { save } = useEntityActions();

  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthStr = now.toISOString().slice(0, 7);

  const stats = useMemo(() => {
    const openTasks = tasks.filter((t) => t.status !== 'done' && t.status !== 'cancelled');
    const overdueTasks = openTasks.filter((t) => t.dueDate && t.dueDate < now.toISOString());
    const todayTasks = openTasks.filter((t) => t.dueDate?.startsWith(todayStr));
    const upcomingEvents = events
      .filter((e) => e.endAt >= now.toISOString())
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
      .slice(0, 5);
    const activeReminders = reminders
      .filter((r) => r.status === 'pending' || r.status === 'snoozed' || r.status === 'triggered')
      .sort((a, b) => a.remindAt.localeCompare(b.remindAt))
      .slice(0, 5);

    const monthTx = transactions.filter((t) => t.transactionDate.startsWith(monthStr));
    const monthIncome = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    return {
      openTasks,
      overdueTasks,
      todayTasks,
      upcomingEvents,
      activeReminders,
      monthIncome,
      monthExpense,
      activeProjects: projects.filter((p) => p.status === 'active').length,
      activeGoals: goals.filter((g) => g.status === 'active').length,
      pendingWaiting: waitingItems.filter((w) => w.status === 'waiting').length,
      pendingFollowUps: followUps.filter((f) => f.status === 'pending').length,
    };
  }, [tasks, events, reminders, transactions, projects, goals, waitingItems, followUps, todayStr, monthStr]);

  const handleQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await save('tasks', {
      title: quickTitle.trim(),
      description: '',
      status: 'todo',
      priority: quickPriority,
      dueDate: new Date().toISOString(),
      completedAt: null,
      projectId: null,
      goalId: null,
      tags: [],
      isArchived: false,
    });
    setQuickTitle('');
    setQuickTaskOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Selamat datang, {user?.name}</h1>
          <p className="text-sm text-muted-foreground">
            {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setQuickTaskOpen(true)}>
            <Plus className="h-4 w-4" /> Tugas Cepat
          </Button>
          <Link to="/notes">
            <Button size="sm" variant="outline">
              <StickyNote className="h-4 w-4" /> Catatan Baru
            </Button>
          </Link>
          <Link to="/calendar">
            <Button size="sm" variant="outline">
              <Calendar className="h-4 w-4" /> Jadwal
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/tasks">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Tugas Aktif</p>
                <p className="text-2xl font-bold mt-1">{stats.openTasks.length}</p>
                <p className="text-[11px] text-destructive mt-0.5">{stats.overdueTasks.length} terlambat</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <CheckSquare className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/calendar">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Acara Mendatang</p>
                <p className="text-2xl font-bold mt-1">{stats.upcomingEvents.length}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {stats.activeReminders.length} pengingat aktif
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <Calendar className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/finance">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Bersih Bulan Ini</p>
                <p className="text-lg sm:text-xl font-bold mt-1 truncate">
                  {formatCurrency(stats.monthIncome - stats.monthExpense, user?.currency)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  Keluar: {formatCurrency(stats.monthExpense, user?.currency)}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/projects">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Fokus Aktif</p>
                <p className="text-2xl font-bold mt-1">{stats.activeProjects}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {stats.activeGoals} target • {habits.length} kebiasaan
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <FolderKanban className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" /> Tugas Prioritas &amp; Hari Ini
            </CardTitle>
            <Link to="/tasks" className="text-xs text-primary hover:underline">
              Lihat semua
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.openTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Belum ada tugas aktif. Klik &ldquo;Tugas Cepat&rdquo; untuk menambahkan!
              </p>
            ) : (
              stats.openTasks.slice(0, 6).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        void save('tasks', {
                          ...task,
                          status: 'done',
                          completedAt: new Date().toISOString(),
                        })
                      }
                      className="h-4 w-4 rounded border border-primary hover:bg-primary/20 shrink-0"
                      title="Tandai selesai"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium swipe-x">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.dueDate ? `Tenggat ${formatDate(task.dueDate)}` : 'Tanpa tenggat'}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      task.priority === 'urgent'
                        ? 'destructive'
                        : task.priority === 'high'
                          ? 'warning'
                          : 'secondary'
                    }
                  >
                    {task.priority === 'urgent'
                      ? 'mendesak'
                      : task.priority === 'high'
                        ? 'tinggi'
                        : task.priority === 'medium'
                          ? 'sedang'
                          : 'rendah'}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" /> Pengingat
              </CardTitle>
              <Link to="/reminders" className="text-xs text-primary hover:underline">
                Kelola
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.activeReminders.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">Tidak ada pengingat aktif.</p>
              ) : (
                stats.activeReminders.map((rem) => (
                  <div key={rem.id} className="rounded-lg border p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium swipe-x">{rem.title}</span>
                      <Badge variant={rem.status === 'triggered' ? 'destructive' : 'outline'}>
                        {rem.status === 'pending'
                          ? 'menunggu'
                          : rem.status === 'triggered'
                            ? 'berbunyi'
                            : rem.status === 'snoozed'
                              ? 'ditunda'
                              : rem.status}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1">{formatDateTime(rem.remindAt)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-500" /> Daftar Tunggu &amp; Tindak Lanjut
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Daftar Tunggu</span>
                <Link to="/waiting" className="font-semibold text-primary hover:underline">
                  {stats.pendingWaiting} menunggu
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Tindak Lanjut</span>
                <Link to="/follow-ups" className="font-semibold text-primary hover:underline">
                  {stats.pendingFollowUps} menunggu
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Catatan Disematkan</span>
                <Link to="/notes" className="font-semibold text-primary hover:underline">
                  {notes.filter((n) => n.isPinned).length} disematkan
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Target Berjalan</span>
                <Link to="/goals" className="font-semibold text-primary hover:underline">
                  <span className="inline-flex items-center gap-1">
                    <Target className="h-3.5 w-3.5" /> {stats.activeGoals}
                  </span>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Upcoming Schedule */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle>Jadwal Mendatang</CardTitle>
          <Link to="/calendar" className="text-xs text-primary hover:underline">
            Buka kalender
          </Link>
        </CardHeader>
        <CardContent>
          {stats.upcomingEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Belum ada jadwal acara mendatang.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.upcomingEvents.map((ev) => (
                <div key={ev.id} className="rounded-xl border p-3 flex items-start gap-3">
                  <div className="w-1.5 self-stretch rounded-full shrink-0" style={{ backgroundColor: ev.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium swipe-x">{ev.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDateTime(ev.startAt)}</p>
                    {ev.location && <p className="text-xs text-muted-foreground swipe-x">{ev.location}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={quickTaskOpen} onClose={() => setQuickTaskOpen(false)} title="Tambah Tugas Cepat">
        <form onSubmit={handleQuickTask} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quick-title">Judul Tugas</Label>
            <Input
              id="quick-title"
              autoFocus
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Apa yang perlu dikerjakan?"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quick-priority">Prioritas</Label>
            <Select
              id="quick-priority"
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as typeof quickPriority)}
            >
              <option value="low">Rendah</option>
              <option value="medium">Sedang</option>
              <option value="high">Tinggi</option>
              <option value="urgent">Mendesak</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setQuickTaskOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Tambah Tugas</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

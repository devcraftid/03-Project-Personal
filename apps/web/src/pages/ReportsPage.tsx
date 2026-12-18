import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useEntityList } from '@/hooks/useEntities';
import { formatCurrency } from '@/lib/utils';

export function ReportsPage() {
  const { user } = useAuth();
  const tasks = useEntityList('tasks');
  const projects = useEntityList('projects');
  const goals = useEntityList('goals');
  const habits = useEntityList('habits');
  const transactions = useEntityList('financeTransactions');

  const currency = user?.currency || 'IDR';

  const taskStats = useMemo(() => {
    const total = tasks.length || 1;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const completionRate = tasks.length ? Math.round((done / total) * 100) : 0;
    return { total: tasks.length, done, inProgress, todo, completionRate };
  }, [tasks]);

  const financeByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }
    const entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const max = entries[0]?.[1] || 1;
    return entries.map(([category, total]) => ({ category, total, pct: Math.round((total / max) * 100) }));
  }, [transactions]);

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Laporan & Analitik</h1>
        <p className="text-sm text-muted-foreground">Ringkasan langsung produktivitas, kebiasaan, target, dan keuangan dari data Anda.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Tingkat Penyelesaian Tugas</p>
            <p className="text-2xl font-bold mt-1">{taskStats.completionRate}%</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {taskStats.done} dari {taskStats.total} tugas selesai
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Proyek Aktif</p>
            <p className="text-2xl font-bold mt-1">{projects.filter((p) => p.status === 'active').length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{projects.length} total proyek</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pemasukan</p>
            <p className="text-xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalIncome, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pengeluaran</p>
            <p className="text-xl font-bold mt-1 text-rose-600 dark:text-rose-400">
              {formatCurrency(totalExpense, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Tugas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Belum Dikerjakan', count: taskStats.todo, color: 'bg-slate-400' },
              { label: 'Sedang Dikerjakan', count: taskStats.inProgress, color: 'bg-blue-500' },
              { label: 'Selesai', count: taskStats.done, color: 'bg-emerald-500' },
            ].map((row) => {
              const pct = taskStats.total ? Math.round((row.count / taskStats.total) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{row.label}</span>
                    <span className="font-semibold">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pengeluaran per Kategori</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {financeByCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada transaksi pengeluaran yang tercatat.</p>
            ) : (
              financeByCategory.slice(0, 6).map((row) => (
                <div key={row.category} className="space-y-1">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="swipe-x min-w-0">{row.category}</span>
                    <span className="font-semibold shrink-0">{formatCurrency(row.total, currency)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progres Target</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {goals.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada target yang dibuat.</p>
            ) : (
              goals.map((g) => {
                const pct = g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-medium swipe-x min-w-0">{g.title}</span>
                      <span className="shrink-0">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Streak Kebiasaan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {habits.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada kebiasaan yang dilacak.</p>
            ) : (
              habits.map((h) => (
                <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                  <span className="swipe-x min-w-0">{h.title}</span>
                  <span className="text-xs font-semibold shrink-0">
                    Saat ini: {h.streakCurrent}h • Terbaik: {h.streakBest}h
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

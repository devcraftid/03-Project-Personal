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
        <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-sm text-muted-foreground">Live productivity, habit, goal, and financial insights from your data.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Task Completion Rate</p>
            <p className="text-2xl font-bold mt-1">{taskStats.completionRate}%</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {taskStats.done} of {taskStats.total} tasks completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Active Projects</p>
            <p className="text-2xl font-bold mt-1">{projects.filter((p) => p.status === 'active').length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{projects.length} total projects</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Income</p>
            <p className="text-xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalIncome, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Expenses</p>
            <p className="text-xl font-bold mt-1 text-rose-600 dark:text-rose-400">
              {formatCurrency(totalExpense, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Task Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'To Do', count: taskStats.todo, color: 'bg-slate-400' },
              { label: 'In Progress', count: taskStats.inProgress, color: 'bg-blue-500' },
              { label: 'Done', count: taskStats.done, color: 'bg-emerald-500' },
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
            <CardTitle>Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {financeByCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expense transactions recorded yet.</p>
            ) : (
              financeByCategory.slice(0, 6).map((row) => (
                <div key={row.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{row.category}</span>
                    <span className="font-semibold">{formatCurrency(row.total, currency)}</span>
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
            <CardTitle>Goal Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {goals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No goals created yet.</p>
            ) : (
              goals.map((g) => {
                const pct = g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{g.title}</span>
                      <span>{pct}%</span>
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
            <CardTitle>Habit Streaks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {habits.length === 0 ? (
              <p className="text-sm text-muted-foreground">No habits tracked yet.</p>
            ) : (
              habits.map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <span>{h.title}</span>
                  <span className="text-xs font-semibold">
                    Current: {h.streakCurrent}d • Best: {h.streakBest}d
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

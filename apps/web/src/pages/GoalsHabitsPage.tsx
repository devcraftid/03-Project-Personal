import type { GoalEntity, GoalStatus, HabitEntity, HabitFrequency } from '@mylife/shared';
import { Archive, Check, Flame, Plus, Target, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDate, toLocalDateInput } from '@/lib/utils';

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export function GoalsHabitsPage() {
  const goals = useEntityList('goals');
  const habits = useEntityList('habits');
  const habitLogs = useEntityList('habitLogs');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const last7Days = useMemo(() => getLast7Days(), []);
  const todayStr = last7Days[6];

  // Goal Modal State
  const [goalModal, setGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalEntity | null>(null);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCat, setGCat] = useState('Pribadi');
  const [gTarget, setGTarget] = useState(100);
  const [gCurrent, setGCurrent] = useState(0);
  const [gUnit, setGUnit] = useState('%');
  const [gDeadline, setGDeadline] = useState('');
  const [gStatus, setGStatus] = useState<GoalStatus>('active');
  const [gProjectId, setGProjectId] = useState('');

  // Habit Modal State
  const [habitModal, setHabitModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitEntity | null>(null);
  const [hTitle, setHTitle] = useState('');
  const [hFreq, setHFreq] = useState<HabitFrequency>('daily');
  const [hTarget, setHTarget] = useState(1);
  const [hColor, setHColor] = useState('#10b981');
  const [hGoalId, setHGoalId] = useState('');

  const openNewGoal = () => {
    setEditingGoal(null);
    setGTitle('');
    setGDesc('');
    setGCat('Personal');
    setGTarget(100);
    setGCurrent(0);
    setGUnit('%');
    setGDeadline('');
    setGStatus('active');
    setGProjectId('');
    setGoalModal(true);
  };

  const openEditGoal = (g: GoalEntity) => {
    setEditingGoal(g);
    setGTitle(g.title);
    setGDesc(g.description);
    setGCat(g.category);
    setGTarget(g.targetValue);
    setGCurrent(g.currentValue);
    setGUnit(g.unit);
    setGDeadline(toLocalDateInput(g.deadline));
    setGStatus(g.status);
    setGProjectId(g.projectId || '');
    setGoalModal(true);
  };

  const saveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    await save('goals', {
      ...(editingGoal ?? {}),
      title: gTitle.trim(),
      description: gDesc.trim(),
      category: gCat,
      targetValue: Number(gTarget),
      currentValue: Number(gCurrent),
      unit: gUnit,
      deadline: gDeadline ? new Date(`${gDeadline}T23:59:00`).toISOString() : null,
      status: gStatus,
      projectId: gProjectId || null,
      isArchived: editingGoal?.isArchived ?? false,
    });
    setGoalModal(false);
  };

  const openNewHabit = () => {
    setEditingHabit(null);
    setHTitle('');
    setHFreq('daily');
    setHTarget(1);
    setHColor('#10b981');
    setHGoalId('');
    setHabitModal(true);
  };

  const saveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hTitle.trim()) return;
    await save('habits', {
      ...(editingHabit ?? {}),
      title: hTitle.trim(),
      frequency: hFreq,
      targetCount: Number(hTarget),
      color: hColor,
      goalId: hGoalId || null,
      streakCurrent: editingHabit?.streakCurrent ?? 0,
      streakBest: editingHabit?.streakBest ?? 0,
      isArchived: editingHabit?.isArchived ?? false,
    });
    setHabitModal(false);
  };

  const toggleHabitDay = async (habit: HabitEntity, dateStr: string) => {
    const existing = habitLogs.find((l) => l.habitId === habit.id && l.logDate === dateStr);
    if (existing) {
      await remove('habitLogs', existing.id);
    } else {
      await save('habitLogs', {
        habitId: habit.id,
        logDate: dateStr,
        count: 1,
        note: '',
      });
    }
    // Recompute streak
    const completedDates = new Set(
      habitLogs
        .filter((l) => l.habitId === habit.id && l.id !== existing?.id)
        .map((l) => l.logDate),
    );
    if (!existing) completedDates.add(dateStr);

    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      if (completedDates.has(iso)) streak++;
      else if (i > 0) break;
    }
    await save('habits', {
      ...habit,
      streakCurrent: streak,
      streakBest: Math.max(habit.streakBest, streak),
    });
  };

  return (
    <div className="space-y-8">
      {/* Goals Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Target & Kebiasaan</h1>
            <p className="text-sm text-muted-foreground">Pantau target terukur dan rangkaian kebiasaan harian Anda.</p>
          </div>
          <Button onClick={openNewGoal}>
            <Plus className="h-4 w-4" /> Target Baru
          </Button>
        </div>

        {goals.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada target. Tetapkan target berikutnya!
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((g) => {
              const pct = g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
              const gStatusLabel = g.status === 'active' ? 'Aktif' : g.status === 'completed' ? 'Tercapai' : 'Dijeda';
              return (
                <Card key={g.id}>
                  <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                    <div className="cursor-pointer min-w-0 flex-1" onClick={() => openEditGoal(g)}>
                      <CardTitle className="flex items-center gap-2 min-w-0">
                        <Target className="h-4 w-4 text-primary shrink-0" />
                        <span className="swipe-x">{g.title}</span>
                      </CardTitle>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <Badge variant="secondary">{g.category}</Badge>
                        <Badge variant="outline">{gStatusLabel}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('goals', g, true)}>
                        <Archive className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('goals', g.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>
                          {g.currentValue} / {g.targetValue} {g.unit}
                        </span>
                        <span className="font-semibold">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {g.deadline ? `Tenggat ${formatDate(g.deadline)}` : 'Tanpa tenggat'}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void save('goals', {
                              ...g,
                              currentValue: Math.min(g.targetValue, g.currentValue + Math.max(1, Math.round(g.targetValue * 0.1))),
                            })
                          }
                        >
                          +10%
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Habits Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Kebiasaan Harian & Mingguan</h2>
          <Button variant="outline" onClick={openNewHabit}>
            <Plus className="h-4 w-4" /> Kebiasaan Baru
          </Button>
        </div>

        {habits.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada kebiasaan yang dilacak. Bangun konsistensi dengan check-in harian!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {habits.map((h) => {
              const freqLabel = h.frequency === 'daily' ? 'Harian' : h.frequency === 'weekly' ? 'Mingguan' : 'Kustom';
              return (
              <Card key={h.id}>
                <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: h.color }}>
                      <Flame className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{h.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {freqLabel} • Streak saat ini: <strong>{h.streakCurrent} hari</strong> (Terbaik: {h.streakBest} hari)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto">
                    {last7Days.map((day) => {
                      const done = habitLogs.some((l) => l.habitId === h.id && l.logDate === day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => void toggleHabitDay(h, day)}
                          className={`flex flex-col items-center justify-center w-10 h-11 rounded-lg border text-[10px] font-medium transition-colors ${
                            done
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : day === todayStr
                                ? 'border-primary/50 hover:bg-accent'
                                : 'hover:bg-accent'
                          }`}
                        >
                          <span>{day.slice(8)}</span>
                          {done ? <Check className="h-3.5 w-3.5 mt-0.5" /> : <span className="h-3.5 mt-0.5">-</span>}
                        </button>
                      );
                    })}
                    <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('habits', h, true)}>
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('habits', h.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}
      </section>

      <Modal open={goalModal} onClose={() => setGoalModal(false)} title={editingGoal ? 'Edit Target' : 'Target Baru'}>
        <form onSubmit={saveGoal} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Judul Target</Label>
            <Input required value={gTitle} onChange={(e) => setGTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Deskripsi</Label>
            <Textarea value={gDesc} onChange={(e) => setGDesc(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Saat Ini</Label>
              <Input type="number" step="any" value={gCurrent} onChange={(e) => setGCurrent(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Target</Label>
              <Input type="number" step="any" value={gTarget} onChange={(e) => setGTarget(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Satuan</Label>
              <Input value={gUnit} onChange={(e) => setGUnit(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Input value={gCat} onChange={(e) => setGCat(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={gStatus} onChange={(e) => setGStatus(e.target.value as GoalStatus)}>
                <option value="active">Aktif</option>
                <option value="completed">Tercapai</option>
                <option value="paused">Dijeda</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tenggat</Label>
              <Input type="date" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Proyek</Label>
            <Select value={gProjectId} onChange={(e) => setGProjectId(e.target.value)}>
              <option value="">Tidak ada</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGoalModal(false)}>
              Batal
            </Button>
            <Button type="submit">{editingGoal ? 'Perbarui' : 'Buat Target'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={habitModal} onClose={() => setHabitModal(false)} title="Kebiasaan Baru">
        <form onSubmit={saveHabit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Judul Kebiasaan</Label>
            <Input required value={hTitle} onChange={(e) => setHTitle(e.target.value)} placeholder="mis. Baca 20 halaman" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Frekuensi</Label>
              <Select value={hFreq} onChange={(e) => setHFreq(e.target.value as HabitFrequency)}>
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="custom">Kustom</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Target Harian</Label>
              <Input type="number" min={1} value={hTarget} onChange={(e) => setHTarget(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Warna</Label>
              <Input type="color" value={hColor} onChange={(e) => setHColor(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Target Terkait</Label>
            <Select value={hGoalId} onChange={(e) => setHGoalId(e.target.value)}>
              <option value="">Tidak ada</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setHabitModal(false)}>
              Batal
            </Button>
            <Button type="submit">Buat Kebiasaan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

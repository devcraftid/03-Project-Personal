import type { CourseEntity, CourseScoreComponents, CourseScoreWeights } from '@mylife/shared';
import { Award, Calculator, RotateCcw, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { computeCourseStats, computeWeightedScore, scoreToLetterAndPoint } from '@/lib/academic';
import { newId } from '@/lib/utils';

export function GradesGpaPage() {
  const profiles = useEntityList('studentProfiles');
  const courses = useEntityList('courses');
  const { save } = useEntityActions();

  const targetCredits = profiles[0]?.targetCredits ?? 144;
  const stats = useMemo(() => computeCourseStats(courses, targetCredits), [courses, targetCredits]);

  // Edit nilai MK
  const [gradeCourse, setGradeCourse] = useState<CourseEntity | null>(null);
  const [scores, setScores] = useState<CourseScoreComponents>({ task: 0, quiz: 0, practicum: 0, uts: 0, uas: 0, attendance: 100 });
  const [weights, setWeights] = useState<CourseScoreWeights>({ task: 20, quiz: 10, practicum: 10, uts: 25, uas: 25, attendance: 10 });
  const [retakeNote, setRetakeNote] = useState('');

  // Simulasi Target IPK & Semester Berikutnya
  const [simTargetGpa, setSimTargetGpa] = useState(3.75);
  const [simNextCredits, setSimNextCredits] = useState(20);
  const [simNextExpectedIps, setSimNextExpectedIps] = useState(3.8);

  const requiredNextIps = useMemo(() => {
    if (simNextCredits <= 0) return 0;
    const neededTotal = simTargetGpa * (stats.gradedCredits + simNextCredits);
    const currentTotal = stats.ipk * stats.gradedCredits;
    return Number(((neededTotal - currentTotal) / simNextCredits).toFixed(2));
  }, [simTargetGpa, simNextCredits, stats.gradedCredits, stats.ipk]);

  const projectedIpk = useMemo(() => {
    const totalCred = stats.gradedCredits + simNextCredits;
    if (totalCred <= 0) return 0;
    return Number(((stats.ipk * stats.gradedCredits + simNextExpectedIps * simNextCredits) / totalCred).toFixed(2));
  }, [stats.ipk, stats.gradedCredits, simNextCredits, simNextExpectedIps]);

  const openGradeModal = (c: CourseEntity) => {
    setGradeCourse(c);
    setScores(c.scores ?? { task: 0, quiz: 0, practicum: 0, uts: 0, uas: 0, attendance: 100 });
    setWeights(c.weights ?? { task: 20, quiz: 10, practicum: 10, uts: 25, uas: 25, attendance: 10 });
    setRetakeNote('');
  };

  const previewFinal = computeWeightedScore(scores, weights);
  const previewConv = scoreToLetterAndPoint(previewFinal);

  const saveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeCourse) return;
    const nextHistory =
      retakeNote.trim() && gradeCourse.finalScore > 0
        ? [
            {
              id: newId(),
              semester: gradeCourse.semester,
              academicYear: gradeCourse.academicYear,
              letterGrade: gradeCourse.letterGrade,
              finalScore: gradeCourse.finalScore,
              note: retakeNote.trim(),
            },
            ...(gradeCourse.retakeHistory || []),
          ]
        : gradeCourse.retakeHistory || [];

    await save('courses', {
      ...gradeCourse,
      scores,
      weights,
      finalScore: previewFinal,
      letterGrade: previewConv.letter,
      gradePoint: previewConv.point,
      isPassed: previewConv.passed,
      status: previewConv.passed ? 'lulus' : 'tidak_lulus',
      retakeHistory: nextHistory,
    });
    setGradeCourse(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Award className="h-6 w-6 text-primary" /> Nilai, IPK & IPS
        </h1>
        <p className="text-sm text-muted-foreground">Hitung nilai akhir otomatis berdasarkan bobot, IPS/IPK, grafik prestasi, dan simulasi target IPK.</p>
      </div>

      {/* Ringkasan Nilai */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">IPK Kumulatif</p><p className="text-2xl font-bold text-primary mt-1">{stats.ipk.toFixed(2)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">IPS Terakhir</p><p className="text-2xl font-bold mt-1">{stats.latestIps.toFixed(2)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">SKS Lulus</p><p className="text-2xl font-bold text-emerald-500 mt-1">{stats.passedCredits}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">SKS Belum Lulus</p><p className="text-2xl font-bold text-rose-500 mt-1">{stats.failedCredits}</p></CardContent></Card>
      </div>

      {/* Grafik IPS/IPK & Simulasi */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> Perkembangan IPS per Semester</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {stats.semesterStats.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada mata kuliah yang dinilai.</p>
            ) : (
              stats.semesterStats.map((s) => (
                <div key={s.semester} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Semester {s.semester} ({s.credits} SKS)</span>
                    <span className="font-semibold">IPS {s.ips.toFixed(2)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (s.ips / 4) * 100)}%` }} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calculator className="h-4 w-4 text-indigo-500" /> Simulasi Target IPK & Semester Berikutnya</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Target IPK</Label>
                <Input type="number" step="0.01" min={0} max={4} value={simTargetGpa} onChange={(e) => setSimTargetGpa(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">SKS Semester Depan</Label>
                <Input type="number" min={1} max={24} value={simNextCredits} onChange={(e) => setSimNextCredits(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estimasi IPS Depan</Label>
                <Input type="number" step="0.01" min={0} max={4} value={simNextExpectedIps} onChange={(e) => setSimNextExpectedIps(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border p-3 bg-muted/30">
                <p className="text-muted-foreground">IPS Minimal Diperlukan untuk Target IPK {simTargetGpa.toFixed(2)}</p>
                <p className={`text-lg font-bold mt-1 ${requiredNextIps > 4 ? 'text-destructive' : 'text-primary'}`}>
                  {requiredNextIps > 4 ? `${requiredNextIps.toFixed(2)} (> 4.00, butuh lebih banyak SKS)` : requiredNextIps.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border p-3 bg-muted/30">
                <p className="text-muted-foreground">Proyeksi IPK dengan Estimasi IPS {simNextExpectedIps.toFixed(2)}</p>
                <p className="text-lg font-bold text-emerald-500 mt-1">{projectedIpk.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daftar Nilai Mata Kuliah */}
      <Card>
        <CardHeader><CardTitle className="text-base">Input & Riwayat Nilai Mata Kuliah</CardTitle></CardHeader>
        <CardContent className="space-y-2.5">
          {courses.length === 0 ? (
            <p className="text-xs text-muted-foreground">Tambahkan mata kuliah di menu Mata Kuliah terlebih dahulu.</p>
          ) : (
            [...courses]
              .sort((a, b) => a.semester - b.semester)
              .map((c) => (
                <div key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">Sem {c.semester}</Badge>
                      <span className="font-semibold text-sm swipe-x min-w-0">{c.name}</span>
                      <Badge variant="secondary">{c.credits} SKS</Badge>
                      {c.finalScore > 0 && (
                        <Badge variant={c.isPassed ? 'success' : 'destructive'}>
                          {c.letterGrade} • {c.finalScore} (Mutu {c.gradePoint.toFixed(1)})
                        </Badge>
                      )}
                      {(c.retakeHistory || []).length > 0 && (
                        <Badge variant="warning"><RotateCcw className="h-3 w-3 mr-1" /> Mengulang ({c.retakeHistory.length}x)</Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground mt-1 break-words">
                      Tugas: {c.scores?.task ?? 0} • Kuis: {c.scores?.quiz ?? 0} • Praktikum: {c.scores?.practicum ?? 0} • UTS: {c.scores?.uts ?? 0} • UAS: {c.scores?.uas ?? 0} • Hadir: {c.scores?.attendance ?? 100}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="self-start sm:self-auto shrink-0" onClick={() => openGradeModal(c)}>Input / Edit Nilai</Button>
                </div>
              ))
          )}
        </CardContent>
      </Card>

      {/* Mata Kuliah Lulus vs Tidak Lulus */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm text-emerald-500">Daftar Mata Kuliah Lulus ({stats.passedCourses.length})</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            {stats.passedCourses.length === 0 ? <p className="text-muted-foreground">Belum ada data.</p> : stats.passedCourses.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 border rounded px-2.5 py-1.5">
                <span className="swipe-x min-w-0 flex-1">{c.name} (Sem {c.semester})</span>
                <span className="font-semibold shrink-0">{c.letterGrade} ({c.credits} SKS)</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm text-rose-500">Mata Kuliah Tidak Lulus / Mengulang ({stats.failedCourses.length})</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            {stats.failedCourses.length === 0 ? <p className="text-muted-foreground">Tidak ada mata kuliah tidak lulus.</p> : stats.failedCourses.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 border rounded px-2.5 py-1.5">
                <span className="swipe-x min-w-0 flex-1">{c.name} (Sem {c.semester})</span>
                <span className="font-semibold text-rose-500 shrink-0">{c.letterGrade} ({c.credits} SKS)</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Modal open={Boolean(gradeCourse)} onClose={() => setGradeCourse(null)} title={`Input Nilai — ${gradeCourse?.name || ''}`} maxWidthClass="max-w-xl">
        <form onSubmit={saveGrade} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {([
              ['task', 'Tugas'],
              ['quiz', 'Kuis'],
              ['practicum', 'Praktikum'],
              ['uts', 'UTS'],
              ['uas', 'UAS'],
              ['attendance', 'Kehadiran'],
            ] as const).map(([key, label]) => (
              <div key={key} className="rounded-lg border p-2.5 space-y-1.5">
                <Label className="text-xs font-semibold">{label}</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <span className="text-[10px] text-muted-foreground">Nilai</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={scores[key]}
                      onChange={(e) => setScores((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground">Bobot %</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={weights[key]}
                      onChange={(e) => setWeights((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border bg-muted/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>Nilai Akhir Otomatis: <strong>{previewFinal}</strong></span>
            <span>Huruf: <Badge variant={previewConv.passed ? 'success' : 'destructive'}>{previewConv.letter} (Mutu {previewConv.point.toFixed(1)})</Badge></span>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Catatan Mengulang (isi jika ini nilai perbaikan/mengulang)</Label>
            <Input value={retakeNote} onChange={(e) => setRetakeNote(e.target.value)} placeholder="mis. Perbaikan di Semester Pendek" />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGradeCourse(null)}>Batal</Button>
            <Button type="submit">Simpan Nilai</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

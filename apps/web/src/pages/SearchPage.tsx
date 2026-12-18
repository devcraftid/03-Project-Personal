import type { SyncableEntityType } from '@mylife/shared';
import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/dexie';
import { formatDateTime } from '@/lib/utils';

const MODULE_MAP: { type: SyncableEntityType; label: string; route: string }[] = [
  { type: 'tasks', label: 'Tugas', route: '/tasks' },
  { type: 'calendarEvents', label: 'Kalender', route: '/calendar' },
  { type: 'notes', label: 'Catatan', route: '/notes' },
  { type: 'reminders', label: 'Pengingat', route: '/reminders' },
  { type: 'projects', label: 'Proyek', route: '/projects' },
  { type: 'goals', label: 'Target', route: '/goals' },
  { type: 'habits', label: 'Kebiasaan', route: '/goals' },
  { type: 'financeAccounts', label: 'Akun Keuangan', route: '/finance' },
  { type: 'financeTransactions', label: 'Transaksi', route: '/finance' },
  { type: 'documents', label: 'Dokumen', route: '/documents' },
  { type: 'waitingItems', label: 'Daftar Tunggu', route: '/waiting' },
  { type: 'followUps', label: 'Tindak Lanjut', route: '/follow-ups' },
  { type: 'courses', label: 'Mata Kuliah', route: '/academic/courses' },
  { type: 'courseSchedules', label: 'Jadwal Kuliah', route: '/academic/schedule' },
  { type: 'academicAssignments', label: 'Tugas Kuliah', route: '/academic/assignments' },
  { type: 'academicExams', label: 'Ujian & Kuis', route: '/academic/exams' },
  { type: 'academicAgendas', label: 'Kalender Akademik', route: '/academic/schedule' },
  { type: 'academicEnrollments', label: 'KRS & KHS', route: '/academic/krs-khs' },
  { type: 'academicAdvisings', label: 'Bimbingan Akademik', route: '/academic/advising' },
  { type: 'thesisRecords', label: 'Skripsi / Tugas Akhir', route: '/academic/thesis' },
  { type: 'scholarshipsAchievements', label: 'Beasiswa & Prestasi', route: '/academic/scholarships' },
  { type: 'academicMaterials', label: 'Materi & Referensi', route: '/academic/materials' },
  { type: 'academicAdminRecords', label: 'Administrasi & Kelulusan', route: '/academic/administration' },
  { type: 'financeSavingsAssets', label: 'Tabungan & Aset', route: '/finance?tab=tabungan' },
  { type: 'financeDebts', label: 'Utang & Pinjaman', route: '/finance?tab=utang' },
  { type: 'financeBusinessRecords', label: 'Modal & Bisnis', route: '/finance?tab=bisnis' },
];

export function SearchPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [items, setItems] = useState<
    Array<{ id: string; type: string; label: string; route: string; title: string; body: string; updatedAt: string; isArchived: boolean }>
  >([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      const collected: typeof items = [];
      for (const m of MODULE_MAP) {
        const rows = await db.getEntityTable(m.type).where('userId').equals(user.id).toArray();
        for (const r of rows) {
          if (r.deletedAt) continue;
          collected.push({
            id: r.id,
            type: m.type,
            label: m.label,
            route: r.isArchived ? '/archive' : m.route,
            title: String(
              r.title || r.name || r.fullName || r.courseName || r.topic || r.category || `Semester ${r.semester || ''}` || 'Item',
            ),
            body: String(
              r.courseName || r.description || r.content || r.notes || r.studyNotes || r.waitingFor || r.contactName || '',
            ),
            updatedAt: r.updatedAt,
            isArchived: Boolean(r.isArchived),
          });
        }
      }
      collected.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      if (active) setItems(collected);
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (moduleFilter !== 'all' && item.type !== moduleFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.body} ${item.label}`.toLowerCase().includes(q);
    });
  }, [items, query, moduleFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pencarian Global</h1>
        <p className="text-sm text-muted-foreground">Pencarian teks instan di seluruh data offline dan tersinkronisasi Anda.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Cari apa saja..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Modul</option>
          {MODULE_MAP.map((m) => (
            <option key={m.type} value={m.type}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Tidak ada data yang cocok ditemukan.
            </CardContent>
          </Card>
        ) : (
          filtered.slice(0, 60).map((item) => (
            <Link key={`${item.type}-${item.id}`} to={item.route} className="block">
              <Card className="hover:border-primary/50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm swipe-x">{item.title}</p>
                    {item.body && <p className="text-xs text-muted-foreground swipe-x mt-0.5">{item.body}</p>}
                    <p className="text-[11px] text-muted-foreground mt-1">{formatDateTime(item.updatedAt)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.isArchived && <Badge variant="warning">Diarsipkan</Badge>}
                    <Badge variant="secondary">{item.label}</Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

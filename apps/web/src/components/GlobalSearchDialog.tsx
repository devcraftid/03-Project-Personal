import type { SyncableEntityType } from '@mylife/shared';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/dexie';

const ENTITY_META: Partial<Record<SyncableEntityType, { route: string; label: string }>> = {
  tasks: { route: '/tasks', label: 'Tugas' },
  calendarEvents: { route: '/calendar', label: 'Kalender' },
  notes: { route: '/notes', label: 'Catatan' },
  reminders: { route: '/reminders', label: 'Pengingat' },
  projects: { route: '/projects', label: 'Proyek' },
  goals: { route: '/goals', label: 'Target' },
  habits: { route: '/goals', label: 'Kebiasaan' },
  financeAccounts: { route: '/finance', label: 'Akun Keuangan' },
  financeTransactions: { route: '/finance', label: 'Transaksi' },
  financeBudgets: { route: '/finance', label: 'Anggaran' },
  documents: { route: '/documents', label: 'Dokumen' },
  waitingItems: { route: '/waiting', label: 'Daftar Tunggu' },
  followUps: { route: '/follow-ups', label: 'Tindak Lanjut' },
  studentProfiles: { route: '/academic/profile', label: 'Profil Mahasiswa' },
  courses: { route: '/academic/courses', label: 'Mata Kuliah' },
  courseSchedules: { route: '/academic/schedule', label: 'Jadwal Kuliah' },
  academicAssignments: { route: '/academic/assignments', label: 'Tugas Kuliah' },
  academicExams: { route: '/academic/exams', label: 'Ujian & Kuis' },
  academicAgendas: { route: '/academic/schedule', label: 'Kalender Akademik' },
  academicEnrollments: { route: '/academic/krs-khs', label: 'KRS & KHS' },
  academicAdvisings: { route: '/academic/advising', label: 'Bimbingan Akademik' },
  thesisRecords: { route: '/academic/folders', label: 'Folder/Dokumen' },
  scholarshipsAchievements: { route: '/academic/scholarships', label: 'Beasiswa & Prestasi' },
  academicMaterials: { route: '/academic/materials', label: 'Materi & Referensi' },
  academicAdminRecords: { route: '/academic/administration', label: 'Administrasi & Kelulusan' },
  financeSavingsAssets: { route: '/finance?tab=tabungan', label: 'Tabungan & Aset' },
  financeDebts: { route: '/finance?tab=utang', label: 'Utang & Pinjaman' },
  financeBusinessRecords: { route: '/finance?tab=bisnis', label: 'Modal & Bisnis' },
};

interface SearchHit {
  entityType: SyncableEntityType;
  label: string;
  id: string;
  title: string;
  subtitle: string;
  isArchived: boolean;
  route: string;
}

export function GlobalSearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [allRecords, setAllRecords] = useState<SearchHit[]>([]);

  useEffect(() => {
    if (!open || !user) return;
    let active = true;
    const load = async () => {
      const types = Object.keys(ENTITY_META) as SyncableEntityType[];
      const collected: SearchHit[] = [];
      for (const entityType of types) {
        const meta = ENTITY_META[entityType]!;
        const rows = await db.getEntityTable(entityType).where('userId').equals(user.id).toArray();
        for (const row of rows) {
          if (row.deletedAt) continue;
          const title = String(
            row.title || row.name || row.fullName || row.courseName || row.topic || row.category || `Semester ${row.semester || ''}` || 'Tanpa Judul',
          );
          const subtitle = String(
            row.courseName || row.description || row.notes || row.studyNotes || row.content || row.waitingFor || row.contactName || row.category || '',
          ).slice(0, 100);
          collected.push({
            entityType,
            label: meta.label,
            id: row.id,
            title,
            subtitle,
            isArchived: Boolean(row.isArchived),
            route: row.isArchived ? '/archive' : meta.route,
          });
        }
      }
      if (active) setAllRecords(collected);
    };
    void load();
    return () => {
      active = false;
    };
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allRecords.slice(0, 12);
    return allRecords
      .filter((r) => `${r.title} ${r.subtitle} ${r.label}`.toLowerCase().includes(q))
      .slice(0, 30);
  }, [allRecords, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl rounded-2xl border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tugas, catatan, acara, proyek, keuangan, dokumen..."
            className="border-0 shadow-none focus-visible:ring-0 px-1"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-accent"
            aria-label="Tutup pencarian"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Tidak ada data yang cocok (offline maupun online).
            </p>
          ) : (
            filtered.map((hit) => (
              <button
                key={`${hit.entityType}-${hit.id}`}
                type="button"
                onClick={() => {
                  navigate(hit.route);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-accent transition-colors"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{hit.title}</p>
                  {hit.subtitle && <p className="truncate text-xs text-muted-foreground">{hit.subtitle}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {hit.isArchived && <Badge variant="warning">Diarsipkan</Badge>}
                  <Badge variant="secondary">{hit.label}</Badge>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

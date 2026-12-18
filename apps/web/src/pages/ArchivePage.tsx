import { ArchiveRestore, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useArchivedEntities, useEntityActions } from '@/hooks/useEntities';
import { formatDateTime } from '@/lib/utils';

export function ArchivePage() {
  const archived = useArchivedEntities();
  const { setArchived, remove } = useEntityActions();

  const entityLabels: Record<string, string> = {
    tasks: 'Tugas',
    calendarEvents: 'Kalender',
    notes: 'Catatan',
    reminders: 'Pengingat',
    projects: 'Proyek',
    goals: 'Target',
    habits: 'Kebiasaan',
    financeAccounts: 'Akun Keuangan',
    financeTransactions: 'Transaksi',
    financeBudgets: 'Anggaran',
    documents: 'Dokumen',
    waitingItems: 'Daftar Tunggu',
    followUps: 'Tindak Lanjut',
    courses: 'Mata Kuliah',
    courseSchedules: 'Jadwal Kuliah',
    academicAssignments: 'Tugas Kuliah',
    academicExams: 'Ujian & Kuis',
    academicAgendas: 'Kalender Akademik',
    academicEnrollments: 'KRS & KHS',
    academicAdvisings: 'Bimbingan Akademik',
    thesisRecords: 'Skripsi / Tugas Akhir',
    scholarshipsAchievements: 'Beasiswa & Prestasi',
    academicMaterials: 'Materi & Referensi',
    academicAdminRecords: 'Administrasi & Kelulusan',
    financeSavingsAssets: 'Tabungan & Aset',
    financeDebts: 'Utang & Pinjaman',
    financeBusinessRecords: 'Modal & Bisnis',
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Arsip</h1>
        <p className="text-sm text-muted-foreground">Pulihkan item yang diarsipkan atau hapus secara permanen.</p>
      </div>

      {archived.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Arsip Anda masih kosong.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {archived.map((item) => (
            <Card key={`${item.entityType}-${item.id}`}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm swipe-x">{item.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">{entityLabels[item.entityType] || item.entityType}</Badge>
                    <span className="text-xs text-muted-foreground">Diperbarui {formatDateTime(item.updatedAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setArchived(item.entityType, item.record as any, false)}
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" /> Pulihkan
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => void remove(item.entityType, item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

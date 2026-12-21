import { SYNCABLE_ENTITY_TYPES, type SyncableEntityType } from '@mylife/shared';
import { Download, FileSpreadsheet, ShieldCheck, Upload } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useSync } from '@/contexts/SyncContext';
import { db } from '@/db/dexie';
import { backupApi } from '@/lib/api';

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
}

function downloadFile(content: string, fileName: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function BackupPage() {
  const { user } = useAuth();
  const { triggerSync } = useSync();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const exportFullJson = async () => {
    if (!user) return;
    setBusy(true);
    setStatus(null);
    try {
      if (navigator.onLine) {
        const bundle = await backupApi.exportJson();
        downloadFile(
          JSON.stringify(bundle, null, 2),
          `mylife-backup-${new Date().toISOString().slice(0, 10)}.json`,
          'application/json',
        );
        setStatus('Cadangan penuh server berhasil diekspor dengan checksum SHA-256.');
      } else {
        const data: Record<string, unknown[]> = {};
        for (const t of SYNCABLE_ENTITY_TYPES) {
          data[t] = await db.getEntityTable(t).where('userId').equals(user.id).toArray();
        }
        downloadFile(
          JSON.stringify(
            {
              version: 1,
              app: 'MyLife',
              exportedAt: new Date().toISOString(),
              user: { email: user.email, name: user.name, currency: user.currency, timezone: user.timezone },
              data,
            },
            null,
            2,
          ),
          `mylife-offline-backup-${new Date().toISOString().slice(0, 10)}.json`,
          'application/json',
        );
        setStatus('Cadangan offline IndexedDB berhasil diekspor.');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Ekspor gagal');
    } finally {
      setBusy(false);
    }
  };

  const exportCsvModule = async (entityType: SyncableEntityType) => {
    if (!user) return;
    const rows = (await db.getEntityTable(entityType).where('userId').equals(user.id).toArray()).filter(
      (r) => !r.deletedAt,
    );
    if (rows.length === 0) {
      setStatus(`Tidak ada data di ${entityType} untuk diekspor.`);
      return;
    }
    downloadFile(toCsv(rows), `mylife-${entityType}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
    setStatus(`Berhasil mengekspor ${rows.length} baris ${entityType} ke CSV.`);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setBusy(true);
    setStatus(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.version !== 1 || !parsed.data) {
        throw new Error('Format JSON cadangan MyLife tidak valid');
      }
      if (navigator.onLine) {
        const res = await backupApi.restoreJson({
          version: 1,
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          data: parsed.data,
        });
        await triggerSync(true);
        setStatus(`Berhasil memulihkan ${res.restoredCount} data ke akun Anda dan disinkronkan secara lokal.`);
      } else {
        throw new Error('Hubungkan ke internet untuk memulihkan cadangan penuh dengan aman.');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Pemulihan gagal');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ekspor & Cadangan Data</h1>
        <p className="text-sm text-muted-foreground">Unduh cadangan JSON portabel, pulihkan data, atau ekspor spreadsheet.</p>
      </div>

      {status && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">{status}</div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Cadangan Akun Penuh (JSON)
            </CardTitle>
            <CardDescription>
              Mencakup seluruh 14 modul beserta relasi, tag, dan checksum SHA-256. Berfungsi online maupun offline.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={() => void exportFullJson()} disabled={busy}>
              <Download className="h-4 w-4" /> Ekspor Cadangan Penuh
            </Button>
            <label className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium cursor-pointer hover:bg-accent">
              <Upload className="h-4 w-4" /> Pulihkan dari JSON
              <input type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-500" /> Ekspor Modul CSV
            </CardTitle>
            <CardDescription>Ekspor tabel individual untuk Excel, Google Sheets, atau pemeriksaan keuangan.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(
              [
                ['tasks', 'CSV Tugas'],
                ['financeTransactions', 'CSV Transaksi'],
                ['notes', 'CSV Catatan'],
                ['calendarEvents', 'CSV Kalender'],
                ['goals', 'CSV Target'],
                ['waitingItems', 'CSV Daftar Tunggu'],
                ['followUps', 'CSV Tindak Lanjut'],
              ] as const
            ).map(([type, label]) => (
              <Button key={type} variant="outline" size="sm" onClick={() => void exportCsvModule(type)}>
                {label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

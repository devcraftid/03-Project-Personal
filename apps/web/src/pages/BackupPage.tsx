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
        setStatus('Full server backup exported with SHA-256 checksum.');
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
        setStatus('Offline IndexedDB backup exported.');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed');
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
      setStatus(`No records in ${entityType} to export.`);
      return;
    }
    downloadFile(toCsv(rows), `mylife-${entityType}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
    setStatus(`Exported ${rows.length} ${entityType} rows to CSV.`);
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
        throw new Error('Invalid MyLife backup JSON format');
      }
      if (navigator.onLine) {
        const res = await backupApi.restoreJson({
          version: 1,
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          data: parsed.data,
        });
        await triggerSync(true);
        setStatus(`Restored ${res.restoredCount} records to your account and synced locally.`);
      } else {
        throw new Error('Connect to the internet to restore a full backup securely.');
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Data Export & Backup</h1>
        <p className="text-sm text-muted-foreground">Download portable JSON backups, restore data, or export spreadsheets.</p>
      </div>

      {status && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">{status}</div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Full Account Backup (JSON)
            </CardTitle>
            <CardDescription>
              Includes all 14 modules with relationships, tags, and SHA-256 checksum. Works online and offline.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={() => void exportFullJson()} disabled={busy}>
              <Download className="h-4 w-4" /> Export Full Backup
            </Button>
            <label className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium cursor-pointer hover:bg-accent">
              <Upload className="h-4 w-4" /> Restore from JSON
              <input type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-500" /> CSV Module Exports
            </CardTitle>
            <CardDescription>Export individual tables for Excel, Google Sheets, or accounting review.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(
              [
                ['tasks', 'Tasks CSV'],
                ['financeTransactions', 'Transactions CSV'],
                ['notes', 'Notes CSV'],
                ['calendarEvents', 'Calendar CSV'],
                ['goals', 'Goals CSV'],
                ['waitingItems', 'Waiting List CSV'],
                ['followUps', 'Follow Ups CSV'],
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

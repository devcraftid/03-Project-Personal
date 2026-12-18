import type { ThemeMode } from '@mylife/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, BellRing, RefreshCw, Save, Shield, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useSync } from '@/contexts/SyncContext';
import { useTheme } from '@/contexts/ThemeContext';
import { db } from '@/db/dexie';
import { authApi, setStoredAuth } from '@/lib/api';
import {
  isSoundEnabled,
  playNotificationSound,
  requestMobileNotificationPermission,
  setSoundEnabled,
  showMobileNotification,
} from '@/lib/notifications';
import { formatDateTime } from '@/lib/utils';
import { resolveSyncConflict } from '@/sync/syncEngine';

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { isOnline, isSyncing, pendingCount, lastSyncedAt, lastError, triggerSync } = useSync();

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'IDR');
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Jakarta');
  const [soundOn, setSoundOn] = useState<boolean>(() =>
    user?.settings?.soundEnabled !== undefined ? user.settings.soundEnabled : isSoundEnabled(),
  );
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );
  const [msg, setMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const queueItems =
    useLiveQuery(
      async () => (user ? db.syncQueue.where('userId').equals(user.id).toArray() : []),
      [user?.id],
      [],
    ) ?? [];

  const conflicts =
    useLiveQuery(
      async () => (user ? db.syncConflicts.where('userId').equals(user.id).toArray() : []),
      [user?.id],
      [],
    ) ?? [];

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSoundEnabled(soundOn);
    await updateProfile({
      name,
      currency,
      timezone,
      theme,
      settings: {
        ...(user?.settings ?? {}),
        soundEnabled: soundOn,
      },
    });
    setMsg('Preferensi profil & suara notifikasi tersimpan.');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword });
      if (user) {
        setStoredAuth(res.accessToken, res.refreshToken, user);
      }
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Kata sandi diperbarui dan sesi lama dicabut.');
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : 'Gagal mengubah kata sandi');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan & Sinkronisasi</h1>
        <p className="text-sm text-muted-foreground">Kelola profil, tema, keamanan, dan antrean sinkronisasi offline Anda.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profil & Preferensi</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Nama</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Mata Uang</Label>
                  <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="IDR">IDR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="SGD">SGD</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Tema</Label>
                  <Select
                    value={theme}
                    onChange={(e) => {
                      const next = e.target.value as ThemeMode;
                      setTheme(next);
                    }}
                  >
                    <option value="system">Ikuti Sistem</option>
                    <option value="light">Terang</option>
                    <option value="dark">Gelap</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Zona Waktu</Label>
                <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              </div>
              <div className="rounded-xl border p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Volume2 className="h-4 w-4 text-primary" /> Suara & Notifikasi HP
                  </div>
                  <Badge variant={notifStatus === 'granted' ? 'success' : 'secondary'}>
                    {notifStatus === 'granted' ? 'Izin Aktif' : notifStatus}
                  </Badge>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={soundOn}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSoundOn(next);
                      setSoundEnabled(next);
                      if (next) void playNotificationSound();
                    }}
                  />
                  Putar suara chime saat pengingat muncul
                </label>
                <div className="flex flex-wrap gap-2">
                  {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await requestMobileNotificationPermission();
                        setNotifStatus(res);
                      }}
                    >
                      <BellRing className="h-3.5 w-3.5" /> Izinkan Notifikasi HP
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void showMobileNotification({
                        title: 'MyLife: Tes Notifikasi',
                        body: 'Suara dan notifikasi HP siap digunakan!',
                        tag: 'mylife-settings-test',
                        playSound: soundOn,
                      })
                    }
                  >
                    Tes Suara & Notifikasi
                  </Button>
                </div>
              </div>
              {msg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{msg}</p>}
              <Button type="submit">
                <Save className="h-4 w-4" /> Simpan Preferensi
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" /> Keamanan & Kata Sandi
            </CardTitle>
            <CardDescription>Mengubah kata sandi akan mengeluarkan semua sesi aktif lainnya.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Kata Sandi Saat Ini</Label>
                <Input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Kata Sandi Baru (min. 8 karakter)</Label>
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              {pwMsg && <p className="text-xs text-primary">{pwMsg}</p>}
              <Button type="submit" variant="outline">
                Perbarui Kata Sandi
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Sync Engine Inspector */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Inspektor Sinkronisasi Offline</CardTitle>
            <CardDescription>
              Status: {isOnline ? 'Online' : 'Offline'} • Antrean perubahan: {pendingCount} • Terakhir sinkron:{' '}
              {lastSyncedAt ? formatDateTime(lastSyncedAt) : 'Belum pernah'}
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => void triggerSync(true)} disabled={isSyncing}>
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} /> Sinkronkan Sekarang
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {lastError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Kesalahan sinkronisasi terakhir: {lastError}
            </div>
          )}

          {conflicts.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-1.5 text-amber-500">
                <AlertTriangle className="h-4 w-4" /> Konflik Sinkronisasi ({conflicts.length})
              </h4>
              {conflicts.map((c) => (
                <div key={c.id} className="rounded-xl border border-amber-500/40 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {c.entityType} • {c.entityId}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => user && void resolveSyncConflict(user.id, c.id, 'server')}
                      >
                        Gunakan Server
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => user && void resolveSyncConflict(user.id, c.id, 'local')}
                      >
                        Gunakan Lokal
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Antrean Sinkronisasi ({queueItems.length})
            </h4>
            {queueItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">Semua perubahan lokal telah tersinkronisasi dengan Neon PostgreSQL.</p>
            ) : (
              queueItems.map((q) => (
                <div key={q.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                  <span>
                    {q.operation.toUpperCase()} {q.entityType} ({q.entityId.slice(0, 8)}…)
                  </span>
                  <div className="flex items-center gap-2">
                    {q.lastError && <span className="text-destructive">{q.lastError}</span>}
                    <Badge variant={q.status === 'conflict' || q.status === 'failed' ? 'destructive' : 'secondary'}>
                      {q.status} (percobaan: {q.attempts})
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

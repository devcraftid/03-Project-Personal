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
import { authApi, getApiBaseUrl, setApiBaseUrl, setStoredAuth } from '@/lib/api';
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
  const [apiUrl, setApiUrl] = useState(() => getApiBaseUrl());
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
    setApiBaseUrl(apiUrl);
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
      setPwMsg('Password updated and old sessions revoked.');
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : 'Failed to change password');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Sync Engine</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, theme, security, and offline synchronization queue.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile & Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="IDR">IDR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="SGD">SGD</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Theme</Label>
                  <Select
                    value={theme}
                    onChange={(e) => {
                      const next = e.target.value as ThemeMode;
                      setTheme(next);
                    }}
                  >
                    <option value="system">System</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Timezone</Label>
                <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>URL Server Backend API (Mobile APK / Web)</Label>
                <Input
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="http://192.168.1.10:4000/api"
                />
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
                <Save className="h-4 w-4" /> Save Preferences
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" /> Security & Password
            </CardTitle>
            <CardDescription>Changing your password invalidates all other active sessions.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>New Password (min 8 characters)</Label>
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
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Sync Engine Inspector */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Offline Sync Engine Inspector</CardTitle>
            <CardDescription>
              Status: {isOnline ? 'Online' : 'Offline'} • Queued mutations: {pendingCount} • Last synced:{' '}
              {lastSyncedAt ? formatDateTime(lastSyncedAt) : 'Never'}
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => void triggerSync(true)} disabled={isSyncing}>
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} /> Sync Now
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {lastError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Last sync error: {lastError}
            </div>
          )}

          {conflicts.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-1.5 text-amber-500">
                <AlertTriangle className="h-4 w-4" /> Sync Conflicts ({conflicts.length})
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
                        Keep Server
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => user && void resolveSyncConflict(user.id, c.id, 'local')}
                      >
                        Keep Mine
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pending Sync Queue ({queueItems.length})
            </h4>
            {queueItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">All local changes are synchronized with PostgreSQL.</p>
            ) : (
              queueItems.map((q) => (
                <div key={q.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                  <span>
                    {q.operation.toUpperCase()} {q.entityType} ({q.entityId.slice(0, 8)}…)
                  </span>
                  <div className="flex items-center gap-2">
                    {q.lastError && <span className="text-destructive">{q.lastError}</span>}
                    <Badge variant={q.status === 'conflict' || q.status === 'failed' ? 'destructive' : 'secondary'}>
                      {q.status} (tries: {q.attempts})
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

import { useLiveQuery } from 'dexie-react-hooks';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { db } from '@/db/dexie';
import { initNotificationAudioUnlock, isSoundEnabled, showMobileNotification } from '@/lib/notifications';
import { localUpsert, runSync, type SyncRunSummary } from '@/sync/syncEngine';
import { useAuth } from './AuthContext';

interface DueReminderAlert {
  id: string;
  title: string;
  message: string;
  remindAt: string;
}

interface SyncContextValue {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  conflictCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  dueAlert: DueReminderAlert | null;
  dismissAlert: () => void;
  triggerSync: (forceRetry?: boolean) => Promise<SyncRunSummary | null>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncing, setIsSyncing] = useState(false);
  const [dueAlert, setDueAlert] = useState<DueReminderAlert | null>(null);

  const pendingCount =
    useLiveQuery(
      async () => (user ? db.syncQueue.where('userId').equals(user.id).count() : 0),
      [user?.id],
      0,
    ) ?? 0;

  const conflictCount =
    useLiveQuery(
      async () => (user ? db.syncConflicts.where('userId').equals(user.id).count() : 0),
      [user?.id],
      0,
    ) ?? 0;

  const syncMeta = useLiveQuery(
    async () => (user ? db.syncMeta.get(user.id) : undefined),
    [user?.id],
  );

  const triggerSync = useCallback(
    async (forceRetry = false) => {
      if (!user) return null;
      setIsSyncing(true);
      try {
        return await runSync(user.id, db, { forceRetry });
      } finally {
        setIsSyncing(false);
      }
    },
    [user],
  );

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (user) void triggerSync(true);
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, triggerSync]);

  // Initial sync, foreground/focus realtime sync & periodic sync
  useEffect(() => {
    if (!user) return;
    const syncNow = () => {
      if (navigator.onLine) {
        void triggerSync(false);
      }
    };
    syncNow();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', onVisibility);

    const intervalSec = user.settings?.autoSyncIntervalSec ?? 10;
    const timer = window.setInterval(syncNow, Math.max(10, intervalSec) * 1000);
    return () => {
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, [user, triggerSync]);

  // Real Reminder Notification Engine (checks every 15s)
  useEffect(() => {
    if (!user) return;
    initNotificationAudioUnlock();

    const checkReminders = async () => {
      const now = Date.now();
      const pending = await db.reminders
        .where('userId')
        .equals(user.id)
        .filter((r) => !r.deletedAt && !r.isArchived && (r.status === 'pending' || r.status === 'snoozed'))
        .toArray();

      for (const rem of pending) {
        const targetTime = rem.status === 'snoozed' && rem.snoozedUntil ? rem.snoozedUntil : rem.remindAt;
        if (Date.parse(targetTime) <= now) {
          await localUpsert(user.id, 'reminders', { ...rem, status: 'triggered' });
          setDueAlert({
            id: rem.id,
            title: rem.title,
            message: rem.message || 'Pengingat terjadwal telah tiba',
            remindAt: targetTime,
          });

          if (user.settings?.notificationsEnabled !== false) {
            const soundOn = user.settings?.soundEnabled !== false && isSoundEnabled();
            await showMobileNotification({
              title: `MyLife: ${rem.title}`,
              body: rem.message || 'Pengingat terjadwal telah tiba',
              tag: rem.id,
              url: '/reminders',
              playSound: soundOn,
            });
          }
          break;
        }
      }
    };

    void checkReminders();
    const timer = window.setInterval(() => void checkReminders(), 15_000);
    return () => window.clearInterval(timer);
  }, [user]);

  return (
    <SyncContext.Provider
      value={{
        isOnline,
        isSyncing,
        pendingCount,
        conflictCount,
        lastSyncedAt: syncMeta?.lastSyncedAt ?? null,
        lastError: syncMeta?.lastError ?? null,
        dueAlert,
        dismissAlert: () => setDueAlert(null),
        triggerSync,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used inside SyncProvider');
  return ctx;
}

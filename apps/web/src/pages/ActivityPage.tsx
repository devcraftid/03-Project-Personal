import type { ActivityLogEntity } from '@mylife/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { History } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/dexie';
import { activityApi } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

export function ActivityPage() {
  const { user } = useAuth();
  const [actionFilter, setActionFilter] = useState('all');
  const [serverLogs, setServerLogs] = useState<ActivityLogEntity[]>([]);

  const localLogs =
    useLiveQuery(async () => {
      if (!user) return [] as ActivityLogEntity[];
      return db.activityLogs.where('userId').equals(user.id).reverse().sortBy('createdAt');
    }, [user?.id], []) ?? [];

  useEffect(() => {
    if (!user || !navigator.onLine) return;
    activityApi
      .list(150)
      .then((res) => setServerLogs(res.items))
      .catch(() => {});
  }, [user]);

  const combined = useMemo(() => {
    const map = new Map<string, ActivityLogEntity>();
    for (const l of [...serverLogs, ...localLogs]) {
      map.set(l.id, l);
    }
    return [...map.values()]
      .filter((l) => actionFilter === 'all' || l.action === actionFilter)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 150);
  }, [localLogs, serverLogs, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Activity History</h1>
          <p className="text-sm text-muted-foreground">Complete audit log of creations, edits, archives, and backups.</p>
        </div>
        <Select className="w-44" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
          <option value="all">All Actions</option>
          <option value="create">Created</option>
          <option value="update">Updated</option>
          <option value="archive">Archived</option>
          <option value="restore">Restored</option>
          <option value="delete">Deleted</option>
          <option value="export">Exported</option>
          <option value="backup">Backup/Restore</option>
        </Select>
      </div>

      {combined.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No activity recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {combined.map((log) => (
            <Card key={log.id}>
              <CardContent className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <History className="h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{log.summary}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="outline">{log.entityType}</Badge>
                  <Badge variant="secondary">{log.action}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

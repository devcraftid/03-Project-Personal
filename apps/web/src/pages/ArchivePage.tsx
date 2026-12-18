import { ArchiveRestore, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useArchivedEntities, useEntityActions } from '@/hooks/useEntities';
import { formatDateTime } from '@/lib/utils';

export function ArchivePage() {
  const archived = useArchivedEntities();
  const { setArchived, remove } = useEntityActions();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Archive</h1>
        <p className="text-sm text-muted-foreground">Restore archived items or permanently delete them.</p>
      </div>

      {archived.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Your archive is empty.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {archived.map((item) => (
            <Card key={`${item.entityType}-${item.id}`}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{item.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">{item.entityType}</Badge>
                    <span className="text-xs text-muted-foreground">Updated {formatDateTime(item.updatedAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setArchived(item.entityType, item.record as any, false)}
                  >
                    <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => void remove(item.entityType, item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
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

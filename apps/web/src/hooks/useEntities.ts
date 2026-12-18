import type { EntityMap, SyncableEntityType } from '@mylife/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/db/dexie';
import { localDelete, localUpsert } from '@/sync/syncEngine';

export function useEntityList<K extends SyncableEntityType>(
  entityType: K,
  options: { includeArchived?: boolean } = {},
): EntityMap[K][] {
  const { user } = useAuth();
  const includeArchived = options.includeArchived ?? false;

  return (
    useLiveQuery(async () => {
      if (!user) return [] as EntityMap[K][];
      const rows = (await db
        .getEntityTable(entityType)
        .where('userId')
        .equals(user.id)
        .toArray()) as Array<EntityMap[K] & { isArchived?: boolean }>;

      return rows
        .filter((r) => !r.deletedAt && (includeArchived || !r.isArchived))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }, [user?.id, entityType, includeArchived], [] as EntityMap[K][]) ?? []
  );
}

export function useArchivedEntities() {
  const { user } = useAuth();
  return (
    useLiveQuery(async () => {
      if (!user) return [];
      const types: SyncableEntityType[] = [
        'projects',
        'goals',
        'habits',
        'tasks',
        'calendarEvents',
        'notes',
        'reminders',
        'financeAccounts',
        'financeTransactions',
        'financeBudgets',
        'documents',
        'waitingItems',
        'followUps',
        'courses',
        'courseSchedules',
        'academicAssignments',
        'academicExams',
        'academicAgendas',
        'academicEnrollments',
        'academicAdvisings',
        'thesisRecords',
        'scholarshipsAchievements',
        'academicMaterials',
        'academicAdminRecords',
        'financeSavingsAssets',
        'financeDebts',
        'financeBusinessRecords',
      ];
      const items: Array<{
        entityType: SyncableEntityType;
        id: string;
        title: string;
        updatedAt: string;
        record: Record<string, unknown>;
      }> = [];

      for (const entityType of types) {
        const rows = await db.getEntityTable(entityType).where('userId').equals(user.id).toArray();
        for (const r of rows) {
          if (!r.deletedAt && r.isArchived) {
            items.push({
              entityType,
              id: r.id,
              title: String(r.title || r.name || r.category || r.id),
              updatedAt: r.updatedAt,
              record: r,
            });
          }
        }
      }
      return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }, [user?.id], []) ?? []
  );
}

export function useEntityActions() {
  const { user } = useAuth();

  const save = async <K extends SyncableEntityType>(
    entityType: K,
    data: Partial<EntityMap[K]>,
  ) => {
    if (!user) throw new Error('Not authenticated');
    return localUpsert(user.id, entityType, data);
  };

  const remove = async <K extends SyncableEntityType>(entityType: K, id: string) => {
    if (!user) throw new Error('Not authenticated');
    return localDelete(user.id, entityType, id);
  };

  const setArchived = async <K extends SyncableEntityType>(
    entityType: K,
    record: EntityMap[K] & { isArchived?: boolean },
    isArchived: boolean,
  ) => {
    if (!user) throw new Error('Not authenticated');
    return localUpsert(user.id, entityType, { ...record, isArchived });
  };

  return { save, remove, setArchived };
}

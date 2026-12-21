import { PGlite } from '@electric-sql/pglite';
import { SYNCABLE_ENTITY_TYPES, type SyncableEntityType } from '@mylife/shared';
import { eq } from 'drizzle-orm';
import { getTableConfig, type PgTableWithColumns } from 'drizzle-orm/pg-core';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { getDb, MIGRATIONS_FOLDER } from '../db/index.js';
import * as schema from '../db/schema.js';
import { activityLogs, syncableTables, users } from '../db/schema.js';

export interface TableSchemaInfo {
  tableName: string;
  entityKey: string;
  rowCount: number;
  columns: Array<{
    name: string;
    dataType: string;
    notNull: boolean;
  }>;
}

export interface SqlExecuteResult {
  columns: string[];
  rows: Record<string, unknown>[];
  totalRows: number;
  truncated: boolean;
  durationMs: number;
}

const READONLY_PREFIXES = /^(SELECT|WITH|EXPLAIN|VALUES|SHOW)\b/i;

function stripLeadingComments(sql: string): string {
  let s = sql.trim();
  while (true) {
    if (s.startsWith('--')) {
      const nl = s.indexOf('\n');
      s = nl === -1 ? '' : s.slice(nl + 1).trim();
    } else if (s.startsWith('/*')) {
      const end = s.indexOf('*/');
      s = end === -1 ? '' : s.slice(end + 2).trim();
    } else {
      break;
    }
  }
  return s;
}

export function assertReadOnlySql(rawSql: string): string {
  const cleaned = stripLeadingComments(rawSql).replace(/;+\s*$/, '').trim();
  if (!cleaned) {
    throw Object.assign(new Error('SQL query cannot be empty.'), { status: 400 });
  }
  if (!READONLY_PREFIXES.test(cleaned)) {
    throw Object.assign(
      new Error('Only read-only SQL queries (SELECT, WITH, EXPLAIN, VALUES, SHOW) are permitted in the SQL Editor.'),
      { status: 400 },
    );
  }
  return cleaned;
}

export async function getUserSqlSchema(userId: string): Promise<TableSchemaInfo[]> {
  const db = getDb();
  const entries: Array<{ key: string; table: PgTableWithColumns<any> }> = [
    { key: 'users', table: users },
    ...SYNCABLE_ENTITY_TYPES.map((key) => ({
      key,
      table: syncableTables[key] as PgTableWithColumns<any>,
    })),
    { key: 'activityLogs', table: activityLogs },
  ];

  const counts = await Promise.all(
    entries.map(async ({ key, table }) => {
      const col = key === 'users' ? table.id : table.userId;
      const rows = await db.select({ id: table.id }).from(table).where(eq(col, userId));
      return rows.length;
    }),
  );

  return entries.map(({ key, table }, idx) => {
    const cfg = getTableConfig(table);
    return {
      tableName: cfg.name,
      entityKey: key,
      rowCount: counts[idx],
      columns: cfg.columns.map((c) => ({
        name: c.name,
        dataType: c.getSQLType(),
        notNull: c.notNull,
      })),
    };
  });
}

export async function executeIsolatedUserSql(userId: string, rawSql: string): Promise<SqlExecuteResult> {
  const sql = assertReadOnlySql(rawSql);
  const db = getDb();
  const start = performance.now();

  // Fetch ONLY the authenticated user's data from primary PostgreSQL / Neon DB
  const [userRows, activityRows, ...entityDatasets] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(activityLogs).where(eq(activityLogs.userId, userId)),
    ...SYNCABLE_ENTITY_TYPES.map((type) => {
      const table = syncableTables[type] as PgTableWithColumns<any>;
      return db.select().from(table).where(eq(table.userId, userId));
    }),
  ]);

  // Spin up isolated in-memory PostgreSQL sandbox containing only this user's rows
  const client = new PGlite();
  try {
    const sandboxDb = drizzlePglite(client, { schema });
    await migratePglite(sandboxDb, { migrationsFolder: MIGRATIONS_FOLDER });

    if (userRows.length > 0) {
      await sandboxDb.insert(users).values({
        ...userRows[0],
        passwordHash: '***REDACTED***',
      });
    }

    for (let i = 0; i < SYNCABLE_ENTITY_TYPES.length; i++) {
      const entityType = SYNCABLE_ENTITY_TYPES[i] as SyncableEntityType;
      const rows = entityDatasets[i] as Record<string, unknown>[];
      if (rows.length > 0) {
        const table = syncableTables[entityType] as PgTableWithColumns<any>;
        await sandboxDb.insert(table).values(rows as any);
      }
    }

    if (activityRows.length > 0) {
      await sandboxDb.insert(activityLogs).values(activityRows);
    }

    const result = await client.query<Record<string, unknown>>(sql);
    const allRows = result.rows ?? [];
    const columns =
      result.fields && result.fields.length > 0
        ? result.fields.map((f) => f.name)
        : allRows[0]
          ? Object.keys(allRows[0])
          : [];

    const truncated = allRows.length > 500;
    const rows = truncated ? allRows.slice(0, 500) : allRows;
    const durationMs = Math.round(performance.now() - start);

    return {
      columns,
      rows,
      totalRows: allRows.length,
      truncated,
      durationMs,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SQL execution failed';
    throw Object.assign(new Error(msg), { status: 400 });
  } finally {
    await client.close();
  }
}

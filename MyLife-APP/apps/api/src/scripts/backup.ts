import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYNCABLE_ENTITY_TYPES } from '@mylife/shared';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import { createDatabase } from '../db/index.js';
import { activityLogs, syncableTables, users } from '../db/schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runBackup() {
  const { db, driver, migrateDb, close } = createDatabase();
  await migrateDb();

  const backupsDir = path.resolve(__dirname, '../../backups');
  fs.mkdirSync(backupsDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFile = path.join(backupsDir, `mylife-db-backup-${timestamp}.json`);

  const dump: Record<string, unknown> = {
    version: 1,
    driver,
    createdAt: new Date().toISOString(),
    usersCount: 0,
    tables: {} as Record<string, unknown[]>,
  };

  const allUsers = await db.select({ id: users.id, email: users.email, name: users.name }).from(users);
  dump.usersCount = allUsers.length;
  (dump.tables as Record<string, unknown[]>).users = allUsers;
  (dump.tables as Record<string, unknown[]>).activityLogs = await db.select().from(activityLogs);

  for (const entityType of SYNCABLE_ENTITY_TYPES) {
    const table = syncableTables[entityType] as PgTableWithColumns<any>;
    (dump.tables as Record<string, unknown[]>)[entityType] = await db.select().from(table);
  }

  fs.writeFileSync(outFile, JSON.stringify(dump, null, 2), 'utf-8');
  console.log(`[MyLife Backup] Backup saved to ${outFile}`);
  await close();
}

runBackup().catch((err) => {
  console.error('[MyLife Backup] Failed:', err);
  process.exit(1);
});

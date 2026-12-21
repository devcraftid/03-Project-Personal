import { createDatabase } from './index.js';

async function main() {
  const { driver, migrateDb, close } = createDatabase();
  console.log(`[MyLife DB] Running PostgreSQL migrations using driver: ${driver}`);
  await migrateDb();
  console.log('[MyLife DB] Migrations applied successfully.');
  await close();
}

main().catch((err) => {
  console.error('[MyLife DB] Migration failed:', err);
  process.exit(1);
});

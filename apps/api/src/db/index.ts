import { neon } from '@neondatabase/serverless';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { migrate as migrateNeon } from 'drizzle-orm/neon-http/migrator';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from '../config/env.js';
import * as schema from './schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_FOLDER = path.resolve(__dirname, '../../drizzle');

export type AppDatabase = PgliteDatabase<typeof schema>;

export type DbDriver = 'neon' | 'postgres' | 'pglite';

let dbInstance: AppDatabase | null = null;
let driverKind: DbDriver = 'pglite';
let pgPool: pg.Pool | null = null;
let pgliteClient: PGlite | null = null;

export function createDatabase(databaseUrl = env.databaseUrl, pgliteDir = env.pgliteDataDir): {
  db: AppDatabase;
  driver: DbDriver;
  migrateDb: () => Promise<void>;
  close: () => Promise<void>;
} {
  if (databaseUrl && (databaseUrl.includes('neon.tech') || process.env.DB_DRIVER === 'neon')) {
    const sql = neon(databaseUrl);
    const db = drizzleNeon(sql, { schema }) as unknown as AppDatabase;
    return {
      db,
      driver: 'neon',
      migrateDb: async () => {
        await migrateNeon(db as unknown as Parameters<typeof migrateNeon>[0], {
          migrationsFolder: MIGRATIONS_FOLDER,
        });
      },
      close: async () => {},
    };
  }

  if (databaseUrl && !databaseUrl.startsWith('pglite://') && databaseUrl !== 'memory://') {
    const pool = new pg.Pool({ connectionString: databaseUrl });
    const db = drizzlePg(pool, { schema }) as unknown as AppDatabase;
    return {
      db,
      driver: 'postgres',
      migrateDb: async () => {
        await migratePg(db as unknown as Parameters<typeof migratePg>[0], {
          migrationsFolder: MIGRATIONS_FOLDER,
        });
      },
      close: async () => {
        await pool.end();
      },
    };
  }

  const targetDir = databaseUrl === 'memory://' ? undefined : pgliteDir;
  if (targetDir) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const client = targetDir ? new PGlite(targetDir) : new PGlite();
  const db = drizzlePglite(client, { schema });
  return {
    db,
    driver: 'pglite',
    migrateDb: async () => {
      await migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER });
    },
    close: async () => {
      await client.close();
    },
  };
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    const created = createDatabase();
    dbInstance = created.db;
    driverKind = created.driver;
  }
  return dbInstance;
}

export function setTestDb(db: AppDatabase, driver: DbDriver = 'pglite') {
  dbInstance = db;
  driverKind = driver;
}

export function getDbDriver(): DbDriver {
  return driverKind;
}

export async function initDatabase() {
  if (!dbInstance) {
    const created = createDatabase();
    dbInstance = created.db;
    driverKind = created.driver;
    await created.migrateDb();
    return created;
  }
  return null;
}

export async function closeDatabase() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
}

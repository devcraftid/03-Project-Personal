import { eq } from 'drizzle-orm';
import { createDatabase } from '../db/index.js';
import { users } from '../db/schema.js';
import { hashPassword } from '../utils/crypto.js';

function getArg(flag: string): string {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : '';
}

async function main() {
  const email = getArg('--email').trim().toLowerCase();
  const name = getArg('--name').trim() || 'MyLife User';
  const password = getArg('--password');
  const currency = getArg('--currency').trim() || 'IDR';
  const timezone = getArg('--timezone').trim() || 'Asia/Jakarta';

  if (!email || !password) {
    console.error('Usage: npm run user:create -- --email user@example.com --name "Name" --password "YourPassword"');
    process.exit(1);
  }

  const { db, driver, migrateDb, close } = createDatabase();
  await migrateDb();

  const passwordHash = hashPassword(password);
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (existing[0]) {
    await db
      .update(users)
      .set({ name, passwordHash, updatedAt: new Date().toISOString() })
      .where(eq(users.id, existing[0].id));
    console.log(`[MyLife User] Updated password & profile for ${email} (driver: ${driver})`);
  } else {
    await db.insert(users).values({
      email,
      name,
      passwordHash,
      currency,
      timezone,
      theme: 'system',
      settings: {
        notificationsEnabled: true,
        defaultReminderMinutes: 15,
        weekStartsOn: 1,
        compactMode: false,
        autoSyncIntervalSec: 30,
        conflictStrategy: 'ask',
      },
    });
    console.log(`[MyLife User] Created account ${email} (driver: ${driver})`);
  }

  await close();
}

main().catch((err) => {
  console.error('[MyLife User] Failed:', err);
  process.exit(1);
});

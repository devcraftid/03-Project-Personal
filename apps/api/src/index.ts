import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeDatabase, getDbDriver, initDatabase } from './db/index.js';

async function bootstrap() {
  await initDatabase();
  const app = createApp();

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[MyLife API] Listening on http://0.0.0.0:${env.port} (DB driver: ${getDbDriver()})`);
  });

  const shutdown = async () => {
    server.close();
    await closeDatabase();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[MyLife API] Failed to start:', err);
  process.exit(1);
});

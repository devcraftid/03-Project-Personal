import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

function getSecret(name: string, fallback: string): string {
  const val = process.env[name];
  if (!val && isProd) {
    throw new Error(`Missing required environment variable in production: ${name}`);
  }
  return val || fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || '',
  pgliteDataDir: process.env.PGLITE_DATA_DIR || path.resolve(__dirname, '../../data/pglite'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtAccessSecret: getSecret('JWT_ACCESS_SECRET', 'mylife-dev-access-secret-key-min-32-chars!!'),
  jwtRefreshSecret: getSecret('JWT_REFRESH_SECRET', 'mylife-dev-refresh-secret-key-min-32-chars!!'),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS || 30),
};

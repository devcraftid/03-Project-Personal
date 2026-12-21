# Backup Strategy & Production Deployment Guide

## 1. Security & Credential Isolation
- **Never** prefix `DATABASE_URL`, `JWT_ACCESS_SECRET`, or `JWT_REFRESH_SECRET` with `VITE_`.
- The frontend (`apps/web`) only knows `VITE_API_URL` and communicates solely over authenticated HTTPS REST/Sync endpoints.
- Every backend endpoint verifies the JWT Bearer token via `requireAuth`, validates payloads using `@mylife/shared` Zod schemas, enforces `user_id` ownership on records and foreign keys, and applies rate limiting (`express-rate-limit`).

## 2. Database Schema & Migrations (Neon PostgreSQL + Drizzle)
All 18 PostgreSQL tables, foreign keys, and composite indexes are defined in `apps/api/src/db/schema.ts` and versioned in `apps/api/drizzle/`.
- Generate new migrations after schema edits:
  ```bash
  npm run db:generate
  ```
- Apply migrations to Neon PostgreSQL:
  ```bash
  DATABASE_URL="postgresql://..." npm run db:migrate
  ```

## 3. Backup Strategy (3-Layer Defense)
1. **Neon Point-in-Time Recovery (PITR) & Branching**:
   - Enable Neon's built-in history retention (7–30 days) for instant point-in-time branch restores before any risky migration.
2. **Automated Scheduled Logical Backups (`pg_dump` / CLI Script)**:
   - Run `npm run backup:db` via cron / GitHub Actions / Render Cron Job to write timestamped JSON snapshots into `apps/api/backups/`, or run:
     ```bash
     pg_dump "$DATABASE_URL" --format=custom --file="mylife-$(date +%F).dump"
     ```
3. **User-Controlled Self-Service Export & Restore**:
   - Every user can export a portable JSON backup (with SHA-256 checksum) or CSV spreadsheets anytime from the **Export & Backup** page, even offline via IndexedDB, and restore from JSON via `POST /api/backup/restore`.

## 4. Production Deployment

### Backend API (`apps/api`)
Deploy to Render, Railway, Fly.io, or a Node.js VPS:
1. Build command:
   ```bash
   npm install && npm run build --workspace=packages/shared && npm run build --workspace=apps/api
   ```
2. Pre-deploy / Release command:
   ```bash
   npm run db:migrate
   ```
3. Start command:
   ```bash
   npm run start --workspace=apps/api
   ```
4. Set environment variables: `NODE_ENV=production`, `DATABASE_URL` (Neon pooled/direct URL), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN=https://your-frontend-domain.com`.

### Frontend PWA (`apps/web`)
Deploy to Vercel, Cloudflare Pages, or Netlify:
1. Build command:
   ```bash
   npm install && npm run build --workspace=packages/shared && npm run build --workspace=apps/web
   ```
2. Output directory: `apps/web/dist`
3. Environment variable: `VITE_API_URL=https://your-api-domain.com/api`
4. Configure SPA rewrite (`/* -> /index.html`) so client-side routes work on refresh and offline Service Worker navigation.

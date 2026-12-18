# MyLife – Personal Organizer & Life Management

An offline-first, multi-user **Personal Organizer & Life Management** Progressive Web App (PWA) built with React, TypeScript, Tailwind CSS, shadcn/ui, Dexie.js (IndexedDB), Node.js/Express API, Drizzle ORM, and Neon PostgreSQL.

## Architecture Overview

- **`packages/shared`**: Shared TypeScript domain types, Zod validation schemas, and sync conflict-resolution helpers.
- **`apps/api`**: Secure Node.js + Express REST & Sync API with Drizzle ORM, PostgreSQL migrations, `scrypt` password hashing, JWT + rotating refresh sessions, Zod validation, `helmet` security headers, rate limiting, and strict per-`user_id` isolation.
- **`apps/web`**: React + TypeScript + Tailwind CSS + shadcn/ui PWA with Service Worker (`vite-plugin-pwa`), IndexedDB (`Dexie.js`), and an offline-first Sync Engine (change queue, coalescing, exponential backoff retry, UUID v4 generation, tombstone deletes, and conflict resolution).

## Features Included (All Database-Backed)

1. **Authentication & Multi-User Isolation**: Registration, Login, rotating refresh tokens, password change, per-user isolation on all queries & foreign keys.
2. **Dashboard**: Live overview of open/overdue tasks, upcoming calendar events, active reminders, monthly finance net, active projects/goals, and quick-add actions.
3. **Tasks Management**: List & Kanban Board views, priorities, due dates, tags, project/goal linking, archive & delete.
4. **Calendar & Schedule**: Monthly calendar grid & daily agenda, recurrence, color coding, location, project linking.
5. **Notes & Memo**: Pinning, color accents, tags, project links, offline search.
6. **Reminders**: Scheduled alerts with Browser/PWA Notifications, snooze (+15m / +1h), repeat, and completion.
7. **Projects**: Status, deadlines, auto-calculated task progress, linked tasks & notes drawer.
8. **Goals & Habits**: Measurable goal targets + 7-day habit check-in grid with automatic streak calculation.
9. **Personal Finance**: Accounts (Bank/Cash/E-Wallet/Credit/Investment), Transactions with automatic account balance updates, Monthly Category Budgets.
10. **Documents**: Offline-capable file attachments (up to 3 MB), external URLs, tags, download/preview.
11. **Waiting List**: Track items waiting on people/vendors with one-click conversion to Follow Up.
12. **Follow Up**: Track outreach across Email/WhatsApp/Call/Meeting with `lastFollowedUpAt` logging.
13. **Archive**: Unified Archive & Restore center across all modules.
14. **Activity History**: Real audit timeline of creates, updates, archives, restores, deletes, and backups.
15. **Global Search**: `Ctrl+K` / `Cmd+K` quick palette and dedicated Search page working offline & online.
16. **Reports**: Task completion rate, distribution bars, expense category breakdown, goal & habit summaries.
17. **Settings & Sync Inspector**: Profile, dark/light/system theme, password change, live sync queue & conflict resolver.
18. **Data Export & Backup**: Full JSON export with SHA-256 checksum, JSON restore, and per-module CSV exports.

## Local Installation & Development

### 1. Prerequisites
- Node.js `>= 20`
- A **Neon PostgreSQL** database (or local PostgreSQL). For quick zero-config local development/testing without `DATABASE_URL`, the API automatically uses embedded PostgreSQL (`@electric-sql/pglite`) with the exact same Drizzle PostgreSQL schema & migrations.

### 2. Configure Environment
```bash
cp .env.example .env
```
Edit `.env` and set your **backend-only** variables (never put `DATABASE_URL` or JWT secrets in frontend `VITE_*` variables):
```env
DATABASE_URL=postgresql://user:password@ep-xxxx.us-east-2.aws.neon.tech/mylife?sslmode=require
JWT_ACCESS_SECRET=your-long-random-access-secret
JWT_REFRESH_SECRET=your-long-random-refresh-secret
CORS_ORIGIN=http://localhost:5173
```

### 3. Install Dependencies & Run Migrations
```bash
npm install
npm run build --workspace=packages/shared
npm run db:migrate
```

### 4. Start Development Servers
```bash
npm run dev
```
- Frontend PWA: `http://localhost:5173`
- Backend API: `http://localhost:4000` (health check: `GET /api/health`)

## Testing & Verification
```bash
npm run typecheck
npm test
npm run build
```

For production deployment and backup procedures, see [docs/BACKUP_AND_DEPLOYMENT.md](./docs/BACKUP_AND_DEPLOYMENT.md).

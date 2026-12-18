-- ============================================================================
-- MyLife – Personal Organizer & Life Management
-- Neon PostgreSQL Schema (Idempotent & Ready to Paste in Neon SQL Editor)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "name" text NOT NULL,
  "password_hash" text NOT NULL,
  "avatar_url" text,
  "timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "theme" text DEFAULT 'system' NOT NULL,
  "settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "token_hash" text NOT NULL,
  "user_agent" text DEFAULT '' NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "projects" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "name" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "color" text DEFAULT '#6366f1' NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "deadline" timestamp with time zone,
  "progress" integer DEFAULT 0 NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "goals" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid,
  "title" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "category" text DEFAULT 'Personal' NOT NULL,
  "target_value" double precision DEFAULT 100 NOT NULL,
  "current_value" double precision DEFAULT 0 NOT NULL,
  "unit" text DEFAULT '%' NOT NULL,
  "deadline" timestamp with time zone,
  "status" text DEFAULT 'active' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "habits" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "goal_id" uuid,
  "title" text NOT NULL,
  "frequency" text DEFAULT 'daily' NOT NULL,
  "target_count" integer DEFAULT 1 NOT NULL,
  "streak_current" integer DEFAULT 0 NOT NULL,
  "streak_best" integer DEFAULT 0 NOT NULL,
  "color" text DEFAULT '#10b981' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "habit_logs" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "habit_id" uuid NOT NULL,
  "log_date" text NOT NULL,
  "count" integer DEFAULT 1 NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "tasks" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid,
  "goal_id" uuid,
  "title" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "status" text DEFAULT 'todo' NOT NULL,
  "priority" text DEFAULT 'medium' NOT NULL,
  "due_date" timestamp with time zone,
  "completed_at" timestamp with time zone,
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "calendar_events" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "task_id" uuid,
  "project_id" uuid,
  "title" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "location" text DEFAULT '' NOT NULL,
  "start_at" timestamp with time zone NOT NULL,
  "end_at" timestamp with time zone NOT NULL,
  "all_day" boolean DEFAULT false NOT NULL,
  "category" text DEFAULT 'General' NOT NULL,
  "color" text DEFAULT '#3b82f6' NOT NULL,
  "recurrence" text DEFAULT 'none' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "notes" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid,
  "title" text NOT NULL,
  "content" text DEFAULT '' NOT NULL,
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_pinned" boolean DEFAULT false NOT NULL,
  "color" text DEFAULT 'default' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "reminders" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "entity_type" text DEFAULT 'general' NOT NULL,
  "entity_id" uuid,
  "title" text NOT NULL,
  "message" text DEFAULT '' NOT NULL,
  "remind_at" timestamp with time zone NOT NULL,
  "repeat" text DEFAULT 'none' NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "snoozed_until" timestamp with time zone,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "finance_accounts" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "name" text NOT NULL,
  "type" text DEFAULT 'bank' NOT NULL,
  "balance" double precision DEFAULT 0 NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "color" text DEFAULT '#0ea5e9' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "finance_transactions" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "account_id" uuid NOT NULL,
  "project_id" uuid,
  "type" text NOT NULL,
  "amount" double precision NOT NULL,
  "category" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "transaction_date" timestamp with time zone NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "finance_budgets" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "category" text NOT NULL,
  "month" text NOT NULL,
  "limit_amount" double precision NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "documents" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid,
  "title" text NOT NULL,
  "category" text DEFAULT 'General' NOT NULL,
  "file_name" text DEFAULT '' NOT NULL,
  "mime_type" text DEFAULT 'text/plain' NOT NULL,
  "file_size" integer DEFAULT 0 NOT NULL,
  "external_url" text,
  "content_data" text,
  "notes" text DEFAULT '' NOT NULL,
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "waiting_items" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid,
  "title" text NOT NULL,
  "waiting_for" text NOT NULL,
  "contact_info" text DEFAULT '' NOT NULL,
  "requested_at" timestamp with time zone NOT NULL,
  "expected_at" timestamp with time zone,
  "priority" text DEFAULT 'medium' NOT NULL,
  "status" text DEFAULT 'waiting' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "follow_ups" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL,
  "waiting_item_id" uuid,
  "project_id" uuid,
  "title" text NOT NULL,
  "contact_name" text NOT NULL,
  "channel" text DEFAULT 'email' NOT NULL,
  "due_at" timestamp with time zone NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "last_followed_up_at" timestamp with time zone,
  "is_archived" boolean DEFAULT false NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "activity_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text NOT NULL,
  "action" text NOT NULL,
  "summary" text NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sync_idempotency" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "idempotency_key" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" uuid NOT NULL,
  "result_status" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

-- Foreign Keys (idempotent)
DO $$ BEGIN
  ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "documents" ADD CONSTRAINT "documents_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "finance_budgets" ADD CONSTRAINT "finance_budgets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_waiting_item_id_waiting_items_id_fk" FOREIGN KEY ("waiting_item_id") REFERENCES "public"."waiting_items"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "follow_ups" ADD CONSTRAINT "follow_ups_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "goals" ADD CONSTRAINT "goals_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_habit_id_habits_id_fk" FOREIGN KEY ("habit_id") REFERENCES "public"."habits"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "habits" ADD CONSTRAINT "habits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "habits" ADD CONSTRAINT "habits_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "notes" ADD CONSTRAINT "notes_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "reminders" ADD CONSTRAINT "reminders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "sync_idempotency" ADD CONSTRAINT "sync_idempotency_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "tasks" ADD CONSTRAINT "tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "tasks" ADD CONSTRAINT "tasks_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "waiting_items" ADD CONSTRAINT "waiting_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "waiting_items" ADD CONSTRAINT "waiting_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS "activity_logs_user_created_idx" ON "activity_logs" USING btree ("user_id","created_at");
CREATE INDEX IF NOT EXISTS "activity_logs_user_entity_idx" ON "activity_logs" USING btree ("user_id","entity_type");
CREATE INDEX IF NOT EXISTS "calendar_events_user_updated_idx" ON "calendar_events" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "calendar_events_user_range_idx" ON "calendar_events" USING btree ("user_id","start_at","end_at");
CREATE INDEX IF NOT EXISTS "documents_user_updated_idx" ON "documents" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "finance_accounts_user_updated_idx" ON "finance_accounts" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "finance_budgets_user_month_idx" ON "finance_budgets" USING btree ("user_id","month");
CREATE INDEX IF NOT EXISTS "finance_tx_user_updated_idx" ON "finance_transactions" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "finance_tx_user_date_idx" ON "finance_transactions" USING btree ("user_id","transaction_date");
CREATE INDEX IF NOT EXISTS "finance_tx_account_idx" ON "finance_transactions" USING btree ("account_id");
CREATE INDEX IF NOT EXISTS "follow_ups_user_updated_idx" ON "follow_ups" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "goals_user_updated_idx" ON "goals" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "goals_project_idx" ON "goals" USING btree ("project_id");
CREATE INDEX IF NOT EXISTS "habit_logs_user_updated_idx" ON "habit_logs" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "habit_logs_habit_date_idx" ON "habit_logs" USING btree ("habit_id","log_date");
CREATE INDEX IF NOT EXISTS "habits_user_updated_idx" ON "habits" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "notes_user_updated_idx" ON "notes" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "notes_user_pinned_idx" ON "notes" USING btree ("user_id","is_pinned");
CREATE INDEX IF NOT EXISTS "projects_user_updated_idx" ON "projects" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "projects_user_status_idx" ON "projects" USING btree ("user_id","status","is_archived");
CREATE INDEX IF NOT EXISTS "reminders_user_updated_idx" ON "reminders" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "reminders_user_remind_at_idx" ON "reminders" USING btree ("user_id","status","remind_at");
CREATE INDEX IF NOT EXISTS "sessions_user_idx" ON "sessions" USING btree ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_idx" ON "sessions" USING btree ("token_hash");
CREATE UNIQUE INDEX IF NOT EXISTS "sync_idempotency_user_key_idx" ON "sync_idempotency" USING btree ("user_id","idempotency_key");
CREATE INDEX IF NOT EXISTS "tasks_user_updated_idx" ON "tasks" USING btree ("user_id","updated_at");
CREATE INDEX IF NOT EXISTS "tasks_user_status_due_idx" ON "tasks" USING btree ("user_id","status","due_date");
CREATE INDEX IF NOT EXISTS "tasks_project_idx" ON "tasks" USING btree ("project_id");
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique_idx" ON "users" USING btree ("email");
CREATE INDEX IF NOT EXISTS "waiting_items_user_updated_idx" ON "waiting_items" USING btree ("user_id","updated_at");

-- Quick verification query:
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

CREATE TABLE "finance_business_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"business_name" text DEFAULT 'Usaha Utama' NOT NULL,
	"entry_type" text DEFAULT 'omzet' NOT NULL,
	"title" text NOT NULL,
	"amount" double precision DEFAULT 0 NOT NULL,
	"record_date" timestamp with time zone NOT NULL,
	"category" text DEFAULT 'Umum' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "finance_debts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"debt_type" text DEFAULT 'utang' NOT NULL,
	"title" text NOT NULL,
	"counterparty" text DEFAULT '' NOT NULL,
	"principal_amount" double precision DEFAULT 0 NOT NULL,
	"paid_amount" double precision DEFAULT 0 NOT NULL,
	"interest_rate" double precision DEFAULT 0 NOT NULL,
	"installment_amount" double precision DEFAULT 0 NOT NULL,
	"due_date" timestamp with time zone,
	"status" text DEFAULT 'aktif' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"payment_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "finance_savings_assets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"entry_kind" text DEFAULT 'tabungan' NOT NULL,
	"name" text NOT NULL,
	"target_amount" double precision DEFAULT 0 NOT NULL,
	"current_amount" double precision DEFAULT 0 NOT NULL,
	"target_date" timestamp with time zone,
	"notes" text DEFAULT '' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "finance_business_records" ADD CONSTRAINT "finance_business_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_debts" ADD CONSTRAINT "finance_debts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_savings_assets" ADD CONSTRAINT "finance_savings_assets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "finance_business_records_user_updated_idx" ON "finance_business_records" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "finance_debts_user_updated_idx" ON "finance_debts" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "finance_savings_assets_user_updated_idx" ON "finance_savings_assets" USING btree ("user_id","updated_at");
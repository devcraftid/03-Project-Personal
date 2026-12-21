ALTER TABLE "course_schedules" ADD COLUMN "semester" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "course_schedules" ADD COLUMN "academic_year" text DEFAULT '' NOT NULL;
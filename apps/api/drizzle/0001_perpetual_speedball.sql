CREATE TABLE "academic_admin_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"record_kind" text DEFAULT 'ukt' NOT NULL,
	"title" text NOT NULL,
	"semester" integer DEFAULT 1 NOT NULL,
	"amount" double precision DEFAULT 0 NOT NULL,
	"due_date" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"status" text DEFAULT 'belum' NOT NULL,
	"letter_type" text DEFAULT 'aktif_kuliah' NOT NULL,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_advisings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"advisor_name" text NOT NULL,
	"advising_type" text DEFAULT 'pa' NOT NULL,
	"consult_date" timestamp with time zone NOT NULL,
	"consult_time" text DEFAULT '10:00' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"topic" text NOT NULL,
	"result_notes" text DEFAULT '' NOT NULL,
	"follow_up_action" text DEFAULT '' NOT NULL,
	"questions_checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"revision_notes" text DEFAULT '' NOT NULL,
	"next_schedule_at" timestamp with time zone,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'terjadwal' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_agendas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'lainnya' NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"all_day" boolean DEFAULT true NOT NULL,
	"color" text DEFAULT '#6366f1' NOT NULL,
	"semester" integer DEFAULT 1 NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"reminder_minutes" integer DEFAULT 60 NOT NULL,
	"calendar_event_id" uuid,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_assignments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid,
	"course_name" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"lecturer" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"assigned_date" timestamp with time zone NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'belum_dikerjakan' NOT NULL,
	"submission_link" text DEFAULT '' NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"work_notes" text DEFAULT '' NOT NULL,
	"submission_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"linked_task_id" uuid,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_enrollments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"semester" integer NOT NULL,
	"academic_year" text NOT NULL,
	"krs_status" text DEFAULT 'disetujui' NOT NULL,
	"krs_proof_file" jsonb,
	"khs_proof_file" jsonb,
	"ips" double precision DEFAULT 0 NOT NULL,
	"ipk" double precision DEFAULT 0 NOT NULL,
	"total_credits" integer DEFAULT 0 NOT NULL,
	"course_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_exams" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid,
	"course_name" text DEFAULT '' NOT NULL,
	"exam_type" text DEFAULT 'uts' NOT NULL,
	"title" text NOT NULL,
	"exam_date" timestamp with time zone NOT NULL,
	"start_time" text DEFAULT '08:00' NOT NULL,
	"end_time" text DEFAULT '10:00' NOT NULL,
	"room" text DEFAULT '' NOT NULL,
	"proctor" text DEFAULT '' NOT NULL,
	"topics" text DEFAULT '' NOT NULL,
	"prep_notes" text DEFAULT '' NOT NULL,
	"prep_checklist" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"study_notes" text DEFAULT '' NOT NULL,
	"blueprint_file" jsonb,
	"exam_card_file" jsonb,
	"score" double precision,
	"status" text DEFAULT 'terjadwal' NOT NULL,
	"calendar_event_id" uuid,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "academic_materials" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid,
	"course_name" text DEFAULT 'Umum' NOT NULL,
	"semester" integer DEFAULT 1 NOT NULL,
	"title" text NOT NULL,
	"material_type" text DEFAULT 'pdf' NOT NULL,
	"external_url" text DEFAULT '' NOT NULL,
	"file_data" text,
	"file_name" text DEFAULT '' NOT NULL,
	"mime_type" text DEFAULT '' NOT NULL,
	"file_size" integer DEFAULT 0 NOT NULL,
	"study_notes" text DEFAULT '' NOT NULL,
	"references_text" text DEFAULT '' NOT NULL,
	"is_bookmarked" boolean DEFAULT false NOT NULL,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "course_schedules" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid,
	"course_name" text NOT NULL,
	"lecturer" text DEFAULT '' NOT NULL,
	"day_of_week" integer DEFAULT 1 NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"room" text DEFAULT '' NOT NULL,
	"building" text DEFAULT '' NOT NULL,
	"online_link" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"schedule_type" text DEFAULT 'reguler' NOT NULL,
	"substitute_date" timestamp with time zone,
	"reminder_minutes" integer DEFAULT 15 NOT NULL,
	"calendar_event_id" uuid,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"code" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"credits" integer DEFAULT 3 NOT NULL,
	"lecturer" text DEFAULT '' NOT NULL,
	"class_name" text DEFAULT '' NOT NULL,
	"semester" integer DEFAULT 1 NOT NULL,
	"academic_year" text DEFAULT '2025/2026' NOT NULL,
	"room" text DEFAULT '' NOT NULL,
	"course_type" text DEFAULT 'wajib' NOT NULL,
	"status" text DEFAULT 'aktif' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"attachments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"scores" jsonb DEFAULT '{"task":0,"quiz":0,"practicum":0,"uts":0,"uas":0,"attendance":100}'::jsonb NOT NULL,
	"weights" jsonb DEFAULT '{"task":20,"quiz":10,"practicum":10,"uts":25,"uas":25,"attendance":10}'::jsonb NOT NULL,
	"final_score" double precision DEFAULT 0 NOT NULL,
	"letter_grade" text DEFAULT 'E' NOT NULL,
	"grade_point" double precision DEFAULT 0 NOT NULL,
	"is_passed" boolean DEFAULT false NOT NULL,
	"retake_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "scholarships_achievements" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"entry_kind" text DEFAULT 'beasiswa' NOT NULL,
	"title" text NOT NULL,
	"organizer" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'akademik' NOT NULL,
	"level" text DEFAULT 'Nasional' NOT NULL,
	"amount" double precision DEFAULT 0 NOT NULL,
	"deadline_or_date" timestamp with time zone NOT NULL,
	"registration_link" text DEFAULT '' NOT NULL,
	"requirements" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'terdaftar' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"certificate_file" jsonb,
	"documentation_file" jsonb,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"full_name" text NOT NULL,
	"nim" text DEFAULT '' NOT NULL,
	"student_email" text DEFAULT '' NOT NULL,
	"whatsapp" text DEFAULT '' NOT NULL,
	"university" text DEFAULT '' NOT NULL,
	"faculty" text DEFAULT '' NOT NULL,
	"study_program" text DEFAULT '' NOT NULL,
	"degree_level" text DEFAULT 'S1' NOT NULL,
	"entry_year" integer DEFAULT 2024 NOT NULL,
	"active_semester" integer DEFAULT 1 NOT NULL,
	"class_name" text DEFAULT '' NOT NULL,
	"student_status" text DEFAULT 'aktif' NOT NULL,
	"academic_advisor" text DEFAULT '' NOT NULL,
	"thesis_advisor" text DEFAULT '' NOT NULL,
	"target_graduation_year" integer DEFAULT 2028 NOT NULL,
	"target_credits" integer DEFAULT 144 NOT NULL,
	"photo_data" text,
	"student_card_data" text,
	"campus_contact" text DEFAULT '' NOT NULL,
	"change_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "thesis_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"background" text DEFAULT '' NOT NULL,
	"problem_identification" text DEFAULT '' NOT NULL,
	"problem_formulation" text DEFAULT '' NOT NULL,
	"scope_limitation" text DEFAULT '' NOT NULL,
	"research_objective" text DEFAULT '' NOT NULL,
	"research_benefit" text DEFAULT '' NOT NULL,
	"research_method" text DEFAULT '' NOT NULL,
	"research_object" text DEFAULT '' NOT NULL,
	"research_location" text DEFAULT '' NOT NULL,
	"advisor_1" text DEFAULT '' NOT NULL,
	"advisor_2" text DEFAULT '' NOT NULL,
	"overall_status" text DEFAULT 'persiapan' NOT NULL,
	"target_deadline" timestamp with time zone,
	"chapters" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seminar_proposal" jsonb DEFAULT '{"scheduledAt":null,"room":"","examiners":"","requirements":"","checklist":[],"status":"belum","resultNotes":"","revisions":""}'::jsonb NOT NULL,
	"defense" jsonb DEFAULT '{"scheduledAt":null,"room":"","examiners":"","requirements":"","checklist":[],"status":"belum","resultNotes":"","revisions":""}'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "academic_admin_records" ADD CONSTRAINT "academic_admin_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_advisings" ADD CONSTRAINT "academic_advisings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_agendas" ADD CONSTRAINT "academic_agendas_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_assignments" ADD CONSTRAINT "academic_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_assignments" ADD CONSTRAINT "academic_assignments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_enrollments" ADD CONSTRAINT "academic_enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_exams" ADD CONSTRAINT "academic_exams_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_exams" ADD CONSTRAINT "academic_exams_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_materials" ADD CONSTRAINT "academic_materials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_materials" ADD CONSTRAINT "academic_materials_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_schedules" ADD CONSTRAINT "course_schedules_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholarships_achievements" ADD CONSTRAINT "scholarships_achievements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thesis_records" ADD CONSTRAINT "thesis_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "academic_admin_records_user_updated_idx" ON "academic_admin_records" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_advisings_user_updated_idx" ON "academic_advisings" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_agendas_user_updated_idx" ON "academic_agendas" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_assignments_user_updated_idx" ON "academic_assignments" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_enrollments_user_updated_idx" ON "academic_enrollments" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_exams_user_updated_idx" ON "academic_exams" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "academic_materials_user_updated_idx" ON "academic_materials" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "course_schedules_user_updated_idx" ON "course_schedules" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "courses_user_updated_idx" ON "courses" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "courses_user_semester_idx" ON "courses" USING btree ("user_id","semester");--> statement-breakpoint
CREATE INDEX "scholarships_achievements_user_updated_idx" ON "scholarships_achievements" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "student_profiles_user_updated_idx" ON "student_profiles" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "thesis_records_user_updated_idx" ON "thesis_records" USING btree ("user_id","updated_at");
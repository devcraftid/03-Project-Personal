-- ============================================================================
-- INPUT DATA JADWAL KULIAH SEMESTER GENAP 2024/2025 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (04TPLM005)
-- Periode        : 3 Mar 2025 s/d 25 Jul 2025 (Ruang V.305)
-- ============================================================================
-- Petunjuk:
-- 1. Jalankan setelah skrip rekap transkrip (rekap_fadel_ripai_neon.sql).
-- 2. Jika akun lebih dari satu, tambahkan filter email pada SELECT users di bawah.
-- 3. Aman dijalankan ulang (ON CONFLICT DO UPDATE).
-- ============================================================================

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Ambil user pertama (atau filter dengan: WHERE email = 'email@anda.com')
  SELECT id INTO v_user_id FROM users ORDER BY created_at ASC LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User belum ditemukan di tabel users.';
  END IF;

  -- 1. LENGKAPI DATA DOSEN, KELAS (04TPLM005), & RUANG (V.305) PADA MATA KULIAH SEMESTER 4
  UPDATE courses SET lecturer = 'SRI MULYATI',      class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0203' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ZAINUDIN',         class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0162' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ROMI ANDRIANTO',   class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0223' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'MUHAMMAD ANIS',    class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0193' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ATANG SUSILA',     class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0172' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'DOLA IRWANTO',     class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0232' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'DEDE EKO SAPUTRO', class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0213' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'MUHAMAD ROSDIANA', class_name = '04TPLM005', room = 'V.305', semester = 4, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0182' AND deleted_at IS NULL;

  -- 2. JADWAL KULIAH SEMESTER GENAP 2024/2025 (8 JADWAL - KELAS 04TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000026', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0203' AND deleted_at IS NULL LIMIT 1), 'PEMROGRAMAN I',                      4, '2024/2025', 'SRI MULYATI',      1, '18:20', '20:00', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000027', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0162' AND deleted_at IS NULL LIMIT 1), 'DATA MINING',                        4, '2024/2025', 'ZAINUDIN',         1, '20:00', '21:40', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000028', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0223' AND deleted_at IS NULL LIMIT 1), 'CLOUD COMPUTING',                    4, '2024/2025', 'ROMI ANDRIANTO',   2, '18:20', '20:00', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000029', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0193' AND deleted_at IS NULL LIMIT 1), 'BASIS DATA I',                       4, '2024/2025', 'MUHAMMAD ANIS',    2, '20:00', '21:40', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000030', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0172' AND deleted_at IS NULL LIMIT 1), 'TEORI BAHASA DAN AUTOMATA',          4, '2024/2025', 'ATANG SUSILA',     3, '20:00', '21:40', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000031', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0232' AND deleted_at IS NULL LIMIT 1), 'ANALISA DAN PERANCANGAN SISTEM',     4, '2024/2025', 'DOLA IRWANTO',     4, '18:20', '20:00', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000032', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0213' AND deleted_at IS NULL LIMIT 1), 'METODE NUMERIK',                     4, '2024/2025', 'DEDE EKO SAPUTRO', 5, '18:20', '20:00', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000033', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0182' AND deleted_at IS NULL LIMIT 1), 'INTERAKSI MANUSIA DENGAN KOMPUTER',  4, '2024/2025', 'MUHAMAD ROSDIANA', 5, '20:00', '21:40', 'V.305', 'Gedung Viktor UNPAM', 'Kelas 04TPLM005 • Sem Genap 2024/2025 (3 Mar 2025 - 25 Jul 2025)', 'reguler', 15)
  ON CONFLICT (id) DO UPDATE SET
    course_id = EXCLUDED.course_id,
    course_name = EXCLUDED.course_name,
    semester = EXCLUDED.semester,
    academic_year = EXCLUDED.academic_year,
    lecturer = EXCLUDED.lecturer,
    day_of_week = EXCLUDED.day_of_week,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    room = EXCLUDED.room,
    notes = EXCLUDED.notes,
    updated_at = now();

  -- 3. KALENDER AKADEMIK (PERIODE GENAP 2024/2025)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000007', v_user_id, 'Awal Perkuliahan Semester Genap 2024/2025', 'awal_semester', '2025-03-03T08:00:00+07:00', '2025-03-03T17:00:00+07:00', true, '#10b981', 4, 'Periode 1 Kelas 04TPLM005'),
    ('55555555-5555-4555-8555-000000000008', v_user_id, 'Akhir Perkuliahan Semester Genap 2024/2025', 'akhir_semester', '2025-07-25T08:00:00+07:00', '2025-07-25T17:00:00+07:00', true, '#6366f1', 4, 'Akhir Periode 1 Kelas 04TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 4. PERBARUI REKAP KRS & KHS SEMESTER 4 AGAR DOSEN & KELAS 04TPLM005 TERISI
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000004'::uuid,
    v_user_id,
    4,
    '2024/2025',
    'disetujui',
    ROUND((SUM(c.grade_point * c.credits) / NULLIF(SUM(c.credits), 0))::numeric, 2)::double precision,
    2.85,
    SUM(c.credits)::integer,
    jsonb_agg(
      jsonb_build_object(
        'id', c.id::text,
        'courseId', c.id::text,
        'code', c.code,
        'name', c.name,
        'lecturer', c.lecturer,
        'className', c.class_name,
        'credits', c.credits,
        'finalScore', c.final_score,
        'letterGrade', c.letter_grade,
        'gradePoint', c.grade_point,
        'inKrs', true,
        'inKhs', true,
        'passed', c.is_passed
      )
      ORDER BY c.code
    ),
    'Rekap KRS/KHS Semester Genap 2024/2025 (Kelas 04TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 4 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Genap 2024/2025 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE semester = 4 AND academic_year = '2024/2025'
ORDER BY day_of_week, start_time;

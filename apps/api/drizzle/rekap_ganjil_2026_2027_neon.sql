-- ============================================================================
-- INPUT DATA MATA KULIAH & JADWAL SEMESTER GANJIL 2026/2027 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (07TPLM005)
-- Periode        : 31 Agt 2026 s/d 31 Jan 2027 (Ruang V.601)
-- ============================================================================
-- Petunjuk:
-- 1. Skrip ini menambahkan 8 mata kuliah Semester 7 (status 'aktif'),
--    8 jadwal kuliah kelas 07TPLM005, agenda semester, & rekap KRS Semester 7.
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

  -- 1. PASTIKAN PROFIL MAHASISWA AKTIF DI SEMESTER 7 (KELAS 07TPLM005)
  UPDATE student_profiles
  SET active_semester = 7,
      class_name = 'REGULER B / 07TPLM005',
      updated_at = now()
  WHERE user_id = v_user_id AND deleted_at IS NULL;

  -- 2. MATA KULIAH SEMESTER 7 (GANJIL 2026/2027 - 8 MK AKTIF / 18 SKS)
  INSERT INTO courses (
    id, user_id, code, name, credits, lecturer, class_name, semester, academic_year,
    room, course_type, status, notes, final_score, letter_grade, grade_point, is_passed
  ) VALUES
    ('11111111-1111-4111-8111-000000000050', v_user_id, '22TIF0422', 'ETIKA PROFESI',                        2, 'SUTRIYONO',               '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000051', v_user_id, '22TIF0402', 'KECAKAPAN ANTAR PERSONAL',             2, 'AKROM',                   '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000052', v_user_id, '22TIF0373', 'ARSITEKTUR DAN ORGANISASI KOMPUTER',   3, 'AGUNG SISWOPRANOTO',      '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000053', v_user_id, '22TIF0412', 'TESTING DAN QA PERANGKAT LUNAK',       2, 'MUHAMAD MEKY FRINDO',     '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000054', v_user_id, '22TIF0392', 'JARINGAN NIRKABEL',                    2, 'MAULANA MUHAMAD SULAIMAN','07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000055', v_user_id, '22TIF0433', 'PEMROGRAMAN WEB II',                   3, 'SONASA RINUSANTORO',      '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000056', v_user_id, '22TIF0382', 'KEAMANAN KOMPUTER',                    2, 'ARIF MULYANA',            '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false),
    ('11111111-1111-4111-8111-000000000057', v_user_id, '22TIF0312', 'MANAJEMEN PROYEK INFORMATIKA',         2, 'ERDI SUTRIYATNA',         '07TPLM005', 7, '2026/2027', 'V.601', 'wajib', 'aktif', 'Semester 7 Ganjil 2026/2027 • Kelas 07TPLM005', 0, '', 0, false)
  ON CONFLICT (id) DO UPDATE SET
    code = EXCLUDED.code,
    name = EXCLUDED.name,
    credits = EXCLUDED.credits,
    lecturer = EXCLUDED.lecturer,
    class_name = EXCLUDED.class_name,
    semester = EXCLUDED.semester,
    academic_year = EXCLUDED.academic_year,
    room = EXCLUDED.room,
    status = EXCLUDED.status,
    notes = EXCLUDED.notes,
    updated_at = now();

  -- 3. JADWAL KULIAH SEMESTER GANJIL 2026/2027 (8 JADWAL - KELAS 07TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000050', v_user_id, '11111111-1111-4111-8111-000000000050', 'ETIKA PROFESI',                      7, '2026/2027', 'SUTRIYONO',                1, '18:20', '20:00', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000051', v_user_id, '11111111-1111-4111-8111-000000000051', 'KECAKAPAN ANTAR PERSONAL',           7, '2026/2027', 'AKROM',                    1, '20:00', '21:40', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000052', v_user_id, '11111111-1111-4111-8111-000000000052', 'ARSITEKTUR DAN ORGANISASI KOMPUTER', 7, '2026/2027', 'AGUNG SISWOPRANOTO',       2, '18:20', '20:00', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000053', v_user_id, '11111111-1111-4111-8111-000000000053', 'TESTING DAN QA PERANGKAT LUNAK',     7, '2026/2027', 'MUHAMAD MEKY FRINDO',      2, '20:00', '21:40', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000054', v_user_id, '11111111-1111-4111-8111-000000000054', 'JARINGAN NIRKABEL',                  7, '2026/2027', 'MAULANA MUHAMAD SULAIMAN', 3, '18:20', '20:00', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000055', v_user_id, '11111111-1111-4111-8111-000000000055', 'PEMROGRAMAN WEB II',                 7, '2026/2027', 'SONASA RINUSANTORO',       4, '18:20', '20:00', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000056', v_user_id, '11111111-1111-4111-8111-000000000056', 'KEAMANAN KOMPUTER',                  7, '2026/2027', 'ARIF MULYANA',             4, '20:00', '21:40', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000057', v_user_id, '11111111-1111-4111-8111-000000000057', 'MANAJEMEN PROYEK INFORMATIKA',       7, '2026/2027', 'ERDI SUTRIYATNA',          5, '20:00', '21:40', 'V.601', 'Gedung Viktor UNPAM', 'Kelas 07TPLM005 • Sem Ganjil 2026/2027 (31 Agt 2026 - 31 Jan 2027)', 'reguler', 15)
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

  -- 4. KALENDER AKADEMIK (PERIODE GANJIL 2026/2027)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000013', v_user_id, 'Awal Perkuliahan Semester Ganjil 2026/2027', 'awal_semester', '2026-08-31T08:00:00+07:00', '2026-08-31T17:00:00+07:00', true, '#10b981', 7, 'Periode 1 Kelas 07TPLM005'),
    ('55555555-5555-4555-8555-000000000014', v_user_id, 'Akhir Perkuliahan Semester Ganjil 2026/2027', 'akhir_semester', '2027-01-31T08:00:00+07:00', '2027-01-31T17:00:00+07:00', true, '#6366f1', 7, 'Akhir Periode 1 Kelas 07TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 5. REKAP KRS SEMESTER 7 (BERJALAN)
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000007'::uuid,
    v_user_id,
    7,
    '2026/2027',
    'disetujui',
    0,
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
        'inKhs', false,
        'passed', c.is_passed
      )
      ORDER BY c.code
    ),
    'KRS Aktif Semester Ganjil 2026/2027 (Kelas 07TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 7 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Ganjil 2026/2027 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE semester = 7 AND academic_year = '2026/2027'
ORDER BY day_of_week, start_time;

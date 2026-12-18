-- ============================================================================
-- INPUT DATA JADWAL KULIAH SEMESTER GANJIL 2025/2026 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (05TPLM005)
-- Periode        : 8 Sep 2025 s/d 10 Jan 2026 (Ruang V.126)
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

  -- 1. LENGKAPI DATA DOSEN, KELAS (05TPLM005), & RUANG (V.126) PADA MATA KULIAH SEMESTER 5
  UPDATE courses SET lecturer = 'MUHAMMAD FEIZAL',  class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF1013' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'YUDI KURNIAWAN',   class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0252' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'BODI SANTOSO',     class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0243' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'SAHLAN',           class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0302' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'DEDIN FATHUDIN',   class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0283' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AGUNG PERDANANTO', class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0272' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'SUTRIYONO',        class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0293' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'TEDI PURWANTO',    class_name = '05TPLM005', room = 'V.126', semester = 5, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0262' AND deleted_at IS NULL;

  -- 2. JADWAL KULIAH SEMESTER GANJIL 2025/2026 (8 JADWAL - KELAS 05TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000034', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF1013' AND deleted_at IS NULL LIMIT 1), 'MACHINE LEARNING',           5, '2025/2026', 'MUHAMMAD FEIZAL',  1, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000035', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0252' AND deleted_at IS NULL LIMIT 1), 'SISTEM INFORMASI MANAJEMEN', 5, '2025/2026', 'YUDI KURNIAWAN',   1, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000036', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0243' AND deleted_at IS NULL LIMIT 1), 'KECERDASAN BUATAN',          5, '2025/2026', 'BODI SANTOSO',     2, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000037', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0302' AND deleted_at IS NULL LIMIT 1), 'DIGITAL ENTREPRENEURSHIP',   5, '2025/2026', 'SAHLAN',           2, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000038', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0283' AND deleted_at IS NULL LIMIT 1), 'PEMROGRAMAN WEB I',          5, '2025/2026', 'DEDIN FATHUDIN',   3, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000039', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0272' AND deleted_at IS NULL LIMIT 1), 'TEKNIK RISET OPERASIONAL',   5, '2025/2026', 'AGUNG PERDANANTO', 4, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000040', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0293' AND deleted_at IS NULL LIMIT 1), 'METODE PENELITIAN',          5, '2025/2026', 'SUTRIYONO',        5, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000041', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0262' AND deleted_at IS NULL LIMIT 1), 'PENGOLAHAN CITRA DIGITAL',   5, '2025/2026', 'TEDI PURWANTO',    5, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 05TPLM005 • Sem Ganjil 2025/2026 (8 Sep 2025 - 10 Jan 2026)', 'reguler', 15)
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

  -- 3. KALENDER AKADEMIK (PERIODE GANJIL 2025/2026)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000009', v_user_id, 'Awal Perkuliahan Semester Ganjil 2025/2026', 'awal_semester', '2025-09-08T08:00:00+07:00', '2025-09-08T17:00:00+07:00', true, '#10b981', 5, 'Periode 1 Kelas 05TPLM005'),
    ('55555555-5555-4555-8555-000000000010', v_user_id, 'Akhir Perkuliahan Semester Ganjil 2025/2026', 'akhir_semester', '2026-01-10T08:00:00+07:00', '2026-01-10T17:00:00+07:00', true, '#6366f1', 5, 'Akhir Periode 1 Kelas 05TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 4. PERBARUI REKAP KRS & KHS SEMESTER 5 AGAR DOSEN & KELAS 05TPLM005 TERISI
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000005'::uuid,
    v_user_id,
    5,
    '2025/2026',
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
    'Rekap KRS/KHS Semester Ganjil 2025/2026 (Kelas 05TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 5 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Ganjil 2025/2026 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE semester = 5 AND academic_year = '2025/2026'
ORDER BY day_of_week, start_time;

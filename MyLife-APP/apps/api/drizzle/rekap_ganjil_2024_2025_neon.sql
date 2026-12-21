-- ============================================================================
-- INPUT DATA JADWAL KULIAH SEMESTER GANJIL 2024/2025 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (03TPLM005)
-- Periode        : 9 Sep 2024 s/d 3 Jan 2025 (Ruang V.317A)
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

  -- 1. LENGKAPI DATA DOSEN, KELAS (03TPLM005), & RUANG (V.317A) PADA MATA KULIAH SEMESTER 3
  UPDATE courses SET lecturer = 'WIWIN WINARTI',       class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0093' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ATANG SUSILA',        class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0103' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'DEDE SAHRUL BAHRI',   class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22ILK0042' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AMIN HIDAYAT',        class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0152' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'JUPRON',              class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0142' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'MUHAMAD MEKY FRINDO', class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0113' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'JAKA SUTRESNA',       class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0133' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ULIYATUNISA',         class_name = '03TPLM005', room = 'V.317A', semester = 3, academic_year = '2024/2025', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0122' AND deleted_at IS NULL;

  -- 2. JADWAL KULIAH SEMESTER GANJIL 2024/2025 (8 JADWAL - KELAS 03TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000018', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0093' AND deleted_at IS NULL LIMIT 1), 'STATISTIKA DAN PROBABILITAS',   3, '2024/2025', 'WIWIN WINARTI',       1, '18:20', '20:00', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000019', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0103' AND deleted_at IS NULL LIMIT 1), 'STRUKTUR DATA',                 3, '2024/2025', 'ATANG SUSILA',        1, '20:00', '21:40', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000020', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22ILK0042' AND deleted_at IS NULL LIMIT 1), 'ALJABAR LINIER DAN MATRIKS',    3, '2024/2025', 'DEDE SAHRUL BAHRI',   2, '18:20', '20:00', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000021', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0152' AND deleted_at IS NULL LIMIT 1), 'SISTEM BERKAS',                 3, '2024/2025', 'AMIN HIDAYAT',        2, '20:00', '21:40', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000022', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0142' AND deleted_at IS NULL LIMIT 1), 'MATEMATIKA DISKRIT',            3, '2024/2025', 'JUPRON',              3, '18:20', '20:00', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000023', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0113' AND deleted_at IS NULL LIMIT 1), 'ALGORITMA DAN PEMROGRAMAN II',  3, '2024/2025', 'MUHAMAD MEKY FRINDO', 3, '20:00', '21:40', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000024', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0133' AND deleted_at IS NULL LIMIT 1), 'JARINGAN KOMPUTER',             3, '2024/2025', 'JAKA SUTRESNA',       5, '18:20', '20:00', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000025', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0122' AND deleted_at IS NULL LIMIT 1), 'GRAPH TERAPAN',                 3, '2024/2025', 'ULIYATUNISA',         5, '20:00', '21:40', 'V.317A', 'Gedung Viktor UNPAM', 'Kelas 03TPLM005 • Sem Ganjil 2024/2025 (9 Sep 2024 - 3 Jan 2025)', 'reguler', 15)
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

  -- 3. KALENDER AKADEMIK (PERIODE GANJIL 2024/2025)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000005', v_user_id, 'Awal Perkuliahan Semester Ganjil 2024/2025', 'awal_semester', '2024-09-09T08:00:00+07:00', '2024-09-09T17:00:00+07:00', true, '#10b981', 3, 'Periode 1 Kelas 03TPLM005'),
    ('55555555-5555-4555-8555-000000000006', v_user_id, 'Akhir Perkuliahan Semester Ganjil 2024/2025', 'akhir_semester', '2025-01-03T08:00:00+07:00', '2025-01-03T17:00:00+07:00', true, '#6366f1', 3, 'Akhir Periode 1 Kelas 03TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 4. PERBARUI REKAP KRS & KHS SEMESTER 3 AGAR DOSEN & KELAS 03TPLM005 TERISI
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000003'::uuid,
    v_user_id,
    3,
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
    'Rekap KRS/KHS Semester Ganjil 2024/2025 (Kelas 03TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 3 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Ganjil 2024/2025 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE semester = 3 AND academic_year = '2024/2025'
ORDER BY day_of_week, start_time;

-- ============================================================================
-- INPUT DATA JADWAL KULIAH SEMESTER GENAP 2025/2026 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (06TPLM005)
-- Periode        : 2 Mar 2026 s/d 4 Jul 2026 (Ruang V.126)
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

  -- 1. LENGKAPI DATA DOSEN, KELAS (06TPLM005), & RUANG (V.126) PADA MATA KULIAH SEMESTER 6
  UPDATE courses SET lecturer = 'MUHAMMAD IKHWAN BAYU HANDONO', class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0443' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'NARDIONO',                     class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0363' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'BODI SANTOSO',                 class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF3012' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AGUNG SISWOPRANOTO',           class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF2012' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AHMAD NURSODIQ',               class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0332' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'ANGGA SURYADI',                class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0342' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'SONASA RINUSANTORO',           class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0353' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AULIA IKHSAN',                 class_name = '06TPLM005', room = 'V.126', semester = 6, academic_year = '2025/2026', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0323' AND deleted_at IS NULL;

  -- 2. JADWAL KULIAH SEMESTER GENAP 2025/2026 (8 JADWAL - KELAS 06TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000042', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0443' AND deleted_at IS NULL LIMIT 1), 'MOBILE PROGRAMMING',           6, '2025/2026', 'MUHAMMAD IKHWAN BAYU HANDONO', 1, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000043', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0363' AND deleted_at IS NULL LIMIT 1), 'BASIS DATA II',                6, '2025/2026', 'NARDIONO',                     1, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000044', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF3012' AND deleted_at IS NULL LIMIT 1), 'TEKNIK KOMPILASI',             6, '2025/2026', 'BODI SANTOSO',                 2, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000045', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF2012' AND deleted_at IS NULL LIMIT 1), 'SISTEM PENDUKUNG KEPUTUSAN',   6, '2025/2026', 'AGUNG SISWOPRANOTO',           2, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000046', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0332' AND deleted_at IS NULL LIMIT 1), 'KERJA PRAKTEK',                6, '2025/2026', 'AHMAD NURSODIQ',               3, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000047', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0342' AND deleted_at IS NULL LIMIT 1), 'TEKNOLOGI INTERNET OF THINGS', 6, '2025/2026', 'ANGGA SURYADI',                3, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000048', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0353' AND deleted_at IS NULL LIMIT 1), 'PEMROGRAMAN II',               6, '2025/2026', 'SONASA RINUSANTORO',           4, '18:20', '20:00', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000049', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0323' AND deleted_at IS NULL LIMIT 1), 'REKAYASA PERANGKAT LUNAK',     6, '2025/2026', 'AULIA IKHSAN',                 4, '20:00', '21:40', 'V.126', 'Gedung Viktor UNPAM', 'Kelas 06TPLM005 • Sem Genap 2025/2026 (2 Mar 2026 - 4 Jul 2026)', 'reguler', 15)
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

  -- 3. KALENDER AKADEMIK (PERIODE GENAP 2025/2026)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000011', v_user_id, 'Awal Perkuliahan Semester Genap 2025/2026', 'awal_semester', '2026-03-02T08:00:00+07:00', '2026-03-02T17:00:00+07:00', true, '#10b981', 6, 'Periode 1 Kelas 06TPLM005'),
    ('55555555-5555-4555-8555-000000000012', v_user_id, 'Akhir Perkuliahan Semester Genap 2025/2026', 'akhir_semester', '2026-07-04T08:00:00+07:00', '2026-07-04T17:00:00+07:00', true, '#6366f1', 6, 'Akhir Periode 1 Kelas 06TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 4. PERBARUI REKAP KRS & KHS SEMESTER 6 AGAR DOSEN & KELAS 06TPLM005 TERISI
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000006'::uuid,
    v_user_id,
    6,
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
    'Rekap KRS/KHS Semester Genap 2025/2026 (Kelas 06TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 6 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Genap 2025/2026 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE semester = 6 AND academic_year = '2025/2026'
ORDER BY day_of_week, start_time;

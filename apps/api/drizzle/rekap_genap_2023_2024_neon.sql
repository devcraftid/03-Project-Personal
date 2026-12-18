-- ============================================================================
-- INPUT DATA JADWAL KULIAH SEMESTER GENAP 2023/2024 - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG (ILMU KOMPUTER / TEKNIK INFORMATIKA S1)
-- Shift / Kelas  : REGULER B (02TPLM005)
-- Periode        : 26 Feb 2024 s/d 6 Jul 2024 (Ruang V.307)
-- ============================================================================
-- Petunjuk:
-- 1. Jalankan setelah skrip rekap transkrip sebelumnya (rekap_fadel_ripai_neon.sql).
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

  -- 1. LENGKAPI DATA DOSEN, KELAS (02TPLM005), & RUANG (V.307) PADA MATA KULIAH SEMESTER 2
  UPDATE courses SET lecturer = 'AMIN HIDAYAT',           class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0082' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'SOFYAN MUFTI PRASETIYO', class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0072' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'SOFYAN MUFTI PRASETIYO', class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22ILK0033' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'AHMAD ARIFIN',           class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22PAM0062' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'MUHAMAD MEKY FRINDO',    class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0062' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'INDRA CAHYA FIRDAUS',    class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0043' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'PRIO OKTAPIANTO',        class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22PAM0042' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'RAHMAT HIDAYAT',         class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22TIF0052' AND deleted_at IS NULL;
  UPDATE courses SET lecturer = 'RIO HENDRA',             class_name = '02TPLM005', room = 'V.307', semester = 2, academic_year = '2023/2024', updated_at = now() WHERE user_id = v_user_id AND code = '22PAM0032' AND deleted_at IS NULL;

  -- 2. JADWAL KULIAH SEMESTER GENAP 2023/2024 (9 JADWAL - KELAS 02TPLM005)
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000009', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0082' AND deleted_at IS NULL LIMIT 1), 'PENGANTAR APLIKASI KOMPUTER', 2, '2023/2024', 'AMIN HIDAYAT', 1, '18:20', '20:00', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000010', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0072' AND deleted_at IS NULL LIMIT 1), 'KOMUNIKASI DATA', 2, '2023/2024', 'SOFYAN MUFTI PRASETIYO', 1, '20:00', '21:40', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000011', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22ILK0033' AND deleted_at IS NULL LIMIT 1), 'SISTEM OPERASI', 2, '2023/2024', 'SOFYAN MUFTI PRASETIYO', 2, '18:20', '20:00', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000012', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22PAM0062' AND deleted_at IS NULL LIMIT 1), 'INTERMEDIATE ACADEMIC ENGLISH', 2, '2023/2024', 'AHMAD ARIFIN', 2, '20:00', '21:40', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000013', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0062' AND deleted_at IS NULL LIMIT 1), 'KOMPUTER GRAFIK', 2, '2023/2024', 'MUHAMAD MEKY FRINDO', 3, '18:20', '20:00', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000014', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0043' AND deleted_at IS NULL LIMIT 1), 'KALKULUS II', 2, '2023/2024', 'INDRA CAHYA FIRDAUS', 3, '20:00', '21:40', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000015', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22PAM0042' AND deleted_at IS NULL LIMIT 1), 'BAHASA INDONESIA', 2, '2023/2024', 'PRIO OKTAPIANTO', 4, '18:20', '20:00', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000016', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22TIF0052' AND deleted_at IS NULL LIMIT 1), 'KOMPUTER DAN MASYARAKAT', 2, '2023/2024', 'RAHMAT HIDAYAT', 4, '20:00', '21:40', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000017', v_user_id, (SELECT id FROM courses WHERE user_id = v_user_id AND code = '22PAM0032' AND deleted_at IS NULL LIMIT 1), 'PENDIDIKAN KEWARGANEGARAAN', 2, '2023/2024', 'RIO HENDRA', 5, '20:00', '21:40', 'V.307', 'Gedung Viktor UNPAM', 'Kelas 02TPLM005 • Sem Genap 2023/2024 (26 Feb - 6 Jul 2024)', 'reguler', 15)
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

  -- Sinkronkan semester & academic_year untuk jadwal lama yang masih kosong
  UPDATE course_schedules cs
  SET semester = c.semester, academic_year = c.academic_year, updated_at = now()
  FROM courses c
  WHERE cs.user_id = v_user_id
    AND cs.course_id = c.id
    AND (cs.academic_year = '' OR cs.semester <> c.semester);

  -- 3. KALENDER AKADEMIK (PERIODE GENAP 2023/2024)
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000003', v_user_id, 'Awal Perkuliahan Semester Genap 2023/2024', 'awal_semester', '2024-02-26T08:00:00+07:00', '2024-02-26T17:00:00+07:00', true, '#10b981', 2, 'Periode 1 Kelas 02TPLM005'),
    ('55555555-5555-4555-8555-000000000004', v_user_id, 'Akhir Perkuliahan Semester Genap 2023/2024', 'akhir_semester', '2024-07-06T08:00:00+07:00', '2024-07-06T17:00:00+07:00', true, '#6366f1', 2, 'Akhir Periode 1 Kelas 02TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- 4. PERBARUI REKAP KRS & KHS SEMESTER 2 AGAR DOSEN & KELAS 02TPLM005 TERISI
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    '44444444-4444-4444-8444-000000000002'::uuid,
    v_user_id,
    2,
    '2023/2024',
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
    'Rekap KRS/KHS Semester Genap 2023/2024 (Kelas 02TPLM005)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.semester = 2 AND c.deleted_at IS NULL
  HAVING COUNT(*) > 0
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    notes = EXCLUDED.notes,
    updated_at = now();

END $$;

-- Cek daftar jadwal Semester Genap 2023/2024 yang tersimpan:
SELECT day_of_week, start_time, end_time, course_name, lecturer, room
FROM course_schedules
WHERE room = 'V.307' AND deleted_at IS NULL
ORDER BY day_of_week, start_time;

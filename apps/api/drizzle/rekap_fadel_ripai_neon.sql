-- ============================================================================
-- REKAP DATA AKADEMIK MAHASISWA - NEON SQL EDITOR
-- Nama Mahasiswa : FADEL RIPAI
-- NIM            : 231011402972
-- Universitas    : UNIVERSITAS PAMULANG
-- Fakultas/Prodi : ILMU KOMPUTER / TEKNIK INFORMATIKA S1
-- Shift / Kelas  : REGULER B (01TPLM005)
-- Sumber         : Jadwal Kuliah Ganjil 2023/2024 & Transkrip Nilai Sementara
--                  (Total 49 Mata Kuliah, 120 SKS, Jumlah Mutu 342.43, IPK 2.85)
-- ============================================================================
-- Petunjuk:
-- 1. Buka Neon Console -> SQL Editor -> pilih database neondb Anda.
-- 2. Jika akun lebih dari satu, ganti baris SELECT id ... menjadi:
--    WHERE email = 'email_login_anda@gmail.com'
-- 3. Klik Run / Execute. Skrip ini aman dijalankan ulang (ON CONFLICT DO UPDATE).
-- ============================================================================

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Ambil user pertama (atau filter dengan: WHERE email = 'email@anda.com')
  SELECT id INTO v_user_id FROM users ORDER BY created_at ASC LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User belum ditemukan di tabel users. Buat akun terlebih dahulu.';
  END IF;

  -- ==========================================================================
  -- 1. PROFIL MAHASISWA
  -- ==========================================================================
  INSERT INTO student_profiles (
    id, user_id, full_name, nim, student_email, university, faculty, study_program,
    degree_level, entry_year, active_semester, class_name, student_status,
    target_graduation_year, target_credits, campus_contact, change_history
  ) VALUES (
    '33333333-3333-4333-8333-000000000001',
    v_user_id,
    'FADEL RIPAI',
    '231011402972',
    'teknikinformatika@unpam.ac.id',
    'UNIVERSITAS PAMULANG',
    'ILMU KOMPUTER',
    'TEKNIK INFORMATIKA S1',
    'S1',
    2023,
    7,
    'REGULER B / 01TPLM005',
    'aktif',
    2027,
    144,
    'Jl. Surya Kencana No.1 Pamulang, Kota Tangerang Selatan Provinsi Banten | Email: teknikinformatika@unpam.ac.id | Web: informatika.unpam.ac.id | Kaprodi: Dr. Eng. Ahmad Musyafa, S.Kom., M.Kom. (NIDN. 0425018609)',
    '[{"id":"hist-init-1","changedAt":"2026-12-18T00:00:00.000Z","summary":"Impor data awal dari Jadwal Kuliah & Transkrip Nilai Sementara"}]'::jsonb
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    nim = EXCLUDED.nim,
    university = EXCLUDED.university,
    faculty = EXCLUDED.faculty,
    study_program = EXCLUDED.study_program,
    class_name = EXCLUDED.class_name,
    active_semester = EXCLUDED.active_semester,
    campus_contact = EXCLUDED.campus_contact,
    updated_at = now();

  -- ==========================================================================
  -- 2. MATA KULIAH & TRANSKRIP NILAI (49 MK | 120 SKS | MUTU 342.43 | IPK 2.85)
  -- ==========================================================================
  INSERT INTO courses (
    id, user_id, code, name, credits, lecturer, class_name, semester, academic_year,
    room, course_type, status, notes, final_score, letter_grade, grade_point, is_passed
  ) VALUES
    -- Semester 1 (Ganjil 2023/2024 - 20 SKS, sesuai Jadwal Kuliah & Transkrip)
    ('11111111-1111-4111-8111-000000000001', v_user_id, '22ILK0013', 'ALGORITMA DAN PEMROGRAMAN I', 3, 'I MADE SUGI ARDANA', '01TPLM005', 1, '2023/2024', 'V.303', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 80, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000002', v_user_id, '22ILK0022', 'PENGANTAR TEKNOLOGI INFORMASI', 2, 'ROMI ANDRIANTO', '01TPLM005', 1, '2023/2024', 'V.303', 'wajib', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000003', v_user_id, '22PAM0012', 'PENDIDIKAN AGAMA', 2, 'FATHUDIN ALI', '01TPLM005', 1, '2023/2024', 'V.303', 'umum', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000004', v_user_id, '22PAM0022', 'PENDIDIKAN PANCASILA', 2, 'MOHADIB', '01TPLM005', 1, '2023/2024', 'V.303', 'umum', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000005', v_user_id, '22PAM0052', 'BASIC ACADEMIC ENGLISH', 2, 'AHMAD ARIFIN', '01TPLM005', 1, '2023/2024', 'V.303', 'umum', 'lulus', 'Mutu Transkrip: 6.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000006', v_user_id, '22TIF0013', 'KALKULUS I', 3, 'JUPRON', '01TPLM005', 1, '2023/2024', 'V.303', 'wajib', 'lulus', 'Mutu Transkrip: 12.00', 90, 'A', 4.00, true),
    ('11111111-1111-4111-8111-000000000007', v_user_id, '22TIF0023', 'LOGIKA INFORMATIKA', 3, 'ENDAR NIRMALA', '01TPLM005', 1, '2023/2024', 'V.303', 'wajib', 'tidak_lulus', 'Mutu Transkrip: 0.00 (Perlu Mengulang)', 30, 'E', 0.00, false),
    ('11111111-1111-4111-8111-000000000008', v_user_id, '22TIF0033', 'FISIKA DASAR', 3, 'EKO SUTONO', '01TPLM005', 1, '2023/2024', 'V.303', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 80, 'B+', 3.33, true),

    -- Semester 2 (Genap 2023/2024 - 20 SKS)
    ('11111111-1111-4111-8111-000000000009', v_user_id, '22ILK0033', 'SISTEM OPERASI', 3, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'lulus', 'Mutu Transkrip: 11.01', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000010', v_user_id, '22PAM0032', 'PENDIDIKAN KEWARGANEGARAAN', 2, '', 'REGULER B', 2, '2023/2024', '', 'umum', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000011', v_user_id, '22PAM0042', 'BAHASA INDONESIA', 2, '', 'REGULER B', 2, '2023/2024', '', 'umum', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000012', v_user_id, '22PAM0062', 'INTERMEDIATE ACADEMIC ENGLISH', 2, '', 'REGULER B', 2, '2023/2024', '', 'umum', 'lulus', 'Mutu Transkrip: 6.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000013', v_user_id, '22TIF0043', 'KALKULUS II', 3, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000014', v_user_id, '22TIF0052', 'KOMPUTER DAN MASYARAKAT', 2, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000015', v_user_id, '22TIF0062', 'KOMPUTER GRAFIK', 2, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'tidak_lulus', 'Mutu Transkrip: 2.00 (Nilai D - Perlu Perbaikan)', 50, 'D', 1.00, false),
    ('11111111-1111-4111-8111-000000000016', v_user_id, '22TIF0072', 'KOMUNIKASI DATA', 2, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000017', v_user_id, '22TIF0082', 'PENGANTAR APLIKASI KOMPUTER', 2, '', 'REGULER B', 2, '2023/2024', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),

    -- Semester 3 (Ganjil 2024/2025 - 20 SKS)
    ('11111111-1111-4111-8111-000000000018', v_user_id, '22ILK0042', 'ALJABAR LINIER DAN MATRIKS', 2, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 5.00', 64, 'C+', 2.50, true),
    ('11111111-1111-4111-8111-000000000019', v_user_id, '22TIF0093', 'STATISTIKA DAN PROBABILITAS', 3, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.00', 58, 'C', 2.00, true),
    ('11111111-1111-4111-8111-000000000020', v_user_id, '22TIF0103', 'STRUKTUR DATA', 3, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 7.50', 64, 'C+', 2.50, true),
    ('11111111-1111-4111-8111-000000000021', v_user_id, '22TIF0113', 'ALGORITMA DAN PEMROGRAMAN II', 3, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.00', 58, 'C', 2.00, true),
    ('11111111-1111-4111-8111-000000000022', v_user_id, '22TIF0122', 'GRAPH TERAPAN', 2, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000023', v_user_id, '22TIF0133', 'JARINGAN KOMPUTER', 3, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 7.50', 64, 'C+', 2.50, true),
    ('11111111-1111-4111-8111-000000000024', v_user_id, '22TIF0142', 'MATEMATIKA DISKRIT', 2, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000025', v_user_id, '22TIF0152', 'SISTEM BERKAS', 2, '', 'REGULER B', 3, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 5.00', 64, 'C+', 2.50, true),

    -- Semester 4 (Genap 2024/2025 - 20 SKS)
    ('11111111-1111-4111-8111-000000000026', v_user_id, '22TIF0162', 'DATA MINING', 2, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 7.34', 82, 'A-', 3.67, true),
    ('11111111-1111-4111-8111-000000000027', v_user_id, '22TIF0172', 'TEORI BAHASA DAN AUTOMATA', 2, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000028', v_user_id, '22TIF0182', 'INTERAKSI MANUSIA DENGAN KOMPUTER', 2, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000029', v_user_id, '22TIF0193', 'BASIS DATA I', 3, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000030', v_user_id, '22TIF0203', 'PEMROGRAMAN I', 3, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.00', 58, 'C', 2.00, true),
    ('11111111-1111-4111-8111-000000000031', v_user_id, '22TIF0213', 'METODE NUMERIK', 3, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000032', v_user_id, '22TIF0223', 'CLOUD COMPUTING', 3, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 12.00', 90, 'A', 4.00, true),
    ('11111111-1111-4111-8111-000000000033', v_user_id, '22TIF0232', 'ANALISA DAN PERANCANGAN SISTEM', 2, '', 'REGULER B', 4, '2024/2025', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.00', 74, 'B', 3.00, true),

    -- Semester 5 (Ganjil 2025/2026 - 20 SKS)
    ('11111111-1111-4111-8111-000000000034', v_user_id, '22TIF0243', 'KECERDASAN BUATAN', 3, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'tidak_lulus', 'Mutu Transkrip: 3.00 (Nilai D - Perlu Perbaikan)', 50, 'D', 1.00, false),
    ('11111111-1111-4111-8111-000000000035', v_user_id, '22TIF0252', 'SISTEM INFORMASI MANAJEMEN', 2, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000036', v_user_id, '22TIF0262', 'PENGOLAHAN CITRA DIGITAL', 2, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 5.00', 64, 'C+', 2.50, true),
    ('11111111-1111-4111-8111-000000000037', v_user_id, '22TIF0272', 'TEKNIK RISET OPERASIONAL', 2, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 8.00', 90, 'A', 4.00, true),
    ('11111111-1111-4111-8111-000000000038', v_user_id, '22TIF0283', 'PEMROGRAMAN WEB I', 3, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000039', v_user_id, '22TIF0293', 'METODE PENELITIAN', 3, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'tidak_lulus', 'Mutu Transkrip: 3.00 (Nilai D - Perlu Perbaikan)', 50, 'D', 1.00, false),
    ('11111111-1111-4111-8111-000000000040', v_user_id, '22TIF0302', 'DIGITAL ENTREPRENEURSHIP', 2, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 5.00', 64, 'C+', 2.50, true),
    ('11111111-1111-4111-8111-000000000041', v_user_id, '22TIF1013', 'MACHINE LEARNING', 3, '', 'REGULER B', 5, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 7.50', 64, 'C+', 2.50, true),

    -- Semester 6 (Genap 2025/2026 - 20 SKS)
    ('11111111-1111-4111-8111-000000000042', v_user_id, '22TIF0323', 'REKAYASA PERANGKAT LUNAK', 3, '', 'REGULER B', 6, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.00', 74, 'B', 3.00, true),
    ('11111111-1111-4111-8111-000000000043', v_user_id, '22TIF0332', 'KERJA PRAKTEK', 2, '', 'REGULER B', 6, '2025/2026', '', 'praktikum', 'lulus', 'Mutu Transkrip: 8.00', 90, 'A', 4.00, true),
    ('11111111-1111-4111-8111-000000000044', v_user_id, '22TIF0342', 'TEKNOLOGI INTERNET OF THINGS', 2, '', 'REGULER B', 6, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000045', v_user_id, '22TIF0353', 'PEMROGRAMAN II', 3, '', 'REGULER B', 6, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000046', v_user_id, '22TIF0363', 'BASIS DATA II', 3, '', 'REGULER B', 6, '2025/2026', '', 'wajib', 'lulus', 'Mutu Transkrip: 9.99', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000047', v_user_id, '22TIF0443', 'MOBILE PROGRAMMING', 3, '', 'REGULER B', 6, '2025/2026', '', 'wajib', 'tidak_lulus', 'Mutu Transkrip: 3.00 (Nilai D - Perlu Perbaikan)', 50, 'D', 1.00, false),
    ('11111111-1111-4111-8111-000000000048', v_user_id, '22TIF2012', 'SISTEM PENDUKUNG KEPUTUSAN', 2, '', 'REGULER B', 6, '2025/2026', '', 'pilihan', 'lulus', 'Mutu Transkrip: 6.66', 78, 'B+', 3.33, true),
    ('11111111-1111-4111-8111-000000000049', v_user_id, '22TIF3012', 'TEKNIK KOMPILASI', 2, '', 'REGULER B', 6, '2025/2026', '', 'pilihan', 'lulus', 'Mutu Transkrip: 5.00', 64, 'C+', 2.50, true)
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
    final_score = EXCLUDED.final_score,
    letter_grade = EXCLUDED.letter_grade,
    grade_point = EXCLUDED.grade_point,
    is_passed = EXCLUDED.is_passed,
    updated_at = now();

  -- ==========================================================================
  -- 3. JADWAL KULIAH SEMESTER GANJIL 2023/2024 (8 JADWAL REGULER B / 01TPLM005)
  -- ==========================================================================
  INSERT INTO course_schedules (
    id, user_id, course_id, course_name, semester, academic_year, lecturer, day_of_week,
    start_time, end_time, room, building, notes, schedule_type, reminder_minutes
  ) VALUES
    ('22222222-2222-4222-8222-000000000001', v_user_id, '11111111-1111-4111-8111-000000000002', 'PENGANTAR TEKNOLOGI INFORMASI', 1, '2023/2024', 'ROMI ANDRIANTO', 1, '18:20', '20:00', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000002', v_user_id, '11111111-1111-4111-8111-000000000005', 'BASIC ACADEMIC ENGLISH', 1, '2023/2024', 'AHMAD ARIFIN', 1, '20:00', '21:40', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000003', v_user_id, '11111111-1111-4111-8111-000000000001', 'ALGORITMA DAN PEMROGRAMAN I', 1, '2023/2024', 'I MADE SUGI ARDANA', 2, '18:20', '20:00', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000004', v_user_id, '11111111-1111-4111-8111-000000000007', 'LOGIKA INFORMATIKA', 1, '2023/2024', 'ENDAR NIRMALA', 2, '20:00', '21:40', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000005', v_user_id, '11111111-1111-4111-8111-000000000006', 'KALKULUS I', 1, '2023/2024', 'JUPRON', 3, '18:20', '20:00', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000006', v_user_id, '11111111-1111-4111-8111-000000000004', 'PENDIDIKAN PANCASILA', 1, '2023/2024', 'MOHADIB', 3, '20:00', '21:40', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000007', v_user_id, '11111111-1111-4111-8111-000000000008', 'FISIKA DASAR', 1, '2023/2024', 'EKO SUTONO', 4, '18:20', '20:00', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15),
    ('22222222-2222-4222-8222-000000000008', v_user_id, '11111111-1111-4111-8111-000000000003', 'PENDIDIKAN AGAMA', 1, '2023/2024', 'FATHUDIN ALI', 4, '20:00', '21:40', 'V.303', 'Gedung Viktor UNPAM', 'Kelas 01TPLM005 • Periode 1 (4 Sep 2023 - 23 Des 2023)', 'reguler', 15)
  ON CONFLICT (id) DO UPDATE SET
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

  -- ==========================================================================
  -- 4. KALENDER AKADEMIK (PERIODE GANJIL 2023/2024)
  -- ==========================================================================
  INSERT INTO academic_agendas (
    id, user_id, title, category, start_date, end_date, all_day, color, semester, notes
  ) VALUES
    ('55555555-5555-4555-8555-000000000001', v_user_id, 'Awal Perkuliahan Semester Ganjil 2023/2024', 'awal_semester', '2023-09-04T08:00:00+07:00', '2023-09-04T17:00:00+07:00', true, '#10b981', 1, 'Periode 1 Kelas 01TPLM005'),
    ('55555555-5555-4555-8555-000000000002', v_user_id, 'Akhir Perkuliahan Semester Ganjil 2023/2024', 'akhir_semester', '2023-12-23T08:00:00+07:00', '2023-12-23T17:00:00+07:00', true, '#6366f1', 1, 'Akhir Periode 1 Kelas 01TPLM005')
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    updated_at = now();

  -- ==========================================================================
  -- 5. REKAP KRS & KHS PER SEMESTER (DIBENTUK OTOMATIS DARI TABEL COURSES)
  -- ==========================================================================
  INSERT INTO academic_enrollments (
    id, user_id, semester, academic_year, krs_status, ips, ipk, total_credits, course_items, notes
  )
  SELECT
    ('44444444-4444-4444-8444-00000000000' || c.semester)::uuid,
    v_user_id,
    c.semester,
    MAX(c.academic_year),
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
    'Rekap otomatis dari Transkrip Nilai Sementara (UNPAM)'
  FROM courses c
  WHERE c.user_id = v_user_id AND c.deleted_at IS NULL
  GROUP BY c.semester
  ON CONFLICT (id) DO UPDATE SET
    ips = EXCLUDED.ips,
    ipk = EXCLUDED.ipk,
    total_credits = EXCLUDED.total_credits,
    course_items = EXCLUDED.course_items,
    updated_at = now();

END $$;

-- Cek hasil rekap input data:
SELECT
  COUNT(*) AS total_mk,
  SUM(credits) AS total_sks,
  ROUND(SUM(grade_point * credits)::numeric, 2) AS total_mutu,
  ROUND((SUM(grade_point * credits) / NULLIF(SUM(credits), 0))::numeric, 2) AS ipk_dihitung,
  COUNT(*) FILTER (WHERE NOT is_passed) AS mk_belum_lulus
FROM courses
WHERE deleted_at IS NULL;

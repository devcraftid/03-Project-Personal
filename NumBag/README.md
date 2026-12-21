# NumBag Outbound — Sistem Scan QR Bagging, Sortir Hub & Ekspor Excel

Aplikasi web **mobile-responsive** untuk proses **Outbound Logistics**: memindai (*scan QR*) atau menginput **Nomor Bagging** sebelum armada berangkat, memverifikasi kesesuaian tujuan **Hub**, melakukan sortir & pengurutan (**Click Urut**) per Hub, hingga mengunduh laporan resmi dalam format **Microsoft Excel (`.xlsx`)**.

---

## 🎯 Fungsi & Konsep Sistem

Sistem ini dirancang khusus untuk **verifikasi outbound bagging per Hub** (bukan input nomor resi ke dalam karung):

1. **Pilih Hub Tujuan** sebelum muat/berangkat (tersedia **53 kode Hub** bawaan Indonesia, dapat ditambah/edit/hapus).
2. **Scan QR / Input Nomor Bagging** yang akan diberangkatkan ke Hub tersebut.
3. **Pengecekan Kesesuaian Hub Otomatis**:
   - Jika nomor bagging mengandung kode Hub yang cocok (misal pilih `BDO`, scan `BAG-BDO-001`), sistem menandai **`Sesuai`**.
   - Jika nomor bagging mengandung kode Hub lain (misal pilih `BDO`, scan `BAG-JKT-009`), sistem langsung memberi peringatan **`Salah Hub (JKT)`** dengan suara alarm tegas dan tombol 1-klik **Pindah ke JKT**.
   - Jika nomor bagging tidak mengandung kode Hub (misal kode angka murni `99001122`), item tetap dicatat sebagai **`Sesuai`** pada Hub terpilih.
4. **Sortir, Desain Tabel & Click Urut**: kelola data per Hub (Tambah, Edit, Hapus, Pindah Hub), pilih gaya desain tabel, dan atur urutan data sesuai kebutuhan muat.
5. **Unduh Excel (`.xlsx`)**: ekspor laporan rapi per Hub, hasil filter, maupun workbook lengkap multi-sheet.

---

## ✨ Fitur Lengkap

### 1. Scanner QR & Input Fleksibel (`Tab Scan`)
- **Scan Kamera Langsung (`html5-qrcode`)**:
  - Mendukung kamera belakang/depan (*Putar Kamera*) dan lampu flash (*Lampu*) bila didukung perangkat.
  - Cooldown `1,3 detik` untuk mencegah scan ganda tidak sengaja pada QR yang sama.
- **Ketik Manual & Scanner USB/Bluetooth**:
  - Input cepat satuan (tekan `Enter` / klik **Masuk**).
  - **Paste Banyak Sekaligus (Batch)**: tempel banyak nomor bagging dipisah baris baru, koma, atau titik koma.
  - Input opsional **Kloter / Armada** dan **Catatan**.
- **Opsi Keamanan Scan**:
  - **Salah Hub: Tandai / Tolak**: pilih apakah bagging salah hub tetap dicatat dengan tanda merah atau ditolak otomatis.
  - **Anti-Duplikat**: mencegah nomor bagging yang sama discan dua kali.
- **Audio Beep Gudang & Getar**:
  - Menggunakan Web Audio API (`DynamicsCompressorNode` limiter) dengan nada nyaring (`1568 Hz → 2093 Hz`) untuk scan sesuai, serta bunyi ganda (`480 Hz / 320 Hz`) untuk peringatan salah hub / duplikat.

### 2. Sortir Per Hub, CRUD & Desain Tabel (`Tab Sortir Hub`)
- **Filter & Pencarian**: filter berdasarkan Hub, Status (`Sesuai Hub` / `Salah Hub`), dan pencarian teks (nomor bagging, kloter, catatan).
- **CRUD Lengkap**:
  - **Create**: tambah nomor bagging manual langsung ke Hub manapun.
  - **Read**: tampilan **Tabel** (responsif di HP & desktop) atau **List**, lengkap dengan footer ringkasan total, jumlah sesuai, dan salah hub.
  - **Update**: edit nomor bagging, ubah Hub tujuan, ubah status Hub, kloter, catatan, dan nomor urut; serta tombol 1-klik pindah Hub pada item yang salah Hub.
  - **Delete**: hapus satuan, hapus massal dengan *checkbox*, atau **Kosongkan** per Hub / semua data.
- **Desain Tabel Kustom**:
  - **Gaya Tabel**: `Zebra`, `Grid Excel` (garis kotak penuh), atau `Minimalis`.
  - **Kepadatan Baris**: `Nyaman` atau `Padat`.
  - Preferensi tampilan tersimpan otomatis di browser.
- **Click Urut**:
  - Klik header/tombol `Urut`, `Bagging`, `Hub`, `Status`, atau `Waktu` untuk mengurutkan naik/turun (`↑` / `↓`).
  - Tombol geser `▲` / `▼` per baris.
  - **Mode Click Urut**: ketuk baris data secara berurutan (`1, 2, 3...`) lalu tekan **Simpan** untuk menetapkan urutan sortir custom.

### 3. Master Hub & 53 Hub Bawaan (`Tab Daftar Hub`)
Tersedia 53 kode Hub bawaan:
> `BDO`, `JKT`, `JOG`, `TGR`, `BKI`, `UPG`, `BOO`, `BTH`, `PLM`, `SUB`, `PGK`, `PKU`, `GTO`, `MDC`, `BLM`, `PDG`, `KNO`, `KRW`, `CBN`, `BDJ`, `CIK`, `LOP`, `PLW`, `KOE`, `DJJ`, `DPS`, `TSK`, `PWO`, `BPN`, `SRG`, `TGL`, `SOC`, `PKL`, `DJB`, `BKS`, `PKY`, `SMQ`, `TIM`, `MKW`, `PNK`, `BTJ`, `CJR`, `KDI`, `TRK`, `TNJ`, `CXG`, `PWK`, `PKN`, `BEJ`, `TJQ`, `NTX`, `AMQ`, `SOQ`.

- **CRUD Hub**: tambah Hub baru, edit kode/nama wilayah, hapus Hub, atau **Reset 53 Hub** bawaan.
- **Pin Favorit & Click Urut Hub**: pin Hub yang paling sering dipakai agar muncul di bagian atas modal pilih Hub, urutkan `A-Z` / `Terbanyak`, atau gunakan **Mode Click Urut**.

### 4. Unduh Laporan Excel (`.xlsx`)
Menggunakan **SheetJS (`xlsx`)** dengan lebar kolom otomatis (*auto-fit*):
- **Unduh Excel Hub Aktif**: 1 klik dari halaman Scan untuk Hub yang sedang dipilih.
- **Unduh Excel Hasil Filter**: mengekspor data yang sedang tampil di tab `Sortir Hub`.
- **Unduh Excel Lengkap (Multi-Sheet Per Hub)**:
  - Sheet `Ringkasan Per Hub` (Total Bagging, Sesuai Hub, Salah Hub per masing-masing Hub).
  - Sheet `Semua Bagging Outbound`.
  - Sheet terpisah untuk tiap Hub yang memiliki data (`HUB_BDO`, `HUB_JKT`, dst.).

---

## 🛠️ Teknologi yang Digunakan

- **React 18** + **TypeScript**
- **Vite 6** (dev server & bundler produksi)
- **Tailwind CSS 3** (antarmuka terang, bersih, mobile-responsive)
- **html5-qrcode** (pemindaian QR melalui kamera perangkat)
- **xlsx (SheetJS)** (pembuatan file Excel `.xlsx` langsung di browser)
- **lucide-react** (ikon antarmuka)
- **localStorage** (penyimpanan data otomatis di browser tanpa perlu backend)

---

## 📁 Struktur Proyek

```text
NumBag/
├── index.html                        # Entry HTML & font Plus Jakarta Sans
├── package.json                      # Dependensi & script npm
├── tailwind.config.js                # Konfigurasi warna & font Tailwind
├── tsconfig.json                     # Konfigurasi TypeScript strict
├── vite.config.ts                    # Konfigurasi Vite
└── src/
    ├── main.tsx                      # Entry point React
    ├── index.css                     # Styling global & penyesuaian video scanner
    ├── types.ts                      # Definisi tipe data (HubItem, OutboundBagItem, dll.)
    ├── App.tsx                       # Root aplikasi, navigasi tab, & state utama
    ├── data/
    │   └── defaultHubs.ts            # Daftar 53 Hub bawaan
    ├── components/
    │   ├── OutboundHeaderBar.tsx     # Kartu Hub terpilih, status ringkas, kloter & ekspor Hub
    │   ├── QrScannerPanel.tsx        # Scanner kamera QR, input manual/batch & pengaturan scan
    │   ├── HubPickerModal.tsx        # Modal pencarian & pemilihan Hub cepat
    │   ├── SortirCrudTab.tsx         # Tabel sortir, desain tabel, CRUD & Click Urut
    │   ├── HubCrudTab.tsx            # Master CRUD Hub & urutan Hub
    │   └── ExcelExportModal.tsx      # Modal pilihan unduh Excel multi-sheet / per Hub
    └── utils/
        ├── hubMatcher.ts             # Logika deteksi kode Hub pada nomor bagging
        ├── sound.ts                  # Generator suara beep & getar (Web Audio API)
        ├── storage.ts                # Persistensi localStorage & pembersihan data lama
        └── excelExport.ts            # Pembentuk workbook Excel (.xlsx)
```

---

## 🚀 Cara Menjalankan

### Prasyarat
- **Node.js** (v18+ atau terbaru) dan **npm**

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Jalankan Mode Pengembangan (Development)
```bash
npm run dev
```
> Jika di Windows PowerShell muncul pembatasan script execution policy, jalankan melalui CMD:
> ```powershell
> cmd /c "npm run dev"
> ```

Aplikasi akan berjalan di `http://localhost:5173` (atau akses lewat IP jaringan lokal yang ditampilkan Vite agar bisa dibuka dari HP dalam satu Wi-Fi).

### 3. Build Produksi (Static Web)
```bash
npm run build
```
Hasil build statis berada di folder `dist/` dan siap di-deploy ke **Vercel**, **Netlify**, **Cloudflare Pages**, atau web server statis lainnya.

---

## 📱 Catatan Penggunaan Kamera di HP

- Browser mobile (Chrome Android / Safari iOS) mewajibkan koneksi **HTTPS** (atau `localhost`) untuk membuka izin kamera.
- Jika mengakses melalui alamat IP lokal HTTP (misal `http://192.168.x.x:5173`), kamera dapat diblokir oleh browser — gunakan **HTTPS** (hosting/tunnel) untuk scan kamera di HP, atau gunakan tab **Ketik Manual** / scanner QR USB-Bluetooth.

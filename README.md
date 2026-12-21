# 03-Project-Personal

Kumpulan project personal oleh **devcraftid** yang mencakup aplikasi web full-stack, logistik/operasional, aplikasi Android native, dan aset profil GitHub.

---

## Daftar Project

| Folder | Deskripsi | Stack Utama |
| :--- | :--- | :--- |
| [**`Monitoring-Wifi/`**](./Monitoring-Wifi) | Aplikasi Android native untuk memantau perangkat yang terhubung ke WiFi TP-Link secara realtime, dilengkapi notifikasi perangkat baru, riwayat koneksi, alias perangkat, lookup vendor MAC (OUI), dan built-in WebView admin router. | Kotlin, Jetpack Compose, Material 3, Android |
| [**`MyLife-APP/`**](./MyLife-APP) | Aplikasi PWA *offline-first* & multi-user untuk manajemen hidup pribadi: Tasks (List & Kanban), Kalender, Catatan, Pengingat, Project, Goals & Habits, Keuangan Pribadi, Dokumen, Akademik, dan sinkronisasi cloud. | React, TypeScript, Tailwind CSS, Dexie.js, Node.js, Express, Drizzle ORM, PostgreSQL / Neon |
| [**`NumBag/`**](./NumBag) | Aplikasi web *mobile-responsive* untuk verifikasi *Outbound Bagging* logistik: scan QR/barcode kamera, cek kesesuaian tujuan Hub (53 Hub bawaan), CRUD & sortir (*Click Urut*), dan ekspor laporan Excel (`.xlsx`). | React 18, TypeScript, Vite, Tailwind CSS, html5-qrcode, SheetJS, Supabase |
| [**`devcraftid/`**](./devcraftid) | README dan aset SVG untuk halaman profil GitHub [`@devcraftid`](https://github.com/devcraftid). | Markdown, SVG |

---

## Struktur Repository

```text
03-Project-Personal/
├── Monitoring-Wifi/     # Aplikasi Android native TP-Link WiFi Monitor
├── MyLife-APP/          # Monorepo PWA MyLife (apps/web, apps/api, packages/shared)
├── NumBag/              # Aplikasi web NumBag Outbound QR Bagging & Sortir Hub
├── devcraftid/          # Profil README & aset SVG GitHub @devcraftid
├── .gitignore
└── README.md
```

---

## Ringkasan Menjalankan Setiap Project

### 1. Monitoring-Wifi (Android Native)
1. Buka folder `Monitoring-Wifi/` menggunakan **Android Studio**.
2. Tunggu **Gradle Sync** selesai.
3. Jalankan di perangkat Android (USB Debugging aktif) atau Emulator.
4. Izinkan akses **Lokasi** (untuk membaca SSID WiFi) dan **Notifikasi** (Android 13+).

Lihat dokumentasi lengkap di [`Monitoring-Wifi/README.md`](./Monitoring-Wifi/README.md).

### 2. MyLife-APP (Web PWA + API)
```bash
cd MyLife-APP
cp .env.example .env
npm install
npm run build --workspace=packages/shared
npm run db:migrate
npm run dev
```
- Frontend PWA: `http://localhost:5173`
- Backend API: `http://localhost:4000` (`GET /api/health`)

Lihat dokumentasi lengkap di [`MyLife-APP/README.md`](./MyLife-APP/README.md).

### 3. NumBag (Outbound QR Bagging)
```bash
cd NumBag
npm install
npm run dev
```
- Aplikasi berjalan di `http://localhost:5173`.
- Build produksi: `npm run build` (output di `dist/`).

Lihat dokumentasi lengkap di [`NumBag/README.md`](./NumBag/README.md).

### 4. devcraftid (GitHub Profile)
Berisi `README.md` dan aset banner/avatar SVG di `devcraftid/assets/`.

---

## Catatan

- File sensitif seperti `.env`, data lokal (`pglite/`), dependensi (`node_modules/`), dan hasil build (`dist/`, `build/`, `.gradle/`) tidak disertakan di repository.
- Setiap project memiliki konfigurasi dan panduan lengkap di dalam folder masing-masing.

# TP-Link WiFi Monitor (Android Native - Kotlin)

Aplikasi Android Native (Kotlin + Jetpack Compose + Material 3) untuk memantau secara **realtime siapa saja yang sedang terhubung ke WiFi TP-Link** tanpa harus terus membuka browser.

## Fitur Utama

- **Dashboard Realtime**: Menampilkan status koneksi live, SSID WiFi aktif, countdown auto-refresh, jumlah perangkat **Aktif / Dikenal / Asing**, dan tombol refresh manual.
- **3 Mode Sumber Data**:
  1. **Router TP-Link**: Mengambil daftar klien langsung dari halaman admin router TP-Link (mendukung firmware klasik `TL-WR` series via DHCP/Wireless list serta probe `/cgi?5` RPC untuk beberapa model Archer).
  2. **Scan WiFi Lokal**: Pemindaian subnet `/24` langsung dari HP tanpa login router (cocok untuk semua seri Archer, TL-WR, dan Deco).
  3. **Mode Demo**: Simulasi realtime agar Anda bisa mencoba tampilan, filter, notifikasi, dan riwayat sebelum menghubungkan router.
- **Tab Web Router (Built-in WebView)**: Jika router TP-Link Anda (Archer AX / Deco / firmware v6+) memakai login terenkripsi modern yang tidak mengizinkan pembacaan API langsung, halaman admin `http://192.168.0.1` tetap bisa dibuka langsung di dalam aplikasi.
- **Alias & Tagging Perangkat**: Ketuk perangkat untuk memberi nama alias (mis. `HP Adik`, `Laptop Kerja`) dan tandai sebagai **Dikenal** atau **Asing**. Tersimpan lokal di HP.
- **Notifikasi Perangkat Baru**: Peringatan otomatis (Android notification) setiap kali ada perangkat baru terhubung ke WiFi.
- **Riwayat Koneksi**: Log perangkat yang masuk & keluar WiFi beserta waktu dan alamat IP.
- **Pencarian & Filter**: Cari berdasarkan nama, IP, MAC, atau merek vendor, lalu filter (`Semua`, `Asing`, `Dikenal`, `Online`).
- **Deteksi Merek Otomatis (OUI Lookup)**: Mengenali vendor umum seperti TP-Link, Apple, Samsung, Xiaomi, OPPO, Realme, Vivo, Huawei, Intel, ASUS, Google, dan penanda `Private MAC`.

## Struktur Proyek

```text
app/src/main/java/com/example/wifimonitor/
├── MainActivity.kt                     # Entry point, permission handler, bottom navigation
├── data/
│   ├── local/DevicePreferences.kt      # Penyimpanan konfigurasi, alias perangkat, & riwayat
│   ├── model/Models.kt                 # Model data & state
│   └── network/
│       ├── TpLinkRouterClient.kt       # Integrasi halaman admin TP-Link (Legacy & CGI)
│       ├── LanScanner.kt               # Scanner WiFi lokal (/24) paralel
│       ├── WifiInfoProvider.kt         # Pembaca SSID, gateway IP, dan info WiFi aktif
│       ├── MacVendorLookup.kt          # Lookup OUI vendor & inferensi tipe perangkat
│       └── DemoDataSource.kt           # Data simulasi realtime
├── notifications/
│   └── DeviceAlertNotifier.kt          # Notifikasi lokal perangkat baru
└── ui/
    ├── WifiMonitorViewModel.kt         # Loop polling realtime, diff event, state management
    ├── theme/Theme.kt                  # Tema gelap Material 3
    └── screens/
        ├── MonitorScreen.kt            # Dashboard & daftar perangkat + dialog detail
        ├── HistoryScreen.kt            # Riwayat koneksi masuk/keluar
        ├── RouterWebScreen.kt          # WebView halaman admin TP-Link
        └── SettingsScreen.kt           # Pengaturan router, mode, interval, notifikasi
```

## Download APK

File APK siap install tersedia di:
- [`releases/TP-Link-WiFi-Monitor-v1.0.0.apk`](releases/TP-Link-WiFi-Monitor-v1.0.0.apk) (Debug APK, v1.0.0, ~16.6 MB, Android 7.0+ / minSdk 24)

## Cara Menjalankan (Android Studio)

1. Buka **Android Studio** (disarankan versi Ladybug / terbaru).
2. Pilih **Open** lalu arahkan ke folder proyek ini (`Monitoring-Wifi`).
3. Tunggu **Gradle Sync** selesai (jika menggunakan JDK 25, gunakan Gradle 9.x seperti 9.8.2).
4. Sambungkan HP Android (USB Debugging aktif) atau jalankan Emulator, lalu klik **Run**.
5. Saat pertama kali dibuka:
   - Izinkan akses **Lokasi** (diperlukan Android untuk membaca SSID WiFi) dan **Notifikasi** (Android 13+).
   - Buka tab **Pengaturan**, pastikan **IP Router** sesuai (bisa tekan tombol deteksi Gateway otomatis), isi username/password admin TP-Link, lalu **Simpan & Terapkan**.

## Catatan Keamanan & Kompatibilitas

- `network_security_config.xml` mengizinkan HTTP lokal (`cleartextTrafficPermitted="true"`) agar aplikasi dapat mengakses halaman admin lokal router seperti `http://192.168.0.1`.
- Username & password router hanya disimpan secara lokal di perangkat Anda (`SharedPreferences`).
- Pada Android 10+, akses baca `/proc/net/arp` dibatasi oleh sistem operasi; karena itu untuk mode **Scan WiFi Lokal**, MAC address mungkin tidak selalu tampil di HP non-root. Untuk daftar MAC paling akurat, gunakan mode **Router TP-Link** atau tab **Web Router**.

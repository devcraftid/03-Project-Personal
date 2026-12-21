# TP-Link WiFi Monitor (Android Native - Kotlin)

Aplikasi Android Native (Kotlin + Jetpack Compose + Material 3) untuk memantau secara **realtime siapa saja yang sedang terhubung ke WiFi TP-Link** tanpa harus terus membuka browser.

## Fitur Utama

- **Dashboard Realtime**: Menampilkan status koneksi live, SSID WiFi aktif, countdown auto-refresh, jumlah perangkat **Aktif / Dikenal / Asing**, dan tombol refresh manual.
- **100% Native Di Dalam Aplikasi (Tanpa WebView & Tanpa Mode Demo)**:
  1. **Scan WiFi Lokal (Default)**: Pemindaian subnet `/24` multi-protokol langsung dari HP tanpa login router dan tanpa membuka website — menggabungkan **ICMP ping**, **TCP multi-port probe** (deteksi layanan iPhone, Windows/SMB, Google Cast/TV, Printer, IP Camera, IoT, SSH, NAS), **SSDP / UPnP multicast discovery**, **NetBIOS Name Query (UDP 137)**, reverse DNS, serta pembacaan latensi (`ms`).
  2. **Router (ZTE F672Y / TP-Link)**: Auto-deteksi **ZTE WebUI v3 (F672Y)** di `http://192.168.1.1` dengan login resmi SHA-256 + session token untuk membaca daftar perangkat (MAC asli) & **Blokir Real**, sekaligus tetap mendukung TP-Link klasik (`TL-WR`) dan CGI RPC.
- **Daftar Perangkat Terblokir**: Filter/tab **Diblokir** di dashboard menampilkan seluruh perangkat yang diblokir (termasuk yang sudah terputus/offline) lengkap dengan tombol **Buka** untuk membuka blokir langsung di router.
- **Blokir / Buka Blokir Real di Router**: Tombol **Blokir di Router** di detail perangkat mengirim aturan MAC Filter langsung ke router (`192.168.1.1`) via TP-Link Legacy (`userRpm/WlanMacFilterRpm.htm`) atau CGI RPC (`/cgi?3`/`/cgi?4`). Status hanya ditandai **Diblokir** jika router benar-benar menerima perintah.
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
│       ├── TpLinkRouterClient.kt       # Auto-deteksi ZTE/TP-Link & integrasi admin router
│       ├── ZteRouterClient.kt          # Client native ZTE F672Y (SHA-256 token + MAC Filter)
│       ├── LanScanner.kt               # Scanner WiFi lokal (/24) paralel
│       ├── WifiInfoProvider.kt         # Pembaca SSID, gateway IP, dan info WiFi aktif
│       └── MacVendorLookup.kt          # Lookup OUI vendor & inferensi tipe perangkat
├── notifications/
│   └── DeviceAlertNotifier.kt          # Notifikasi lokal perangkat baru
└── ui/
    ├── WifiMonitorViewModel.kt         # Loop polling realtime, diff event, state management
    ├── theme/Theme.kt                  # Tema gelap Material 3
    └── screens/
        ├── MonitorScreen.kt            # Dashboard & daftar perangkat + dialog detail
        ├── HistoryScreen.kt            # Riwayat koneksi masuk/keluar
        └── SettingsScreen.kt           # Pengaturan router, mode, interval, notifikasi
```

## Download APK

File APK siap install tersedia di:
- [`releases/TP-Link-WiFi-Monitor-v1.7.0.apk`](releases/TP-Link-WiFi-Monitor-v1.7.0.apk) (Debug APK, v1.7.0, ~16.6 MB, Android 7.0+ / minSdk 24)

## Cara Menjalankan (Android Studio)

1. Buka **Android Studio** (disarankan versi Ladybug / terbaru).
2. Pilih **Open** lalu arahkan ke folder proyek ini (`Monitoring-Wifi`).
3. Tunggu **Gradle Sync** selesai (jika menggunakan JDK 25, gunakan Gradle 9.x seperti 9.8.2).
4. Sambungkan HP Android (USB Debugging aktif) atau jalankan Emulator, lalu klik **Run**.
5. Saat pertama kali dibuka:
   - Izinkan akses **Lokasi** (diperlukan Android untuk membaca SSID WiFi) dan **Notifikasi** (Android 13+).
   - Buka tab **Pengaturan**, pastikan **IP Router** sesuai (bisa tekan tombol deteksi Gateway otomatis), isi username/password admin TP-Link, lalu **Simpan & Terapkan**.

## Catatan Keamanan & Kompatibilitas

- `network_security_config.xml` mengizinkan HTTP lokal (`cleartextTrafficPermitted="true"`) agar aplikasi dapat mengakses halaman admin lokal router seperti `http://192.168.1.1`.
- Username & password router hanya disimpan secara lokal di perangkat Anda (`SharedPreferences`).
- Pada Android 10+, akses baca `/proc/net/arp` dibatasi oleh sistem operasi; karena itu untuk mode **Scan WiFi Lokal**, MAC address mungkin tidak selalu tampil di HP non-root. Untuk daftar MAC paling akurat, gunakan mode **Router TP-Link** atau tab **Web Router**.

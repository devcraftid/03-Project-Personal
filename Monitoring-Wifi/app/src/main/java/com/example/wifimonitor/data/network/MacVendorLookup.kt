package com.example.wifimonitor.data.network

import com.example.wifimonitor.data.model.DeviceType

object MacVendorLookup {

    private val ouiMap = mapOf(
        // TP-Link
        "00:0A:EB" to "TP-Link",
        "14:CC:20" to "TP-Link",
        "18:D6:C7" to "TP-Link",
        "30:B5:C2" to "TP-Link",
        "50:C7:BF" to "TP-Link",
        "60:32:B1" to "TP-Link",
        "64:70:02" to "TP-Link",
        "98:DA:C4" to "TP-Link",
        "B0:4E:26" to "TP-Link",
        "C0:06:C3" to "TP-Link",
        "E8:48:B8" to "TP-Link",
        "F4:F2:6D" to "TP-Link",

        // Apple
        "00:1C:B3" to "Apple",
        "28:CF:E9" to "Apple",
        "3C:15:C2" to "Apple",
        "40:B3:95" to "Apple",
        "60:F8:1D" to "Apple",
        "70:56:81" to "Apple",
        "84:38:35" to "Apple",
        "A4:5E:60" to "Apple",
        "AC:BC:32" to "Apple",
        "B8:E8:56" to "Apple",
        "D0:81:7A" to "Apple",
        "F0:18:98" to "Apple",

        // Samsung
        "00:12:47" to "Samsung",
        "10:1D:C0" to "Samsung",
        "24:4B:81" to "Samsung",
        "34:23:BA" to "Samsung",
        "50:32:75" to "Samsung",
        "64:B3:10" to "Samsung",
        "78:47:1D" to "Samsung",
        "8C:71:F8" to "Samsung",
        "A8:06:00" to "Samsung",
        "BC:14:85" to "Samsung",
        "D0:22:BE" to "Samsung",
        "F4:7B:5E" to "Samsung",

        // Xiaomi / Redmi / POCO
        "00:9E:C8" to "Xiaomi",
        "18:59:36" to "Xiaomi",
        "28:6C:07" to "Xiaomi",
        "34:CE:00" to "Xiaomi",
        "50:64:2B" to "Xiaomi",
        "64:09:80" to "Xiaomi",
        "74:23:44" to "Xiaomi",
        "7C:1D:D9" to "Xiaomi",
        "8C:BE:BE" to "Xiaomi",
        "B0:E2:35" to "Xiaomi",
        "C4:0B:CB" to "Xiaomi",
        "F8:A4:5F" to "Xiaomi",

        // OPPO / Realme / OnePlus
        "18:87:96" to "OPPO",
        "24:09:95" to "OPPO",
        "38:A4:ED" to "OPPO",
        "6C:C7:EC" to "OPPO",
        "88:C3:97" to "OPPO",
        "A4:D9:31" to "OPPO",
        "C8:58:C0" to "Realme",
        "94:65:2D" to "OnePlus",

        // Vivo
        "0C:60:76" to "Vivo",
        "2C:26:17" to "Vivo",
        "44:01:BB" to "Vivo",
        "74:E2:8C" to "Vivo",
        "AC:B3:13" to "Vivo",
        "D8:9E:61" to "Vivo",

        // Huawei / Honor
        "00:E0:FC" to "Huawei",
        "20:A6:80" to "Huawei",
        "48:46:FB" to "Huawei",
        "70:72:3C" to "Huawei",
        "A4:99:47" to "Huawei",
        "D4:6A:A8" to "Huawei",

        // Intel / Laptop WiFi cards
        "00:1B:77" to "Intel",
        "34:13:E8" to "Intel",
        "48:51:B7" to "Intel",
        "64:80:99" to "Intel",
        "80:86:F2" to "Intel",
        "A4:4E:31" to "Intel",
        "D8:F2:CA" to "Intel",

        // Asus / Realtek / IoT
        "04:D4:C4" to "ASUS",
        "18:31:BF" to "ASUS",
        "2C:FD:A1" to "ASUS",
        "24:0A:C4" to "Espressif IoT",
        "30:AE:A4" to "Espressif IoT",
        "A0:20:A6" to "Espressif IoT",
        "DC:A6:32" to "Raspberry Pi",
        "B8:27:EB" to "Raspberry Pi",
        "F8:0F:F9" to "Google",
        "54:60:09" to "Google"
    )

    fun normalizeMac(raw: String): String {
        val cleaned = raw.trim().replace("-", ":").uppercase()
        return if (cleaned.matches(Regex("^([0-9A-F]{2}:){5}[0-9A-F]{2}$"))) cleaned else ""
    }

    fun lookupVendor(macAddress: String): String {
        val normalized = normalizeMac(macAddress)
        if (normalized.isEmpty()) return ""
        val prefix = normalized.substring(0, 8)
        ouiMap[prefix]?.let { return it }

        // Cek bit locally-administered (randomized MAC pada Android/iOS modern)
        val firstByte = normalized.substring(0, 2).toIntOrNull(16) ?: return ""
        return if ((firstByte and 0x02) != 0) "Private MAC (HP/Tablet)" else ""
    }

    fun inferDeviceType(hostname: String, vendor: String, isRouter: Boolean): DeviceType {
        if (isRouter) return DeviceType.ROUTER
        val text = "$hostname $vendor".lowercase()
        return when {
            text.contains("iphone") || text.contains("android") ||
                text.contains("galaxy") || text.contains("redmi") ||
                text.contains("poco") || text.contains("xiaomi") ||
                text.contains("oppo") || text.contains("vivo") ||
                text.contains("realme") || text.contains("oneplus") ||
                text.contains("private mac") -> DeviceType.PHONE

            text.contains("ipad") || text.contains("tab") || text.contains("tablet") ->
                DeviceType.TABLET

            text.contains("macbook") || text.contains("desktop") ||
                text.contains("laptop") || text.contains("pc") ||
                text.contains("intel") || text.contains("thinkpad") ||
                text.contains("win-") || text.contains("asus") -> DeviceType.LAPTOP

            text.contains("tv") || text.contains("espressif") ||
                text.contains("chromecast") || text.contains("raspberry") ||
                text.contains("cam") || text.contains("iot") -> DeviceType.TV_IOT

            else -> DeviceType.UNKNOWN
        }
    }
}

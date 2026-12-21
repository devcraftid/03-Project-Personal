package com.example.wifimonitor.data.model

enum class ConnectionMode(val label: String, val description: String) {
    LAN_SCAN(
        label = "Scan WiFi Lokal",
        description = "Pindai semua perangkat aktif secara realtime di jaringan WiFi yang sama tanpa login router"
    ),
    TPLINK_ROUTER(
        label = "Router (ZTE / TP-Link)",
        description = "Login langsung ke router ZTE F672Y / TP-Link (192.168.1.1) untuk daftar perangkat + MAC asli & blokir real"
    )
}

enum class DeviceType {
    PHONE,
    LAPTOP,
    TABLET,
    ROUTER,
    TV_IOT,
    UNKNOWN
}

enum class DeviceFilter(val label: String) {
    ALL("Semua"),
    UNKNOWN("Asing"),
    KNOWN("Dikenal"),
    ONLINE("Online"),
    BLOCKED("Diblokir")
}

enum class EventType {
    JOINED,
    LEFT,
    BLOCKED,
    UNBLOCKED
}

data class ConnectedDevice(
    val id: String,              // MAC jika ada, selain itu IP
    val ipAddress: String,
    val macAddress: String = "",
    val hostname: String = "",
    val alias: String = "",
    val vendor: String = "",
    val connectionType: String = "WiFi", // WiFi 2.4G / WiFi 5G / LAN / WiFi
    val signalInfo: String = "",
    val leaseTime: String = "",
    val isKnown: Boolean = false,
    val isBlocked: Boolean = false,
    val isOnline: Boolean = true,
    val isRouter: Boolean = false,
    val isCurrentPhone: Boolean = false,
    val lastSeenMillis: Long = System.currentTimeMillis(),
    val deviceType: DeviceType = DeviceType.UNKNOWN
) {
    val displayName: String
        get() = when {
            alias.isNotBlank() -> alias
            hostname.isNotBlank() && hostname != "Unknown" -> hostname
            isRouter -> "Router TP-Link"
            isCurrentPhone -> "HP Ini"
            vendor.isNotBlank() -> "Perangkat $vendor"
            else -> "Perangkat $ipAddress"
        }
}

data class DeviceMeta(
    val alias: String = "",
    val isKnown: Boolean = false
)

data class DeviceEvent(
    val id: String,
    val deviceName: String,
    val deviceKey: String,
    val ipAddress: String,
    val type: EventType,
    val timestampMillis: Long
)

data class BlockedDeviceEntry(
    val macAddress: String,
    val name: String,
    val ipAddress: String = "-",
    val blockedAtMillis: Long = System.currentTimeMillis()
)

data class RouterConfig(
    val routerIp: String = "192.168.1.1",
    val username: String = "admin",
    val password: String = "",
    val mode: ConnectionMode = ConnectionMode.LAN_SCAN,
    val refreshIntervalSeconds: Int = 5,
    val autoRefreshEnabled: Boolean = true,
    val notifyOnNewDevice: Boolean = true
) {
    val baseUrl: String
        get() {
            val trimmed = routerIp.trim().removeSuffix("/")
            return if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                trimmed
            } else {
                "http://$trimmed"
            }
        }
}

data class WifiNetworkInfo(
    val ssid: String = "-",
    val gatewayIp: String = "-",
    val phoneIp: String = "-",
    val linkSpeedMbps: Int = 0,
    val rssi: Int = 0,
    val isConnectedToWifi: Boolean = false
)

sealed interface ScanOutcome {
    data class Success(
        val devices: List<ConnectedDevice>,
        val sourceLabel: String,
        val detailMessage: String = ""
    ) : ScanOutcome

    data class Failure(
        val message: String,
        val suggestWebView: Boolean = false,
        val suggestLanScan: Boolean = true
    ) : ScanOutcome
}

sealed interface BlockOutcome {
    data class Success(val message: String) : BlockOutcome
    data class Failure(val message: String) : BlockOutcome
}

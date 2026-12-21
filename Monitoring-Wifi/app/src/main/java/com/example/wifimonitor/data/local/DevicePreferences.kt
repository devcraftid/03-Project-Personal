package com.example.wifimonitor.data.local

import android.content.Context
import android.content.SharedPreferences
import com.example.wifimonitor.data.model.ConnectionMode
import com.example.wifimonitor.data.model.DeviceEvent
import com.example.wifimonitor.data.model.DeviceMeta
import com.example.wifimonitor.data.model.EventType
import com.example.wifimonitor.data.model.RouterConfig
import org.json.JSONArray
import org.json.JSONObject

class DevicePreferences(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadConfig(): RouterConfig {
        val modeName = prefs.getString(KEY_MODE, ConnectionMode.LAN_SCAN.name)
        val mode = runCatching { ConnectionMode.valueOf(modeName ?: "") }
            .getOrDefault(ConnectionMode.LAN_SCAN)

        return RouterConfig(
            routerIp = prefs.getString(KEY_ROUTER_IP, "192.168.1.1") ?: "192.168.1.1",
            username = prefs.getString(KEY_USERNAME, "admin") ?: "admin",
            password = prefs.getString(KEY_PASSWORD, "") ?: "",
            mode = mode,
            refreshIntervalSeconds = prefs.getInt(KEY_REFRESH_INTERVAL, 5).coerceIn(3, 60),
            autoRefreshEnabled = prefs.getBoolean(KEY_AUTO_REFRESH, true),
            notifyOnNewDevice = prefs.getBoolean(KEY_NOTIFY_NEW, true)
        )
    }

    fun saveConfig(config: RouterConfig) {
        prefs.edit()
            .putString(KEY_ROUTER_IP, config.routerIp.trim())
            .putString(KEY_USERNAME, config.username.trim())
            .putString(KEY_PASSWORD, config.password)
            .putString(KEY_MODE, config.mode.name)
            .putInt(KEY_REFRESH_INTERVAL, config.refreshIntervalSeconds)
            .putBoolean(KEY_AUTO_REFRESH, config.autoRefreshEnabled)
            .putBoolean(KEY_NOTIFY_NEW, config.notifyOnNewDevice)
            .apply()
    }

    fun loadDeviceMetaMap(): Map<String, DeviceMeta> {
        val raw = prefs.getString(KEY_DEVICE_META, null) ?: return emptyMap()
        return runCatching {
            val json = JSONObject(raw)
            val result = mutableMapOf<String, DeviceMeta>()
            json.keys().forEach { key ->
                val obj = json.optJSONObject(key) ?: return@forEach
                result[key] = DeviceMeta(
                    alias = obj.optString("alias", ""),
                    isKnown = obj.optBoolean("isKnown", false)
                )
            }
            result
        }.getOrDefault(emptyMap())
    }

    fun saveDeviceMeta(deviceId: String, meta: DeviceMeta) {
        val current = loadDeviceMetaMap().toMutableMap()
        current[deviceId.lowercase()] = meta
        val json = JSONObject()
        current.forEach { (key, value) ->
            json.put(
                key,
                JSONObject()
                    .put("alias", value.alias)
                    .put("isKnown", value.isKnown)
            )
        }
        prefs.edit().putString(KEY_DEVICE_META, json.toString()).apply()
    }

    fun loadEvents(): List<DeviceEvent> {
        val raw = prefs.getString(KEY_EVENTS, null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.optJSONObject(i) ?: continue
                    val type = runCatching {
                        EventType.valueOf(obj.optString("type", EventType.JOINED.name))
                    }.getOrDefault(EventType.JOINED)
                    add(
                        DeviceEvent(
                            id = obj.optString("id"),
                            deviceName = obj.optString("deviceName"),
                            deviceKey = obj.optString("deviceKey"),
                            ipAddress = obj.optString("ipAddress"),
                            type = type,
                            timestampMillis = obj.optLong("timestampMillis")
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    fun saveEvents(events: List<DeviceEvent>) {
        val array = JSONArray()
        events.take(MAX_EVENTS).forEach { event ->
            array.put(
                JSONObject()
                    .put("id", event.id)
                    .put("deviceName", event.deviceName)
                    .put("deviceKey", event.deviceKey)
                    .put("ipAddress", event.ipAddress)
                    .put("type", event.type.name)
                    .put("timestampMillis", event.timestampMillis)
            )
        }
        prefs.edit().putString(KEY_EVENTS, array.toString()).apply()
    }

    fun loadBlockedMacs(): Set<String> {
        val stored = prefs.getStringSet(KEY_BLOCKED_MACS, emptySet()).orEmpty()
        return stored.map { it.uppercase() }.toSet()
    }

    fun setMacBlocked(mac: String, blocked: Boolean) {
        val normalized = mac.trim().uppercase()
        if (normalized.isBlank()) return
        val updated = loadBlockedMacs().toMutableSet()
        if (blocked) updated.add(normalized) else updated.remove(normalized)
        prefs.edit().putStringSet(KEY_BLOCKED_MACS, updated).apply()
    }

    companion object {
        private const val PREFS_NAME = "wifi_monitor_prefs"
        private const val KEY_ROUTER_IP = "router_ip"
        private const val KEY_USERNAME = "username"
        private const val KEY_PASSWORD = "password"
        private const val KEY_MODE = "connection_mode"
        private const val KEY_REFRESH_INTERVAL = "refresh_interval"
        private const val KEY_AUTO_REFRESH = "auto_refresh"
        private const val KEY_NOTIFY_NEW = "notify_new"
        private const val KEY_DEVICE_META = "device_meta"
        private const val KEY_EVENTS = "device_events"
        private const val KEY_BLOCKED_MACS = "blocked_macs"
        private const val MAX_EVENTS = 80
    }
}

package com.example.wifimonitor.data.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.wifi.WifiManager
import com.example.wifimonitor.data.model.WifiNetworkInfo

class WifiInfoProvider(private val context: Context) {

    @Suppress("DEPRECATION")
    fun getCurrentWifiInfo(): WifiNetworkInfo {
        val connectivityManager =
            context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return WifiNetworkInfo()

        val activeNetwork = connectivityManager.activeNetwork
        val capabilities = activeNetwork?.let { connectivityManager.getNetworkCapabilities(it) }
        val isWifi = capabilities?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true

        if (!isWifi) {
            return WifiNetworkInfo(isConnectedToWifi = false)
        }

        val wifiManager =
            context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
                ?: return WifiNetworkInfo(isConnectedToWifi = true)

        val connectionInfo = wifiManager.connectionInfo
        val dhcpInfo = wifiManager.dhcpInfo

        val rawSsid = connectionInfo?.ssid.orEmpty()
        val ssid = when {
            rawSsid.isBlank() || rawSsid == "<unknown ssid>" -> "WiFi Terhubung"
            else -> rawSsid.trim('"')
        }

        val phoneIp = intToIp(dhcpInfo?.ipAddress ?: 0)
        val gatewayIp = intToIp(dhcpInfo?.gateway ?: 0)

        return WifiNetworkInfo(
            ssid = ssid,
            gatewayIp = gatewayIp.ifBlank { "192.168.1.1" },
            phoneIp = phoneIp.ifBlank { "-" },
            linkSpeedMbps = connectionInfo?.linkSpeed ?: 0,
            rssi = connectionInfo?.rssi ?: 0,
            isConnectedToWifi = true
        )
    }

    private fun intToIp(value: Int): String {
        if (value == 0) return ""
        return "${value and 0xFF}.${value shr 8 and 0xFF}.${value shr 16 and 0xFF}.${value shr 24 and 0xFF}"
    }
}

package com.example.wifimonitor.data.network

import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.ScanOutcome
import com.example.wifimonitor.data.model.WifiNetworkInfo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.coroutines.withContext
import java.io.File
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket

/**
 * Scanner jaringan WiFi lokal langsung dari HP Android (tanpa perlu login ke router).
 * Cocok sebagai alternatif universal untuk semua model TP-Link (Archer, TL-WR, Deco).
 */
class LanScanner {

    suspend fun scanLocalNetwork(networkInfo: WifiNetworkInfo): ScanOutcome = withContext(Dispatchers.IO) {
        if (!networkInfo.isConnectedToWifi || !networkInfo.phoneIp.contains(".")) {
            return@withContext ScanOutcome.Failure(
                message = "HP belum terhubung ke jaringan WiFi. Sambungkan ke WiFi TP-Link lalu coba lagi.",
                suggestLanScan = false
            )
        }

        val prefix = networkInfo.phoneIp.substringBeforeLast(".")
        val arpTable = readArpTable()
        val semaphore = Semaphore(40)

        val discovered = coroutineScope {
            (1..254).map { host ->
                async {
                    semaphore.withPermit {
                        val ip = "$prefix.$host"
                        val isSelf = ip == networkInfo.phoneIp
                        val isGateway = ip == networkInfo.gatewayIp

                        val reachable = if (isSelf || isGateway) {
                            true
                        } else {
                            isHostAlive(ip, arpTable.containsKey(ip))
                        }

                        if (!reachable) return@withPermit null

                        val mac = arpTable[ip].orEmpty()
                        val hostname = resolveHostname(ip, isSelf, isGateway)
                        val vendor = when {
                            isGateway && mac.isBlank() -> "TP-Link"
                            else -> MacVendorLookup.lookupVendor(mac)
                        }

                        ConnectedDevice(
                            id = mac.ifBlank { ip }.lowercase(),
                            ipAddress = ip,
                            macAddress = mac,
                            hostname = hostname,
                            vendor = vendor,
                            connectionType = if (isGateway) "Gateway" else "WiFi",
                            isRouter = isGateway,
                            isCurrentPhone = isSelf,
                            isKnown = isGateway || isSelf,
                            isOnline = true,
                            deviceType = MacVendorLookup.inferDeviceType(hostname, vendor, isGateway)
                        )
                    }
                }
            }.awaitAll().filterNotNull()
        }

        val sorted = discovered.sortedWith(
            compareByDescending<ConnectedDevice> { it.isRouter }
                .thenByDescending { it.isCurrentPhone }
                .thenBy { ipToInt(it.ipAddress) }
        )

        ScanOutcome.Success(
            devices = sorted,
            sourceLabel = "Scan WiFi Lokal ($prefix.0/24)",
            detailMessage = "${sorted.size} perangkat aktif merespons"
        )
    }

    private fun isHostAlive(ip: String, knownInArp: Boolean): Boolean {
        if (knownInArp) return true

        val reachable = runCatching {
            InetAddress.getByName(ip).isReachable(280)
        }.getOrDefault(false)
        if (reachable) return true

        // Probe cepat port umum (HTTP, HTTPS, Apple lockdown, Android ADB/cast)
        val ports = intArrayOf(80, 443, 62078, 8009, 5353, 554)
        for (port in ports) {
            if (isTcpPortOpen(ip, port, 110)) return true
        }
        return false
    }

    private fun isTcpPortOpen(ip: String, port: Int, timeoutMs: Int): Boolean {
        return runCatching {
            Socket().use { socket ->
                socket.connect(InetSocketAddress(ip, port), timeoutMs)
                true
            }
        }.getOrDefault(false)
    }

    private fun resolveHostname(ip: String, isSelf: Boolean, isGateway: Boolean): String {
        if (isGateway) return "Router TP-Link"
        if (isSelf) return "HP Ini"
        return runCatching {
            val host = InetAddress.getByName(ip).canonicalHostName
            if (host == ip) "" else host
        }.getOrDefault("")
    }

    private fun readArpTable(): Map<String, String> {
        val result = mutableMapOf<String, String>()
        runCatching {
            val file = File("/proc/net/arp")
            if (!file.exists() || !file.canRead()) return emptyMap()
            file.forEachLine { line ->
                val parts = line.trim().split(Regex("\\s+"))
                if (parts.size >= 4) {
                    val ip = parts[0]
                    val mac = MacVendorLookup.normalizeMac(parts[3])
                    if (ip.matches(Regex("""^\d{1,3}(\.\d{1,3}){3}$""")) &&
                        mac.isNotBlank() &&
                        mac != "00:00:00:00:00:00"
                    ) {
                        result[ip] = mac
                    }
                }
            }
        }
        return result
    }

    private fun ipToInt(ip: String): Long {
        val parts = ip.split(".")
        if (parts.size != 4) return 0L
        return parts.fold(0L) { acc, part ->
            (acc shl 8) + (part.toLongOrNull() ?: 0L)
        }
    }
}

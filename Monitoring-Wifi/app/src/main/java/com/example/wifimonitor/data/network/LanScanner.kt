package com.example.wifimonitor.data.network

import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.DeviceType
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
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.URL
import java.nio.charset.StandardCharsets

/**
 * Scanner jaringan WiFi lokal native multi-protokol (tanpa WebView / tanpa login router):
 * 1. ICMP / TCP multi-port probe + ukur latensi (ms)
 * 2. SSDP / UPnP M-SEARCH multicast discovery (Smart TV, Router, Cast, IoT)
 * 3. NetBIOS Name Query (UDP 137) untuk membaca nama komputer Windows/Samba
 * 4. Reverse DNS lookup & pembacaan tabel ARP (/proc/net/arp) bila tersedia
 */
class LanScanner {

    private data class PortSignature(
        val port: Int,
        val hintLabel: String,
        val inferredType: DeviceType
    )

    private val probePorts = listOf(
        PortSignature(62078, "Apple iOS", DeviceType.PHONE),
        PortSignature(8009, "Google Cast / TV", DeviceType.TV_IOT),
        PortSignature(8008, "Smart TV / Cast", DeviceType.TV_IOT),
        PortSignature(5555, "Android TV / ADB", DeviceType.TV_IOT),
        PortSignature(445, "Windows / SMB", DeviceType.LAPTOP),
        PortSignature(139, "PC / NetBIOS", DeviceType.LAPTOP),
        PortSignature(548, "macOS / AFP", DeviceType.LAPTOP),
        PortSignature(7000, "AirPlay", DeviceType.TV_IOT),
        PortSignature(9100, "Printer", DeviceType.TV_IOT),
        PortSignature(631, "Printer / IPP", DeviceType.TV_IOT),
        PortSignature(554, "IP Camera", DeviceType.TV_IOT),
        PortSignature(8554, "IP Camera", DeviceType.TV_IOT),
        PortSignature(1883, "IoT / Smart Home", DeviceType.TV_IOT),
        PortSignature(22, "SSH / Linux", DeviceType.LAPTOP),
        PortSignature(80, "Web / Router", DeviceType.UNKNOWN),
        PortSignature(443, "HTTPS Device", DeviceType.UNKNOWN),
        PortSignature(5000, "NAS / Media", DeviceType.TV_IOT)
    )

    suspend fun scanLocalNetwork(networkInfo: WifiNetworkInfo): ScanOutcome = withContext(Dispatchers.IO) {
        if (!networkInfo.isConnectedToWifi || !networkInfo.phoneIp.contains(".")) {
            return@withContext ScanOutcome.Failure(
                message = "HP belum terhubung ke jaringan WiFi. Sambungkan ke WiFi lalu coba lagi.",
                suggestLanScan = false
            )
        }

        val prefix = networkInfo.phoneIp.substringBeforeLast(".")
        val arpTable = readArpTable()

        // Jalankan SSDP multicast discovery paralel dengan pemindaian subnet /24
        val ssdpDevices = coroutineScope {
            val ssdpDeferred = async { discoverSsdpDevices(prefix) }
            val semaphore = Semaphore(48)

            val hostResults = (1..254).map { host ->
                async {
                    semaphore.withPermit {
                        val ip = "$prefix.$host"
                        val isSelf = ip == networkInfo.phoneIp
                        val isGateway = ip == networkInfo.gatewayIp
                        val inArp = arpTable.containsKey(ip)

                        var latencyMs = -1L
                        var matchedSignature: PortSignature? = null
                        var alive = isSelf || isGateway || inArp

                        if (!alive) {
                            val probe = probeHost(ip)
                            alive = probe.alive
                            latencyMs = probe.latencyMs
                            matchedSignature = probe.signature
                        } else if (!isSelf) {
                            // Ukur latensi cepat & deteksi layanan untuk host yang sudah diketahui
                            val quickProbe = probeFastPort(ip, if (isGateway) intArrayOf(80, 443) else intArrayOf(62078, 445, 8009, 80, 443))
                            latencyMs = quickProbe.latencyMs
                            matchedSignature = quickProbe.signature
                        }

                        if (!alive) return@withPermit null

                        val mac = arpTable[ip].orEmpty()
                        val dnsName = resolveHostname(ip, isSelf, isGateway)
                        val netbiosName = if (!isSelf && !isGateway && dnsName.isBlank()) {
                            queryNetBiosName(ip)
                        } else {
                            ""
                        }

                        val finalHost = when {
                            isGateway -> "Router Utama"
                            isSelf -> "HP Ini"
                            netbiosName.isNotBlank() -> netbiosName
                            dnsName.isNotBlank() -> dnsName
                            else -> ""
                        }

                        val vendor = when {
                            isGateway && mac.isBlank() -> "Gateway / Router"
                            mac.isNotBlank() -> MacVendorLookup.lookupVendor(mac)
                            matchedSignature != null && matchedSignature.hintLabel != "Web / Router" && matchedSignature.hintLabel != "HTTPS Device" ->
                                matchedSignature.hintLabel
                            else -> ""
                        }

                        val deviceType = when {
                            isGateway -> DeviceType.ROUTER
                            isSelf -> DeviceType.PHONE
                            matchedSignature != null && matchedSignature.inferredType != DeviceType.UNKNOWN ->
                                matchedSignature.inferredType
                            else -> MacVendorLookup.inferDeviceType(finalHost, vendor, false)
                        }

                        val signalInfo = if (latencyMs >= 0) "${latencyMs} ms" else ""

                        ConnectedDevice(
                            id = mac.ifBlank { ip }.lowercase(),
                            ipAddress = ip,
                            macAddress = mac,
                            hostname = finalHost,
                            vendor = vendor,
                            connectionType = if (isGateway) "Gateway" else "WiFi",
                            signalInfo = signalInfo,
                            isRouter = isGateway,
                            isCurrentPhone = isSelf,
                            isKnown = isGateway || isSelf,
                            isOnline = true,
                            deviceType = deviceType
                        )
                    }
                }
            }.awaitAll().filterNotNull()

            Pair(hostResults, ssdpDeferred.await())
        }

        val mergedMap = LinkedHashMap<String, ConnectedDevice>()
        ssdpDevices.first.forEach { device ->
            mergedMap[device.ipAddress] = device
        }

        // Gabungkan hasil SSDP / UPnP (menambah perangkat Smart TV / IoT & memperkaya nama)
        ssdpDevices.second.forEach { (ip, ssdpInfo) ->
            val existing = mergedMap[ip]
            if (existing != null) {
                val enrichedHost = existing.hostname.ifBlank { ssdpInfo.friendlyName }
                val enrichedVendor = existing.vendor.ifBlank { ssdpInfo.serverHint }
                val enrichedType = if (existing.deviceType == DeviceType.UNKNOWN) {
                    ssdpInfo.deviceType
                } else {
                    existing.deviceType
                }
                mergedMap[ip] = existing.copy(
                    hostname = enrichedHost,
                    vendor = enrichedVendor,
                    deviceType = enrichedType
                )
            } else {
                val mac = arpTable[ip].orEmpty()
                mergedMap[ip] = ConnectedDevice(
                    id = mac.ifBlank { ip }.lowercase(),
                    ipAddress = ip,
                    macAddress = mac,
                    hostname = ssdpInfo.friendlyName,
                    vendor = ssdpInfo.serverHint,
                    connectionType = "WiFi / UPnP",
                    isRouter = ip == networkInfo.gatewayIp,
                    isCurrentPhone = ip == networkInfo.phoneIp,
                    isKnown = ip == networkInfo.gatewayIp || ip == networkInfo.phoneIp,
                    isOnline = true,
                    deviceType = ssdpInfo.deviceType
                )
            }
        }

        val sorted = mergedMap.values.sortedWith(
            compareByDescending<ConnectedDevice> { it.isRouter }
                .thenByDescending { it.isCurrentPhone }
                .thenBy { ipToInt(it.ipAddress) }
        )

        val ssdpCount = ssdpDevices.second.size
        val detail = buildString {
            append("${sorted.size} perangkat aktif")
            if (ssdpCount > 0) append(" • $ssdpCount UPnP/IoT")
        }

        ScanOutcome.Success(
            devices = sorted,
            sourceLabel = "Scan Lokal ($prefix.0/24)",
            detailMessage = detail
        )
    }

    private fun probeHost(ip: String): ProbeResult {
        val start = System.currentTimeMillis()
        val icmpAlive = runCatching {
            InetAddress.getByName(ip).isReachable(260)
        }.getOrDefault(false)
        if (icmpAlive) {
            val elapsed = (System.currentTimeMillis() - start).coerceAtLeast(1L)
            val svc = probeFastPort(ip, intArrayOf(62078, 8009, 445, 80, 443))
            return ProbeResult(alive = true, latencyMs = elapsed, signature = svc.signature)
        }

        // Jika ICMP diblokir firewall HP/PC, cek port layanan umum
        for (sig in probePorts) {
            val t0 = System.currentTimeMillis()
            if (isTcpPortOpen(ip, sig.port, 95)) {
                val elapsed = (System.currentTimeMillis() - t0).coerceAtLeast(1L)
                return ProbeResult(alive = true, latencyMs = elapsed, signature = sig)
            }
        }

        return ProbeResult(alive = false, latencyMs = -1L, signature = null)
    }

    private fun probeFastPort(ip: String, ports: IntArray): ProbeResult {
        for (port in ports) {
            val sig = probePorts.firstOrNull { it.port == port }
            val t0 = System.currentTimeMillis()
            if (isTcpPortOpen(ip, port, 90)) {
                val elapsed = (System.currentTimeMillis() - t0).coerceAtLeast(1L)
                return ProbeResult(alive = true, latencyMs = elapsed, signature = sig)
            }
        }
        return ProbeResult(alive = false, latencyMs = -1L, signature = null)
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
        if (isGateway) return "Router Utama"
        if (isSelf) return "HP Ini"
        return runCatching {
            val host = InetAddress.getByName(ip).canonicalHostName
            if (host == ip) "" else host
        }.getOrDefault("")
    }

    /**
     * Kirim UDP NetBIOS Node Status Query (port 137) untuk mengambil nama PC/Windows/Samba.
     */
    private fun queryNetBiosName(ip: String): String {
        return runCatching {
            val packetData = byteArrayOf(
                0x80.toByte(), 0x94.toByte(), 0x00, 0x00, 0x00, 0x01, 0x00, 0x00,
                0x00, 0x00, 0x00, 0x00, 0x20, 0x43, 0x4B, 0x41,
                0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41,
                0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41,
                0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41, 0x41,
                0x41, 0x41, 0x41, 0x41, 0x41, 0x00, 0x00, 0x21,
                0x00, 0x01
            )
            DatagramSocket().use { socket ->
                socket.soTimeout = 200
                val address = InetAddress.getByName(ip)
                val sendPacket = DatagramPacket(packetData, packetData.size, address, 137)
                socket.send(sendPacket)

                val recvBuffer = ByteArray(1024)
                val recvPacket = DatagramPacket(recvBuffer, recvBuffer.size)
                socket.receive(recvPacket)

                // Header (12) + Query (38) + Answer header (6) + Num names (1) = offset 56
                val len = recvPacket.length
                if (len > 57) {
                    val numNames = recvBuffer[56].toInt() and 0xFF
                    if (numNames > 0 && len >= 57 + 18) {
                        val rawName = String(recvBuffer, 57, 15, StandardCharsets.US_ASCII)
                            .trim { it <= ' ' || it == '\u0000' }
                        if (rawName.isNotBlank() && rawName != "*") {
                            return rawName
                        }
                    }
                }
            }
            ""
        }.getOrDefault("")
    }

    /**
     * Kirim SSDP M-SEARCH multicast ke jaringan lokal untuk menemukan Smart TV, Router, Cast, IoT.
     */
    private fun discoverSsdpDevices(subnetPrefix: String): Map<String, SsdpInfo> {
        val found = mutableMapOf<String, SsdpInfo>()
        runCatching {
            val message = buildString {
                append("M-SEARCH * HTTP/1.1\r\n")
                append("HOST: 239.255.255.250:1900\r\n")
                append("MAN: \"ssdp:discover\"\r\n")
                append("MX: 1\r\n")
                append("ST: ssdp:all\r\n")
                append("\r\n")
            }.toByteArray(StandardCharsets.UTF_8)

            DatagramSocket().use { socket ->
                socket.soTimeout = 450
                val multicastAddr = InetAddress.getByName("239.255.255.250")
                socket.send(DatagramPacket(message, message.size, multicastAddr, 1900))

                val deadline = System.currentTimeMillis() + 1400L
                val buf = ByteArray(2048)
                while (System.currentTimeMillis() < deadline) {
                    try {
                        val packet = DatagramPacket(buf, buf.size)
                        socket.receive(packet)
                        val senderIp = packet.address.hostAddress.orEmpty()
                        if (!senderIp.startsWith("$subnetPrefix.")) continue

                        val response = String(packet.data, 0, packet.length, StandardCharsets.UTF_8)
                        val headers = parseHttpHeaders(response)
                        val server = headers["server"].orEmpty()
                        val st = headers["st"].orEmpty()
                        val friendlyName = parseLocationFriendlyName(headers["location"].orEmpty())

                        val hint = when {
                            server.contains("tp-link", true) -> "TP-Link"
                            server.contains("zte", true) -> "ZTE"
                            server.contains("huawei", true) -> "Huawei"
                            server.contains("samsung", true) -> "Samsung"
                            server.contains("lg", true) -> "LG"
                            server.contains("sony", true) -> "Sony"
                            server.contains("xiaomi", true) -> "Xiaomi"
                            server.contains("google", true) -> "Google Cast"
                            st.contains("dial", true) -> "Smart TV / Cast"
                            st.contains("InternetGatewayDevice", true) -> "Router"
                            else -> server.substringBefore("/").take(24)
                        }

                        val inferredType = when {
                            st.contains("InternetGatewayDevice", true) -> DeviceType.ROUTER
                            st.contains("MediaRenderer", true) || st.contains("dial", true) -> DeviceType.TV_IOT
                            server.contains("Windows", true) -> DeviceType.LAPTOP
                            else -> DeviceType.TV_IOT
                        }

                        val existing = found[senderIp]
                        if (existing == null || (existing.friendlyName.isBlank() && friendlyName.isNotBlank())) {
                            found[senderIp] = SsdpInfo(
                                friendlyName = friendlyName,
                                serverHint = hint,
                                deviceType = inferredType
                            )
                        }
                    } catch (_: SocketTimeoutException) {
                        // lanjutkan sampai batas waktu
                    }
                }
            }
        }
        return found
    }

    private fun parseHttpHeaders(raw: String): Map<String, String> {
        val map = mutableMapOf<String, String>()
        raw.lineSequence().drop(1).forEach { line ->
            val idx = line.indexOf(':')
            if (idx > 0) {
                val key = line.substring(0, idx).trim().lowercase()
                val value = line.substring(idx + 1).trim()
                map[key] = value
            }
        }
        return map
    }

    private fun parseLocationFriendlyName(locationUrl: String): String {
        if (locationUrl.isBlank()) return ""
        return runCatching {
            val conn = URL(locationUrl).openConnection().apply {
                connectTimeout = 250
                readTimeout = 300
            }
            val xml = conn.getInputStream().bufferedReader().use { it.readText() }
            val match = Regex("<friendlyName>([^<]{1,60})</friendlyName>", RegexOption.IGNORE_CASE)
                .find(xml)
            match?.groupValues?.get(1)?.trim().orEmpty()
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

    private data class ProbeResult(
        val alive: Boolean,
        val latencyMs: Long,
        val signature: PortSignature?
    )

    private data class SsdpInfo(
        val friendlyName: String,
        val serverHint: String,
        val deviceType: DeviceType
    )
}

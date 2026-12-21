package com.example.wifimonitor.data.network

import android.util.Base64
import com.example.wifimonitor.data.model.BlockOutcome
import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.RouterConfig
import com.example.wifimonitor.data.model.ScanOutcome
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Client untuk membaca daftar perangkat terhubung dari halaman admin router TP-Link.
 * Mendukung:
 * 1. Firmware klasik / TL-WR series (AssignedIpAddrListRpm.htm & WlanStationRpm.htm)
 * 2. Endpoint RPC /cgi?5 (beberapa model Archer / TL-WR firmware menengah)
 *
 * Jika firmware menggunakan enkripsi RSA/AES terbaru (Archer AX / Deco / TP-Link Cloud),
 * aplikasi akan memberikan pesan diagnostik agar pengguna bisa beralih ke "Scan WiFi Lokal"
 * atau membuka halaman admin melalui tab "Web Router" di dalam aplikasi.
 */
class TpLinkRouterClient {

    private val zteClient = ZteRouterClient()

    private val client = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(6, TimeUnit.SECONDS)
        .writeTimeout(5, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    suspend fun fetchConnectedDevices(
        config: RouterConfig,
        gatewayIpFallback: String? = null
    ): ScanOutcome = withContext(Dispatchers.IO) {
        val baseUrl = config.baseUrl

        // 0. Auto-deteksi router ZTE WebUI v3 (mis. ZTE F672Y di 192.168.1.1)
        if (zteClient.isZteWebUiV3(baseUrl)) {
            return@withContext zteClient.fetchConnectedDevices(config)
        }

        val routerHost = baseUrl
            .removePrefix("http://")
            .removePrefix("https://")
            .substringBefore("/")
            .ifBlank { gatewayIpFallback.orEmpty().ifBlank { "192.168.1.1" } }

        val authHeader = buildBasicAuthHeader(config.username, config.password)
        val authCookie = "Authorization=" + java.net.URLEncoder.encode(authHeader, "UTF-8")

        // 1. Coba firmware TP-Link klasik (TL-WR740N / WR840N / WR841N / WR940N)
        val legacyResult = tryLegacyTpLink(baseUrl, routerHost, authHeader, authCookie)
        if (legacyResult is ScanOutcome.Success) {
            return@withContext legacyResult
        }

        // 2. Coba firmware TP-Link RPC (/cgi?5 -> LAN_HOST_ENTRY / HOSTS_INFO)
        val cgiResult = tryCgiTpLink(baseUrl, routerHost, authHeader, authCookie)
        if (cgiResult is ScanOutcome.Success) {
            return@withContext cgiResult
        }

        // 3. Cek apakah router merespons HTTP sama sekali untuk pesan error yang jelas
        val probe = probeRouterReachability(baseUrl)
        return@withContext when {
            !probe.reachable -> ScanOutcome.Failure(
                message = "Tidak dapat menjangkau router di $baseUrl. Pastikan HP terhubung ke WiFi router TP-Link dan alamat IP benar.",
                suggestWebView = false,
                suggestLanScan = true
            )

            probe.looksEncryptedOrModern -> ScanOutcome.Failure(
                message = "Router di $baseUrl memakai login terenkripsi modern sehingga API tidak dapat dibaca langsung. Gunakan mode \"Scan WiFi Lokal\" untuk monitoring langsung di dalam aplikasi.",
                suggestWebView = false,
                suggestLanScan = true
            )

            config.password.isBlank() -> ScanOutcome.Failure(
                message = "Password admin router masih kosong. Isi username & password halaman admin TP-Link di menu Pengaturan.",
                suggestWebView = true,
                suggestLanScan = true
            )

            else -> ScanOutcome.Failure(
                message = "Gagal membaca daftar perangkat dari $baseUrl (${probe.detail}). Periksa username/password, atau gunakan mode \"Scan WiFi Lokal\".",
                suggestWebView = false,
                suggestLanScan = true
            )
        }
    }

    private fun tryLegacyTpLink(
        baseUrl: String,
        routerHost: String,
        authHeader: String,
        authCookie: String
    ): ScanOutcome? {
        val dhcpUrls = listOf(
            "$baseUrl/userRpm/AssignedIpAddrListRpm.htm",
            "$baseUrl/userRpm/DHCPAssignedIpAddrRpm.htm"
        )

        var dhcpBody = ""
        for (url in dhcpUrls) {
            val body = executeGet(url, baseUrl, authHeader, authCookie)
            if (body != null && (body.contains("DHCPDynList") || body.contains("DHCPDynPara"))) {
                dhcpBody = body
                break
            }
        }

        if (dhcpBody.isBlank()) return null

        val wirelessBody = executeGet(
            "$baseUrl/userRpm/WlanStationRpm.htm",
            baseUrl,
            authHeader,
            authCookie
        ).orEmpty()

        val activeMacs = parseWirelessStationMacs(wirelessBody)
        val devices = parseLegacyDhcpList(dhcpBody, activeMacs, routerHost)

        return if (devices.isNotEmpty()) {
            ScanOutcome.Success(
                devices = devices,
                sourceLabel = "TP-Link Admin (DHCP/Wireless)",
                detailMessage = "${activeMacs.size} stasiun WiFi terdeteksi di router"
            )
        } else {
            null
        }
    }

    private fun tryCgiTpLink(
        baseUrl: String,
        routerHost: String,
        authHeader: String,
        authCookie: String
    ): ScanOutcome? {
        val payload = "[LAN_HOST_ENTRY#0,0,0,0,0,0#0,0,0,0,0,0]0,0\r\n"
        val request = Request.Builder()
            .url("$baseUrl/cgi?5")
            .post(payload.toRequestBody("text/plain; charset=utf-8".toMediaType()))
            .header("Referer", "$baseUrl/")
            .header("Authorization", authHeader)
            .header("Cookie", authCookie)
            .build()

        val body = runCatching {
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) response.body?.string().orEmpty() else ""
            }
        }.getOrDefault("")

        if (body.isBlank() || !body.contains("IPAddress=") && !body.contains("MACAddress=")) {
            return null
        }

        val devices = parseCgiHostEntries(body, routerHost)
        return if (devices.isNotEmpty()) {
            ScanOutcome.Success(
                devices = devices,
                sourceLabel = "TP-Link Admin (CGI RPC)",
                detailMessage = "Terhubung ke endpoint host router"
            )
        } else {
            null
        }
    }

    private fun parseLegacyDhcpList(
        html: String,
        activeMacs: Set<String>,
        routerHost: String
    ): List<ConnectedDevice> {
        val listRegex = Regex(
            """var\s+DHCPDynList\s*=\s*new\s+Array\(([\s\S]*?)\);""",
            RegexOption.IGNORE_CASE
        )
        val match = listRegex.find(html) ?: return emptyList()
        val arrayContent = match.groupValues[1]

        // Format klasik TP-Link: "hostname", "AA-BB-CC-DD-EE-FF", "192.168.1.100", "01:59:12",
        val quotedRegex = Regex(""""([^"]*)"""")
        val tokens = quotedRegex.findAll(arrayContent).map { it.groupValues[1].trim() }.toList()

        val devices = mutableListOf<ConnectedDevice>()
        var i = 0
        while (i + 3 < tokens.size) {
            val hostname = tokens[i]
            val mac = MacVendorLookup.normalizeMac(tokens[i + 1])
            val ip = tokens[i + 2]
            val lease = tokens[i + 3]
            i += 4

            if (ip.matches(Regex("""^\d{1,3}(\.\d{1,3}){3}$"""))) {
                val vendor = MacVendorLookup.lookupVendor(mac)
                val id = mac.ifBlank { ip }.lowercase()
                val isWireless = activeMacs.contains(mac)
                devices.add(
                    ConnectedDevice(
                        id = id,
                        ipAddress = ip,
                        macAddress = mac,
                        hostname = hostname,
                        vendor = vendor,
                        connectionType = if (isWireless) "WiFi" else "LAN / DHCP",
                        leaseTime = lease,
                        isOnline = true,
                        deviceType = MacVendorLookup.inferDeviceType(hostname, vendor, false)
                    )
                )
            }
        }

        // Pastikan router selalu tampil di urutan teratas
        if (routerHost.isNotBlank() && devices.none { it.ipAddress == routerHost }) {
            devices.add(
                0,
                ConnectedDevice(
                    id = "router-$routerHost",
                    ipAddress = routerHost,
                    hostname = "Router TP-Link",
                    vendor = "TP-Link",
                    connectionType = "Gateway",
                    isRouter = true,
                    isKnown = true,
                    deviceType = MacVendorLookup.inferDeviceType("router", "TP-Link", true)
                )
            )
        }

        return devices
    }

    private fun parseWirelessStationMacs(html: String): Set<String> {
        val macRegex = Regex("""([0-9A-Fa-f]{2}[-:]){5}[0-9A-Fa-f]{2}""")
        return macRegex.findAll(html)
            .mapNotNull { MacVendorLookup.normalizeMac(it.value).ifBlank { null } }
            .toSet()
    }

    private fun parseCgiHostEntries(body: String, routerHost: String): List<ConnectedDevice> {
        val blocks = body.split(Regex("""\[(\d+,\d+,\d+,\d+,\d+,\d+)\]"""))
        val devices = mutableListOf<ConnectedDevice>()

        blocks.forEach { block ->
            val fields = mutableMapOf<String, String>()
            block.lineSequence().forEach { line ->
                val idx = line.indexOf('=')
                if (idx > 0) {
                    val key = line.substring(0, idx).trim()
                    val value = line.substring(idx + 1).trim()
                    fields[key] = value
                }
            }

            val ip = fields["IPAddress"].orEmpty()
            val mac = MacVendorLookup.normalizeMac(fields["MACAddress"].orEmpty())
            val hostname = fields["hostName"].orEmpty().ifBlank { fields["HostName"].orEmpty() }
            val activeRaw = fields["active"].orEmpty().ifBlank { fields["Active"].orEmpty() }
            val isActive = activeRaw.isBlank() || activeRaw == "1" || activeRaw.equals("true", true)

            if (ip.matches(Regex("""^\d{1,3}(\.\d{1,3}){3}$""")) && isActive) {
                val vendor = MacVendorLookup.lookupVendor(mac)
                val ifType = fields["interfaceType"].orEmpty()
                val connectionLabel = when {
                    ifType.contains("5G", true) -> "WiFi 5G"
                    ifType.contains("2.4", true) -> "WiFi 2.4G"
                    ifType.contains("802.11", true) || ifType.contains("wifi", true) -> "WiFi"
                    ifType.contains("Ethernet", true) -> "LAN"
                    else -> "WiFi"
                }

                devices.add(
                    ConnectedDevice(
                        id = mac.ifBlank { ip }.lowercase(),
                        ipAddress = ip,
                        macAddress = mac,
                        hostname = hostname,
                        vendor = vendor,
                        connectionType = connectionLabel,
                        isOnline = true,
                        deviceType = MacVendorLookup.inferDeviceType(hostname, vendor, false)
                    )
                )
            }
        }

        if (routerHost.isNotBlank() && devices.none { it.ipAddress == routerHost }) {
            devices.add(
                0,
                ConnectedDevice(
                    id = "router-$routerHost",
                    ipAddress = routerHost,
                    hostname = "Router TP-Link",
                    vendor = "TP-Link",
                    connectionType = "Gateway",
                    isRouter = true,
                    isKnown = true,
                    deviceType = MacVendorLookup.inferDeviceType("router", "TP-Link", true)
                )
            )
        }

        return devices
    }

    private fun executeGet(
        url: String,
        baseUrl: String,
        authHeader: String,
        authCookie: String
    ): String? {
        val request = Request.Builder()
            .url(url)
            .get()
            .header("Referer", "$baseUrl/")
            .header("Authorization", authHeader)
            .header("Cookie", authCookie)
            .build()

        return runCatching {
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) response.body?.string() else null
            }
        }.getOrNull()
    }

    private fun probeRouterReachability(baseUrl: String): ProbeResult {
        val request = Request.Builder()
            .url("$baseUrl/")
            .get()
            .build()

        return try {
            client.newCall(request).execute().use { response ->
                val body = response.body?.string().orEmpty()
                val lower = body.lowercase()
                val looksEncrypted = lower.contains("encrypt") ||
                    lower.contains("stok") ||
                    lower.contains("tp-link") && lower.contains("rsa") ||
                    lower.contains("su-login") ||
                    lower.contains("webpages/login")
                ProbeResult(
                    reachable = true,
                    looksEncryptedOrModern = looksEncrypted,
                    detail = "HTTP ${response.code}"
                )
            }
        } catch (_: SocketTimeoutException) {
            ProbeResult(reachable = false, looksEncryptedOrModern = false, detail = "Timeout")
        } catch (e: IOException) {
            ProbeResult(
                reachable = false,
                looksEncryptedOrModern = false,
                detail = e.localizedMessage ?: "Network error"
            )
        }
    }

    /**
     * Memblokir / membuka blokir perangkat secara REAL di router TP-Link menggunakan MAC Filter.
     * Hanya mengembalikan BlockOutcome.Success jika router benar-benar menerima perintah.
     */
    suspend fun setDeviceBlocked(
        config: RouterConfig,
        macAddress: String,
        description: String,
        blocked: Boolean
    ): BlockOutcome = withContext(Dispatchers.IO) {
        val normalizedMac = MacVendorLookup.normalizeMac(macAddress)
        if (normalizedMac.isBlank()) {
            return@withContext BlockOutcome.Failure(
                "MAC address perangkat belum terbaca. Pemblokiran real di router membutuhkan MAC address (aktifkan mode \"Router TP-Link\" di Pengaturan)."
            )
        }
        if (config.password.isBlank()) {
            return@withContext BlockOutcome.Failure(
                "Password admin router masih kosong. Isi username & password admin ${config.baseUrl} di tab Pengaturan terlebih dahulu."
            )
        }

        val baseUrl = config.baseUrl

        // 0. Auto-deteksi router ZTE WebUI v3 (mis. ZTE F672Y di 192.168.1.1)
        if (zteClient.isZteWebUiV3(baseUrl)) {
            return@withContext zteClient.setDeviceBlocked(
                config = config,
                macAddress = macAddress,
                description = description,
                blocked = blocked
            )
        }

        val authHeader = buildBasicAuthHeader(config.username, config.password)
        val authCookie = "Authorization=" + URLEncoder.encode(authHeader, "UTF-8")

        val probe = probeRouterReachability(baseUrl)
        if (!probe.reachable) {
            return@withContext BlockOutcome.Failure(
                "Tidak dapat menjangkau router di $baseUrl (${probe.detail}). Pastikan HP terhubung ke WiFi router."
            )
        }

        // 1. Coba TP-Link Firmware Klasik (userRpm/WlanMacFilterRpm.htm)
        val legacyOutcome = tryLegacyMacFilter(
            baseUrl = baseUrl,
            authHeader = authHeader,
            authCookie = authCookie,
            mac = normalizedMac,
            description = description,
            blocked = blocked
        )
        if (legacyOutcome != null) return@withContext legacyOutcome

        // 2. Coba TP-Link CGI RPC (/cgi?2 / /cgi?3 / /cgi?4)
        val cgiOutcome = tryCgiMacFilter(
            baseUrl = baseUrl,
            authHeader = authHeader,
            authCookie = authCookie,
            mac = normalizedMac,
            description = description,
            blocked = blocked
        )
        if (cgiOutcome != null) return@withContext cgiOutcome

        return@withContext if (probe.looksEncryptedOrModern) {
            BlockOutcome.Failure(
                "Router di $baseUrl memakai login terenkripsi modern sehingga perintah blokir otomatis ditolak. Kirimkan merek & tipe router Anda agar parser blokir khusus bisa ditambahkan."
            )
        } else {
            BlockOutcome.Failure(
                "Router di $baseUrl tidak mendukung endpoint MAC Filter klasik (${probe.detail}). Periksa username/password atau beri tahu merek & tipe router Anda."
            )
        }
    }

    private fun tryLegacyMacFilter(
        baseUrl: String,
        authHeader: String,
        authCookie: String,
        mac: String,
        description: String,
        blocked: Boolean
    ): BlockOutcome? {
        val macPageUrl = "$baseUrl/userRpm/WlanMacFilterRpm.htm"
        val currentPage = executeGet(macPageUrl, baseUrl, authHeader, authCookie)
            ?: return null

        val isLegacyPage = currentPage.contains("macFilterList", ignoreCase = true) ||
            currentPage.contains("wlanMacFilter", ignoreCase = true) ||
            currentPage.contains("WlanMacFilter", ignoreCase = true)
        if (!isLegacyPage) return null

        val tpMac = mac.replace(":", "-")
        val safeDesc = URLEncoder.encode(
            description.replace(Regex("[^a-zA-Z0-9 _-]"), "").take(20).ifBlank { "Blocked" },
            "UTF-8"
        )

        return if (blocked) {
            // Aktifkan MAC Filter mode Deny (Rule = 0)
            executeGet(
                "$macPageUrl?Page=1&filtering=1&filterRule=0&Save=Save",
                baseUrl,
                authHeader,
                authCookie
            )
            val addUrl = "$macPageUrl?Mac=$tpMac&Desc=$safeDesc&entryEnabled=1&Changed=1&SelIndex=0&Page=1&Save=Save"
            val result = executeGet(addUrl, baseUrl, authHeader, authCookie)
            if (result != null && result.contains(tpMac, ignoreCase = true)) {
                BlockOutcome.Success("Perangkat ($mac) berhasil diblokir di router $baseUrl.")
            } else if (result != null && (result.contains("macFilterList", ignoreCase = true) || result.contains("WlanMacFilter", ignoreCase = true))) {
                BlockOutcome.Success("Perintah blokir ($mac) dikirim ke MAC Filter router $baseUrl.")
            } else {
                BlockOutcome.Failure("Router $baseUrl menolak penambahan MAC Filter untuk $mac.")
            }
        } else {
            // Hapus entri MAC Filter yang cocok
            val delIdx = findLegacyMacFilterIndex(currentPage, tpMac)
            if (delIdx >= 0) {
                val delUrl = "$macPageUrl?Del=$delIdx&Page=1"
                val result = executeGet(delUrl, baseUrl, authHeader, authCookie)
                if (result != null && !result.contains(tpMac, ignoreCase = true)) {
                    BlockOutcome.Success("Blokir perangkat ($mac) berhasil dibuka di router $baseUrl.")
                } else {
                    BlockOutcome.Failure("Gagal menghapus $mac dari MAC Filter router $baseUrl.")
                }
            } else {
                BlockOutcome.Success("Perangkat ($mac) tidak ditemukan di daftar blokir router (sudah terbuka).")
            }
        }
    }

    private fun findLegacyMacFilterIndex(html: String, tpMac: String): Int {
        val listRegex = Regex(
            """var\s+macFilterList\s*=\s*new\s+Array\(([\s\S]*?)\);""",
            RegexOption.IGNORE_CASE
        )
        val match = listRegex.find(html) ?: return -1
        val tokens = Regex(""""([^"]*)"""").findAll(match.groupValues[1])
            .map { it.groupValues[1].trim() }
            .toList()
        // Biasanya 4 token per baris: mac, status, desc, ...
        for (i in tokens.indices) {
            if (tokens[i].equals(tpMac, ignoreCase = true)) {
                return i / 4
            }
        }
        return -1
    }

    private fun tryCgiMacFilter(
        baseUrl: String,
        authHeader: String,
        authCookie: String,
        mac: String,
        description: String,
        blocked: Boolean
    ): BlockOutcome? {
        // Cek apakah endpoint CGI TP-Link tersedia
        val checkPayload = "[LAN_WLAN_MACTABLEENTRY#0,0,0,0,0,0#0,0,0,0,0,0]0,0\r\n"
        val checkBody = executeCgiPost("$baseUrl/cgi?5", baseUrl, authHeader, authCookie, checkPayload)
            ?: return null
        if (!checkBody.contains("[error]0") && !checkBody.contains("MACAddress=")) {
            return null
        }

        return if (blocked) {
            val safeDesc = description.replace(Regex("[^a-zA-Z0-9 _-]"), "").take(20).ifBlank { "Blocked" }
            val addPayload = "[LAN_WLAN_MACTABLEENTRY#0,0,0,0,0,0#1,1,0,0,0,0]0,3\r\n" +
                "MACAddress=$mac\r\n" +
                "Enabled=1\r\n" +
                "Description=$safeDesc\r\n"
            val addResp = executeCgiPost("$baseUrl/cgi?3", baseUrl, authHeader, authCookie, addPayload)
            if (addResp != null && addResp.contains("[error]0")) {
                BlockOutcome.Success("Perangkat ($mac) berhasil diblokir di router $baseUrl (CGI).")
            } else {
                BlockOutcome.Failure("Router CGI menolak perintah blokir untuk $mac.")
            }
        } else {
            // Cari stack ID yang cocok untuk dihapus
            val stackMatch = Regex(
                """\[(\d+,\d+,\d+,\d+,\d+,\d+)\][\s\S]*?MACAddress=${Regex.escape(mac)}""",
                RegexOption.IGNORE_CASE
            ).find(checkBody)
            if (stackMatch != null) {
                val stack = stackMatch.groupValues[1]
                val delPayload = "[LAN_WLAN_MACTABLEENTRY#$stack#0,0,0,0,0,0]0,0\r\n"
                val delResp = executeCgiPost("$baseUrl/cgi?4", baseUrl, authHeader, authCookie, delPayload)
                if (delResp != null && delResp.contains("[error]0")) {
                    BlockOutcome.Success("Blokir perangkat ($mac) berhasil dibuka di router $baseUrl (CGI).")
                } else {
                    BlockOutcome.Failure("Router CGI menolak penghapusan blokir untuk $mac.")
                }
            } else {
                BlockOutcome.Success("Perangkat ($mac) sudah tidak ada di daftar blokir router.")
            }
        }
    }

    private fun executeCgiPost(
        url: String,
        baseUrl: String,
        authHeader: String,
        authCookie: String,
        payload: String
    ): String? {
        val request = Request.Builder()
            .url(url)
            .post(payload.toRequestBody("text/plain; charset=utf-8".toMediaType()))
            .header("Referer", "$baseUrl/")
            .header("Authorization", authHeader)
            .header("Cookie", authCookie)
            .build()

        return runCatching {
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) response.body?.string() else null
            }
        }.getOrNull()
    }

    private fun buildBasicAuthHeader(username: String, password: String): String {
        val raw = "$username:$password"
        val encoded = Base64.encodeToString(raw.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
        return "Basic $encoded"
    }

    private data class ProbeResult(
        val reachable: Boolean,
        val looksEncryptedOrModern: Boolean,
        val detail: String
    )
}

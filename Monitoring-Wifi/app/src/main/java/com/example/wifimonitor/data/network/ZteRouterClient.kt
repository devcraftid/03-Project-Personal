package com.example.wifimonitor.data.network

import com.example.wifimonitor.data.model.BlockOutcome
import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.DeviceType
import com.example.wifimonitor.data.model.RouterConfig
import com.example.wifimonitor.data.model.ScanOutcome
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.FormBody
import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

/**
 * Client native untuk router ZTE WebUI v3 (terverifikasi pada ZTE F672Y di 192.168.1.1).
 *
 * Alur login resmi ZTE F672Y:
 * 1. GET  /?_type=loginData&_tag=login_entry  -> ambil JSON sess_token + session cookie
 * 2. GET  /?_type=loginData&_tag=login_token  -> ambil XML login token
 * 3. SHA256(password + loginToken)            -> hex lowercase
 * 4. POST /?_type=loginData&_tag=login_entry  -> action=login, Username, Password, _sessionTOKEN
 */
class ZteRouterClient {

    private class InMemoryCookieJar : CookieJar {
        private val store = mutableMapOf<String, MutableList<Cookie>>()

        override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
            val hostCookies = store.getOrPut(url.host) { mutableListOf() }
            cookies.forEach { newCookie ->
                hostCookies.removeAll { it.name == newCookie.name && it.path == newCookie.path }
                hostCookies.add(newCookie)
            }
        }

        override fun loadForRequest(url: HttpUrl): List<Cookie> {
            return store[url.host].orEmpty().toList()
        }
    }

    private fun newSessionClient(): OkHttpClient = OkHttpClient.Builder()
        .cookieJar(InMemoryCookieJar())
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .writeTimeout(6, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    /**
     * Deteksi cepat apakah router di baseUrl adalah ZTE WebUI v3 (F672Y / F670L / F670Y / dll).
     */
    fun isZteWebUiV3(baseUrl: String): Boolean {
        return runCatching {
            val client = newSessionClient()
            val req = Request.Builder()
                .url("$baseUrl/?_type=loginData&_tag=login_entry")
                .header("Referer", "$baseUrl/")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return false
                val body = resp.body?.string().orEmpty()
                body.contains("sess_token") && body.contains("lockingTime")
            }
        }.getOrDefault(false)
    }

    suspend fun fetchConnectedDevices(config: RouterConfig): ScanOutcome = withContext(Dispatchers.IO) {
        val baseUrl = config.baseUrl
        val routerHost = baseUrl
            .removePrefix("http://")
            .removePrefix("https://")
            .substringBefore("/")
            .ifBlank { "192.168.1.1" }

        if (config.password.isBlank()) {
            return@withContext ScanOutcome.Failure(
                message = "Router ZTE F672Y terdeteksi di $baseUrl. Isi Username & Password admin router di tab Pengaturan untuk membaca daftar perangkat + MAC address asli.",
                suggestWebView = false,
                suggestLanScan = true
            )
        }

        val client = newSessionClient()
        var sessionToken = ""
        try {
            val loginResult = login(client, baseUrl, config.username.trim(), config.password)
            if (loginResult is LoginResult.Failed) {
                return@withContext ScanOutcome.Failure(
                    message = loginResult.message,
                    suggestWebView = false,
                    suggestLanScan = true
                )
            }
            sessionToken = (loginResult as LoginResult.Success).sessionToken

            val devicesByKey = LinkedHashMap<String, ConnectedDevice>()

            // Pastikan router selalu tampil di paling atas
            devicesByKey["router-$routerHost"] = ConnectedDevice(
                id = "router-$routerHost",
                ipAddress = routerHost,
                hostname = "Router ZTE F672Y",
                vendor = "ZTE",
                connectionType = "Gateway",
                isRouter = true,
                isKnown = true,
                isOnline = true,
                deviceType = DeviceType.ROUTER
            )

            // Ambil dari beberapa endpoint data perangkat ZTE WebUI v3
            val endpoints = listOf(
                "accessdev_landevs_lua.lua" to "LAN / WiFi",
                "accessdev_ssiddev_lua.lua" to "WiFi",
                "lan_dhcp_lua.lua" to "DHCP",
                "wlan_wlanstatus_lua.lua" to "WiFi"
            )

            var successfulEndpoints = 0
            for ((tag, defaultConnType) in endpoints) {
                val url = "$baseUrl/?_type=menuData&_tag=$tag&_=${System.currentTimeMillis()}"
                val xml = executeGet(client, url, baseUrl) ?: continue
                if (xml.contains("<ParaName>") && xml.contains("<ParaValue>")) {
                    successfulEndpoints++
                    val parsed = parseZteInstances(xml, defaultConnType, routerHost)
                    parsed.forEach { device ->
                        val key = device.macAddress.ifBlank { device.ipAddress }.lowercase()
                        val existing = devicesByKey[key]
                        if (existing == null) {
                            devicesByKey[key] = device
                        } else {
                            devicesByKey[key] = existing.copy(
                                hostname = existing.hostname.ifBlank { device.hostname },
                                vendor = existing.vendor.ifBlank { device.vendor },
                                macAddress = existing.macAddress.ifBlank { device.macAddress },
                                leaseTime = existing.leaseTime.ifBlank { device.leaseTime },
                                signalInfo = existing.signalInfo.ifBlank { device.signalInfo },
                                connectionType = if (device.connectionType.contains("WiFi", true)) {
                                    device.connectionType
                                } else {
                                    existing.connectionType
                                }
                            )
                        }
                    }
                }
            }

            // Jika belum ada perangkat selain router, coba mode vueData
            if (devicesByKey.size <= 1) {
                val vueTags = listOf(
                    "accessdev_landevs_lua.lua" to "LAN / WiFi",
                    "accessdev_ssiddev_lua.lua" to "WiFi"
                )
                for ((tag, defaultConnType) in vueTags) {
                    val url = "$baseUrl/?_type=vueData&_tag=$tag&_=${System.currentTimeMillis()}"
                    val body = executeGet(client, url, baseUrl) ?: continue
                    val parsed = parseZteInstances(body, defaultConnType, routerHost)
                    if (parsed.isNotEmpty()) successfulEndpoints++
                    parsed.forEach { device ->
                        val key = device.macAddress.ifBlank { device.ipAddress }.lowercase()
                        devicesByKey.putIfAbsent(key, device)
                    }
                }
            }

            if (devicesByKey.size <= 1 && successfulEndpoints == 0) {
                return@withContext ScanOutcome.Failure(
                    message = "Login ZTE F672Y berhasil, tetapi endpoint daftar perangkat tidak mengembalikan data XML. Akun user biasa mungkin memiliki akses terbatas — coba akun admin router.",
                    suggestWebView = false,
                    suggestLanScan = true
                )
            }

            val finalList = devicesByKey.values.toList()
            val clientCount = finalList.count { !it.isRouter }
            ScanOutcome.Success(
                devices = finalList,
                sourceLabel = "ZTE F672Y ($routerHost)",
                detailMessage = "$clientCount perangkat terhubung (MAC asli)"
            )
        } catch (e: Exception) {
            ScanOutcome.Failure(
                message = "Gagal membaca data ZTE F672Y: ${e.localizedMessage ?: "Kesalahan jaringan"}",
                suggestWebView = false,
                suggestLanScan = true
            )
        } finally {
            if (sessionToken.isNotBlank()) {
                logoutQuietly(client, baseUrl, sessionToken)
            }
        }
    }

    suspend fun setDeviceBlocked(
        config: RouterConfig,
        macAddress: String,
        description: String,
        blocked: Boolean
    ): BlockOutcome = withContext(Dispatchers.IO) {
        val normalizedMac = MacVendorLookup.normalizeMac(macAddress)
        if (normalizedMac.isBlank()) {
            return@withContext BlockOutcome.Failure(
                "MAC address perangkat belum terbaca. Gunakan mode \"Router (ZTE / TP-Link)\" agar MAC asli terbaca."
            )
        }
        if (config.password.isBlank()) {
            return@withContext BlockOutcome.Failure(
                "Password admin router masih kosong. Isi username & password admin ZTE F672Y di tab Pengaturan."
            )
        }

        val baseUrl = config.baseUrl
        val client = newSessionClient()
        var sessionToken = ""
        try {
            val loginResult = login(client, baseUrl, config.username.trim(), config.password)
            if (loginResult is LoginResult.Failed) {
                return@withContext BlockOutcome.Failure(loginResult.message)
            }
            sessionToken = (loginResult as LoginResult.Success).sessionToken

            val filterEndpoints = listOf(
                Triple("wlan_macfilter_lua.lua", "OBJ_WLANMACFILTER_ID", "MACAddress"),
                Triple("firewall_macfilter_lua.lua", "OBJ_FW_MACFILTER_ID", "SrcMacAddr"),
                Triple("localnet_macfilter_lua.lua", "OBJ_MACFILTER_ID", "MACAddress")
            )

            for ((tag, defaultObjId, macField) in filterEndpoints) {
                val getUrl = "$baseUrl/?_type=menuData&_tag=$tag&_=${System.currentTimeMillis()}"
                val currentXml = executeGet(client, getUrl, baseUrl) ?: continue
                if (!currentXml.contains("<IF_ERRORSTR>") && !currentXml.contains("<ParaName>")) {
                    continue
                }

                val objId = Regex("""<([A-Z0-9_]+ID)>""").find(currentXml)?.groupValues?.get(1)
                    ?: defaultObjId
                val pageToken = extractSessionTokenFromXml(currentXml).ifBlank { sessionToken }
                val safeName = description.replace(Regex("[^a-zA-Z0-9 _-]"), "").take(20).ifBlank { "Blocked" }

                if (blocked) {
                    val form = FormBody.Builder()
                        .add("IF_ACTION", "Apply")
                        .add("_InstID", "-1")
                        .add("Enable", "1")
                        .add("Name", safeName)
                        .add(macField, normalizedMac)
                        .add("Action", "Drop")
                        .add("OBJ_NAME", objId)
                        .add("_sessionTOKEN", pageToken)
                        .build()

                    val resp = executePost(client, "$baseUrl/?_type=menuData&_tag=$tag", baseUrl, form)
                    if (resp != null && (resp.contains("<IF_ERRORSTR>SUCC</IF_ERRORSTR>", true) || resp.contains(normalizedMac, true))) {
                        return@withContext BlockOutcome.Success(
                            "Perangkat ($normalizedMac) berhasil diblokir di router ZTE F672Y."
                        )
                    }
                } else {
                    val instId = findZteInstanceIdByMac(currentXml, normalizedMac)
                    if (instId.isBlank()) {
                        return@withContext BlockOutcome.Success(
                            "Perangkat ($normalizedMac) tidak ditemukan di daftar blokir ZTE F672Y (sudah terbuka)."
                        )
                    }
                    val form = FormBody.Builder()
                        .add("IF_ACTION", "Delete")
                        .add("_InstID", instId)
                        .add("OBJ_NAME", objId)
                        .add("_sessionTOKEN", pageToken)
                        .build()

                    val resp = executePost(client, "$baseUrl/?_type=menuData&_tag=$tag", baseUrl, form)
                    if (resp != null && resp.contains("<IF_ERRORSTR>SUCC</IF_ERRORSTR>", true)) {
                        return@withContext BlockOutcome.Success(
                            "Blokir perangkat ($normalizedMac) berhasil dibuka di router ZTE F672Y."
                        )
                    }
                }
            }

            BlockOutcome.Failure(
                "Login ZTE F672Y berhasil, tetapi endpoint MAC Filter tidak menerima perintah dari akun ini. Pastikan login dengan akun admin penuh (bukan user biasa)."
            )
        } catch (e: Exception) {
            BlockOutcome.Failure("Gagal mengirim perintah blokir ke ZTE F672Y: ${e.localizedMessage ?: "Error"}")
        } finally {
            if (sessionToken.isNotBlank()) {
                logoutQuietly(client, baseUrl, sessionToken)
            }
        }
    }

    private fun login(
        client: OkHttpClient,
        baseUrl: String,
        username: String,
        password: String
    ): LoginResult {
        // Step 1: GET login_entry untuk sess_token + cookie
        val entryBody = executeGet(client, "$baseUrl/?_type=loginData&_tag=login_entry", baseUrl)
            ?: return LoginResult.Failed("Tidak dapat menghubungi $baseUrl.")

        val entryJson = runCatching { JSONObject(entryBody) }.getOrNull()
            ?: return LoginResult.Failed("Respons login router ZTE tidak valid.")

        val lockingTime = entryJson.optInt("lockingTime", 0)
        if (lockingTime > 0) {
            return LoginResult.Failed("Login router terkunci sementara (${lockingTime} detik) karena terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.")
        }

        val initialSessToken = entryJson.optString("sess_token", "")
        if (initialSessToken.isBlank()) {
            return LoginResult.Failed("Router ZTE tidak mengembalikan session token.")
        }

        // Step 2: GET login_token XML
        val tokenXml = executeGet(client, "$baseUrl/?_type=loginData&_tag=login_token", baseUrl)
            ?: return LoginResult.Failed("Gagal mengambil login token dari router ZTE.")

        val loginToken = Regex("""<ajax_response_xml_root>\s*([^<]+?)\s*</ajax_response_xml_root>""")
            .find(tokenXml)?.groupValues?.get(1)?.trim()
            .orEmpty()
        if (loginToken.isBlank()) {
            return LoginResult.Failed("Format login token ZTE tidak dikenali.")
        }

        // Step 3: SHA-256(password + loginToken)
        val hashedPassword = sha256Hex(password + loginToken)

        // Step 4: POST login_entry
        val form = FormBody.Builder()
            .add("action", "login")
            .add("Password", hashedPassword)
            .add("Username", username)
            .add("_sessionTOKEN", initialSessToken)
            .build()

        val loginResp = executePost(client, "$baseUrl/?_type=loginData&_tag=login_entry", baseUrl, form)
            ?: return LoginResult.Failed("Gagal mengirim login ke router ZTE.")

        val loginJson = runCatching { JSONObject(loginResp) }.getOrNull()
            ?: return LoginResult.Failed("Respons hasil login ZTE tidak valid.")

        val newSessToken = loginJson.optString("sess_token", initialSessToken)
        val needRefresh = loginJson.optBoolean("login_need_refresh", false)
        val errMsg = loginJson.optString("loginErrMsg", "")
        val newLockTime = loginJson.optInt("lockingTime", 0)

        return if (needRefresh) {
            LoginResult.Success(newSessToken)
        } else if (newLockTime > 0) {
            LoginResult.Failed("Login ditolak & terkunci ${newLockTime} detik. Periksa username/password admin ZTE F672Y.")
        } else if (errMsg.isNotBlank()) {
            LoginResult.Failed("Login ZTE gagal: $errMsg")
        } else {
            LoginResult.Failed("Username atau password admin ZTE F672Y salah.")
        }
    }

    private fun logoutQuietly(client: OkHttpClient, baseUrl: String, sessionToken: String) {
        runCatching {
            val form = FormBody.Builder()
                .add("IF_LogOff", "1")
                .add("_sessionTOKEN", sessionToken)
                .build()
            executePost(client, "$baseUrl/?_type=loginData&_tag=logout_entry", baseUrl, form)
        }
    }

    private fun parseZteInstances(
        xml: String,
        defaultConnType: String,
        routerHost: String
    ): List<ConnectedDevice> {
        val instanceRegex = Regex("""<Instance>([\s\S]*?)</Instance>""", RegexOption.IGNORE_CASE)
        val paraRegex = Regex(
            """<ParaName>\s*([^<]+?)\s*</ParaName>\s*<ParaValue>\s*([^<]*?)\s*</ParaValue>""",
            RegexOption.IGNORE_CASE
        )

        val devices = mutableListOf<ConnectedDevice>()
        instanceRegex.findAll(xml).forEach { match ->
            val fields = mutableMapOf<String, String>()
            paraRegex.findAll(match.groupValues[1]).forEach { para ->
                fields[para.groupValues[1].trim().lowercase()] = para.groupValues[2].trim()
            }

            val ip = firstNonBlank(fields, "ipaddress", "ipaddr", "hostip", "ipv4address", "ip")
            val mac = MacVendorLookup.normalizeMac(
                firstNonBlank(fields, "macaddress", "macaddr", "mac", "physaddress")
            )
            if (!ip.matches(Regex("""^\d{1,3}(\.\d{1,3}){3}$""")) || ip == routerHost) {
                return@forEach
            }

            val activeRaw = firstNonBlank(fields, "active", "status", "online")
            val isOffline = activeRaw == "0" || activeRaw.equals("false", true) || activeRaw.equals("offline", true)
            if (isOffline) return@forEach

            val hostname = firstNonBlank(fields, "hostname", "devname", "name", "aliasname")
            val iface = firstNonBlank(fields, "interfacetype", "accessType".lowercase(), "port", "ssid", "alias", "layer2interface")
            val connType = when {
                iface.contains("5g", true) || iface.contains("wlan5", true) -> "WiFi 5G"
                iface.contains("2.4", true) || iface.contains("wlan", true) || iface.contains("ssid", true) -> "WiFi 2.4G"
                iface.contains("lan", true) || iface.contains("eth", true) -> "LAN"
                else -> defaultConnType
            }

            val rssi = firstNonBlank(fields, "rssi", "signalstrength", "signal")
            val signalInfo = if (rssi.isNotBlank() && rssi != "0") {
                if (rssi.contains("dBm", true)) rssi else "$rssi dBm"
            } else {
                ""
            }
            val lease = firstNonBlank(fields, "leasetime", "remainingleasetime", "expiredtime")
            val vendor = MacVendorLookup.lookupVendor(mac)

            devices.add(
                ConnectedDevice(
                    id = mac.ifBlank { ip }.lowercase(),
                    ipAddress = ip,
                    macAddress = mac,
                    hostname = hostname,
                    vendor = vendor,
                    connectionType = connType,
                    signalInfo = signalInfo,
                    leaseTime = lease,
                    isOnline = true,
                    deviceType = MacVendorLookup.inferDeviceType(hostname, vendor, false)
                )
            )
        }
        return devices
    }

    private fun findZteInstanceIdByMac(xml: String, targetMac: String): String {
        val instanceRegex = Regex("""<Instance>([\s\S]*?)</Instance>""", RegexOption.IGNORE_CASE)
        val paraRegex = Regex(
            """<ParaName>\s*([^<]+?)\s*</ParaName>\s*<ParaValue>\s*([^<]*?)\s*</ParaValue>""",
            RegexOption.IGNORE_CASE
        )
        instanceRegex.findAll(xml).forEach { match ->
            val fields = mutableMapOf<String, String>()
            paraRegex.findAll(match.groupValues[1]).forEach { para ->
                fields[para.groupValues[1].trim().lowercase()] = para.groupValues[2].trim()
            }
            val mac = MacVendorLookup.normalizeMac(
                firstNonBlank(fields, "macaddress", "srcmacaddr", "macaddr", "mac")
            )
            if (mac.equals(targetMac, ignoreCase = true)) {
                return firstNonBlank(fields, "_instid", "instid")
            }
        }
        return ""
    }

    private fun extractSessionTokenFromXml(xml: String): String {
        return Regex("""_sessionTOKEN["']?\s*[:=]\s*["']?([A-Za-z0-9]+)""")
            .find(xml)?.groupValues?.get(1).orEmpty()
    }

    private fun firstNonBlank(map: Map<String, String>, vararg keys: String): String {
        for (key in keys) {
            val value = map[key]
            if (!value.isNullOrBlank()) return value
        }
        return ""
    }

    private fun executeGet(client: OkHttpClient, url: String, baseUrl: String): String? {
        val req = Request.Builder()
            .url(url)
            .header("Referer", "$baseUrl/")
            .header("X-Requested-With", "XMLHttpRequest")
            .get()
            .build()
        return runCatching {
            client.newCall(req).execute().use { resp ->
                if (resp.isSuccessful) resp.body?.string() else null
            }
        }.getOrNull()
    }

    private fun executePost(
        client: OkHttpClient,
        url: String,
        baseUrl: String,
        form: FormBody
    ): String? {
        val req = Request.Builder()
            .url(url)
            .header("Referer", "$baseUrl/")
            .header("X-Requested-With", "XMLHttpRequest")
            .post(form)
            .build()
        return runCatching {
            client.newCall(req).execute().use { resp ->
                if (resp.isSuccessful) resp.body?.string() else null
            }
        }.getOrNull()
    }

    private fun sha256Hex(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private sealed interface LoginResult {
        data class Success(val sessionToken: String) : LoginResult
        data class Failed(val message: String) : LoginResult
    }
}

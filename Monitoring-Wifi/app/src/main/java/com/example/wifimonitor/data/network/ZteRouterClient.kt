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
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

/**
 * Client native untuk router ZTE WebUI v3 (terverifikasi pada ZTE F672Y di 192.168.1.1).
 *
 * Fitur utama:
 * - Login resmi SHA-256(password + loginToken) + session cookie + _sessionTOKEN
 * - Auto-discovery endpoint perangkat dari menu HTML setelah login (bekerja untuk berbagai firmware F672Y/F670L/F6600P)
 * - Mendukung parser XML (<ParaName>/<ParaValue>), JSON, dan HTML tabel (IP + MAC)
 * - Blokir / Buka Blokir real via MAC Filter dengan auto-discovery tag filter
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
        .readTimeout(10, TimeUnit.SECONDS)
        .writeTimeout(6, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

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

            // 1. Ambil halaman utama setelah login untuk membaca menu & _sessionTOKEN terbaru
            val homeHtml = executeGet(client, "$baseUrl/?_=${System.currentTimeMillis()}", baseUrl).orEmpty()
            val refreshedToken = extractSessionTokenFromText(homeHtml)
            if (refreshedToken.isNotBlank()) sessionToken = refreshedToken

            val devicesByKey = LinkedHashMap<String, ConnectedDevice>()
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

            // 2. Prioritaskan endpoint perangkat asli yang TERBUKTI ada di ZTE F672Y terlebih dahulu!
            val priorityTags = listOf(
                "accessdev_homepage_lua.lua",
                "topo_lua.lua",
                "accessdev_landevs_lua.lua",
                "accessdev_ssiddev_lua.lua",
                "lan_dhcp_lua.lua",
                "wlan_homepage_lua.lua",
                "home_associated_devices_lua.lua",
                "wlan_client_lua.lua",
                "wlan_assoc_lua.lua",
                "wlan_sta_info_lua.lua",
                "wlan_wlanstatus_lua.lua",
                "localnet_lan_lua.lua",
                "status_lan_info_lua.lua",
                "dhcp_lease_lua.lua",
                "dhcp_host_lua.lua",
                "lan_host_lua.lua"
            )

            // Coba langsung priorityTags dulu sebelum expand view (lebih cepat & tidak membebani kuota request router)
            val probeDebug = mutableListOf<String>()
            var rawSampleSnippet = ""
            for (tag in priorityTags) {
                for (type in listOf("menuData", "vueData")) {
                    val urlNoToken = "$baseUrl/?_type=$type&_tag=$tag&_=${System.currentTimeMillis()}"
                    val body = executeGet(client, urlNoToken, baseUrl) ?: continue
                    if (body.length < 25) continue

                    val parsed = parseAnyFormat(body, inferConnTypeFromTag(tag), routerHost)
                    if (parsed.isNotEmpty()) {
                        parsed.forEach { mergeDevice(devicesByKey, it) }
                        probeDebug.add("$tag:$type=${parsed.size}")
                        break
                    } else if (tag == "accessdev_homepage_lua.lua" || tag == "topo_lua.lua") {
                        val keys = extractSampleParaNames(body)
                        if (keys.isNotBlank() && rawSampleSnippet.isBlank()) {
                            rawSampleSnippet = "$tag($type) keys=[$keys]"
                        } else if (rawSampleSnippet.isBlank()) {
                            val clean = body.replace(Regex("\\s+"), " ").take(140)
                            rawSampleSnippet = "$tag($type) raw=[$clean]"
                        }
                    }
                }
            }

            // Jika priorityTags belum memberi perangkat, expand view menu untuk menemukan tag lain
            val discoveredTags = discoverTagsFromHtml(homeHtml, DEVICE_KEYWORDS)
            val expandedFromViews = LinkedHashSet<String>()
            if (devicesByKey.size <= 1) {
                val viewTagsToExpand = (discoveredTags.filter { !it.endsWith(".lua") } +
                    listOf("mmHome", "localNetStatus", "statusMgr")).distinct().take(8)
                for (viewTag in viewTagsToExpand) {
                    val viewUrl = "$baseUrl/?_type=menuView&_tag=$viewTag&_=${System.currentTimeMillis()}"
                    val viewBody = executeGet(client, viewUrl, baseUrl) ?: continue
                    val viewToken = extractSessionTokenFromText(viewBody)
                    if (viewToken.isNotBlank()) sessionToken = viewToken
                    parseAnyFormat(viewBody, "WiFi / LAN", routerHost).forEach { mergeDevice(devicesByKey, it) }
                    expandedFromViews.addAll(discoverTagsFromHtml(viewBody, DEVICE_KEYWORDS))
                }

                val extraTags = (expandedFromViews + discoveredTags)
                    .filter { it.endsWith(".lua") && it !in priorityTags }
                    .filter { !it.contains("voip", true) && !it.contains("firewall", true) && !it.contains("wan", true) }
                    .distinct()
                    .take(24)

                for (tag in extraTags) {
                    val url = "$baseUrl/?_type=menuData&_tag=$tag&_sessionTOKEN=$sessionToken&_=${System.currentTimeMillis()}"
                    val body = executeGet(client, url, baseUrl) ?: continue
                    if (body.length < 25) continue
                    val parsed = parseAnyFormat(body, inferConnTypeFromTag(tag), routerHost)
                    if (parsed.isNotEmpty()) {
                        parsed.forEach { mergeDevice(devicesByKey, it) }
                        probeDebug.add("$tag=${parsed.size}")
                    }
                }
            }

            if (devicesByKey.size <= 1) {
                val debugInfo = buildString {
                    append("Login ZTE F672Y berhasil, tetapi belum ada perangkat terbaca dari endpoint.")
                    if (rawSampleSnippet.isNotBlank()) append(" Info: $rawSampleSnippet.")
                    if (probeDebug.isNotEmpty()) append(" Probe: ${probeDebug.take(4).joinToString(", ")}.")
                }
                return@withContext ScanOutcome.Failure(
                    message = debugInfo,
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

            val homeHtml = executeGet(client, "$baseUrl/?_=${System.currentTimeMillis()}", baseUrl).orEmpty()
            val discoveredFilterTags = LinkedHashSet<String>()
            discoveredFilterTags.addAll(discoverTagsFromHtml(homeHtml, FILTER_KEYWORDS))

            // Expand halaman menu keamanan / WiFi untuk menemukan tag MAC Filter asli milik ZTE F672Y
            val menuViewsToProbe = listOf(
                "firewall", "security", "wlanConfig", "wlanBasic", "localNet",
                "macFilter", "wlanMacFilter", "parentalCtrl", "accessCtrl", "internet"
            )
            for (view in menuViewsToProbe) {
                val viewHtml = executeGet(
                    client,
                    "$baseUrl/?_type=menuView&_tag=$view&_=${System.currentTimeMillis()}",
                    baseUrl
                ) ?: continue
                val viewToken = extractSessionTokenFromText(viewHtml)
                if (viewToken.isNotBlank()) sessionToken = viewToken
                discoveredFilterTags.addAll(discoverTagsFromHtml(viewHtml, FILTER_KEYWORDS))
            }

            val defaultFilterTags = listOf(
                "wlan_macfilter_lua.lua",
                "wlan_wlanmacfilter_lua.lua",
                "wlan_macfilter_conf_lua.lua",
                "firewall_macfilter_lua.lua",
                "localnet_macfilter_lua.lua",
                "macfilter_lua.lua",
                "accessdev_blacklist_lua.lua",
                "parentalctrl_macfilter_lua.lua",
                "wlan_acl_lua.lua",
                "access_control_lua.lua",
                "security_macfilter_lua.lua",
                "net_macfilter_lua.lua"
            )

            val candidates = (discoveredFilterTags.filter { it.endsWith(".lua") } + defaultFilterTags).distinct()
            val debugErrors = mutableListOf<String>()

            for (tag in candidates) {
                val getUrl = "$baseUrl/?_type=menuData&_tag=$tag&_sessionTOKEN=$sessionToken&_=${System.currentTimeMillis()}"
                val currentXml = executeGet(client, getUrl, baseUrl) ?: continue
                if (!currentXml.contains("<IF_ERRORSTR>") && !currentXml.contains("<ParaName>")) {
                    continue
                }

                val objId = Regex("""<([A-Z0-9_]+ID)>""").find(currentXml)?.groupValues?.get(1)
                    ?: "OBJ_WLANMACFILTER_ID"
                val pageToken = extractSessionTokenFromText(currentXml).ifBlank { sessionToken }
                val paraNames = Regex("""<ParaName>\s*([^<]+?)\s*</ParaName>""", RegexOption.IGNORE_CASE)
                    .findAll(currentXml).map { it.groupValues[1].trim() }.toSet()

                val macField = when {
                    paraNames.any { it.equals("SrcMacAddr", true) } -> paraNames.first { it.equals("SrcMacAddr", true) }
                    paraNames.any { it.equals("MACAddress", true) } -> paraNames.first { it.equals("MACAddress", true) }
                    paraNames.any { it.equals("MacAddr", true) } -> paraNames.first { it.equals("MacAddr", true) }
                    paraNames.any { it.equals("DestMacAddr", true) } -> paraNames.first { it.equals("DestMacAddr", true) }
                    currentXml.contains("SrcMacAddr", true) -> "SrcMacAddr"
                    else -> "MACAddress"
                }
                val nameField = when {
                    paraNames.any { it.equals("RuleName", true) } -> paraNames.first { it.equals("RuleName", true) }
                    paraNames.any { it.equals("Description", true) } -> paraNames.first { it.equals("Description", true) }
                    else -> "Name"
                }
                val enableField = when {
                    paraNames.any { it.equals("Enabled", true) } -> paraNames.first { it.equals("Enabled", true) }
                    else -> "Enable"
                }
                val safeName = description.replace(Regex("[^a-zA-Z0-9 _-]"), "").take(20).ifBlank { "Blocked" }

                if (blocked) {
                    for (actionVerb in listOf("Apply", "New")) {
                        val form = FormBody.Builder()
                            .add("IF_ACTION", actionVerb)
                            .add("_InstID", "-1")
                            .add(enableField, "1")
                            .add(nameField, safeName)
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
                        } else if (resp != null) {
                            val errStr = Regex("""<IF_ERRORSTR>\s*([^<]+?)\s*</IF_ERRORSTR>""").find(resp)?.groupValues?.get(1).orEmpty()
                            if (errStr.isNotBlank() && errStr != "SessionTimeout") {
                                debugErrors.add("$tag($actionVerb)=$errStr")
                            }
                        }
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

            val discoveredSummary = discoveredFilterTags.filter { it.endsWith(".lua") }.take(5).joinToString(", ")
            val errSummary = debugErrors.distinct().take(4).joinToString(", ")
            val detail = buildString {
                append("Login ZTE F672Y berhasil, tetapi endpoint MAC Filter belum menerima perintah.")
                if (discoveredSummary.isNotBlank()) append(" Filter: [$discoveredSummary].")
                if (errSummary.isNotBlank()) append(" Resp: [$errSummary].")
                append(" Pastikan memakai akun admin penuh.")
            }
            BlockOutcome.Failure(detail)
        } catch (e: Exception) {
            BlockOutcome.Failure("Gagal mengirim perintah blokir ke ZTE F672Y: ${e.localizedMessage ?: "Error"}")
        } finally {
            if (sessionToken.isNotBlank()) {
                logoutQuietly(client, baseUrl, sessionToken)
            }
        }
    }

    private fun parseAnyFormat(
        body: String,
        defaultConnType: String,
        routerHost: String
    ): List<ConnectedDevice> {
        val trimmed = body.trim()
        // 1. Coba XML <Instance><ParaName>...</ParaName><ParaValue>...</ParaValue></Instance>
        if (trimmed.contains("<ParaName>", true) && trimmed.contains("<ParaValue>", true)) {
            val xmlDevices = parseZteInstances(trimmed, defaultConnType, routerHost)
            if (xmlDevices.isNotEmpty()) return xmlDevices
        }

        // 2. Coba JSON (beberapa firmware F672Y v3 mengembalikan JSON)
        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
            val jsonDevices = parseZteJson(trimmed, defaultConnType, routerHost)
            if (jsonDevices.isNotEmpty()) return jsonDevices
        }

        // 3. Fallback: ekstrak pasangan IP + MAC langsung dari HTML / JS / XML bebas
        return parseLooseIpMacPairs(trimmed, defaultConnType, routerHost)
    }

    private fun parseZteJson(
        jsonText: String,
        defaultConnType: String,
        routerHost: String
    ): List<ConnectedDevice> {
        val results = mutableListOf<ConnectedDevice>()
        runCatching {
            fun walk(node: Any?) {
                when (node) {
                    is JSONObject -> {
                        val map = mutableMapOf<String, String>()
                        node.keys().forEach { key ->
                            val v = node.opt(key)
                            if (v is String || v is Number || v is Boolean) {
                                map[key.lowercase()] = v.toString().trim()
                            } else {
                                walk(v)
                            }
                        }
                        val ip = firstNonBlank(map, "ipaddress", "ipaddr", "hostip", "ipv4address", "ip")
                        val mac = MacVendorLookup.normalizeMac(
                            firstNonBlank(map, "macaddress", "macaddr", "mac", "physaddress")
                        )
                        if (ip.matches(IP_REGEX) && ip != routerHost && mac.isNotBlank()) {
                            val hostname = firstNonBlank(map, "hostname", "devname", "name", "aliasname")
                            val vendor = MacVendorLookup.lookupVendor(mac)
                            results.add(
                                ConnectedDevice(
                                    id = mac.lowercase(),
                                    ipAddress = ip,
                                    macAddress = mac,
                                    hostname = hostname,
                                    vendor = vendor,
                                    connectionType = defaultConnType,
                                    isOnline = true,
                                    deviceType = MacVendorLookup.inferDeviceType(hostname, vendor, false)
                                )
                            )
                        }
                    }

                    is JSONArray -> {
                        for (i in 0 until node.length()) {
                            walk(node.opt(i))
                        }
                    }
                }
            }
            if (jsonText.startsWith("[")) walk(JSONArray(jsonText)) else walk(JSONObject(jsonText))
        }
        return results
    }

    private fun parseLooseIpMacPairs(
        text: String,
        defaultConnType: String,
        routerHost: String
    ): List<ConnectedDevice> {
        val results = mutableListOf<ConnectedDevice>()
        val macRegex = Regex("""([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}""")
        val ipRegex = Regex("""\b(\d{1,3}(?:\.\d{1,3}){3})\b""")
        val subnetPrefix = routerHost.substringBeforeLast(".") + "."

        val seenMacs = mutableSetOf<String>()
        macRegex.findAll(text).forEach { macMatch ->
            val rawMac = macMatch.value
            val mac = MacVendorLookup.normalizeMac(rawMac)
            if (mac.isBlank() || mac == "00:00:00:00:00:00" || mac.equals("FF:FF:FF:FF:FF:FF", true)) {
                return@forEach
            }
            if (!seenMacs.add(mac)) return@forEach

            // Cari IP di jendela 300 karakter sekitar MAC
            val start = (macMatch.range.first - 220).coerceAtLeast(0)
            val end = (macMatch.range.last + 220).coerceAtMost(text.length)
            val window = text.substring(start, end)
            val ip = ipRegex.findAll(window)
                .map { it.groupValues[1] }
                .firstOrNull { it.startsWith(subnetPrefix) && it != routerHost && !it.endsWith(".255") }
                ?: return@forEach

            val vendor = MacVendorLookup.lookupVendor(mac)
            results.add(
                ConnectedDevice(
                    id = mac.lowercase(),
                    ipAddress = ip,
                    macAddress = mac,
                    vendor = vendor,
                    connectionType = defaultConnType,
                    isOnline = true,
                    deviceType = MacVendorLookup.inferDeviceType("", vendor, false)
                )
            )
        }
        return results
    }

    private fun discoverTagsFromHtml(html: String, keywords: List<String>): List<String> {
        val found = LinkedHashSet<String>()
        // Tangkap *_lua.lua
        Regex("""[A-Za-z0-9_]+_lua\.lua""").findAll(html).forEach { m ->
            val tag = m.value
            if (keywords.any { kw -> tag.contains(kw, ignoreCase = true) }) {
                found.add(tag)
            }
        }
        // Tangkap _tag=xxx atau "id":"xxx" yang mengandung kata kunci
        Regex("""(?:_tag=|["']id["']\s*:\s*["'])([A-Za-z0-9_.-]{3,60})""").findAll(html).forEach { m ->
            val tag = m.groupValues[1]
            if (keywords.any { kw -> tag.contains(kw, ignoreCase = true) }) {
                found.add(tag)
            }
        }
        return found.toList()
    }

    private fun inferConnTypeFromTag(tag: String): String {
        val lower = tag.lowercase()
        return when {
            lower.contains("5g") -> "WiFi 5G"
            lower.contains("wlan") || lower.contains("wifi") || lower.contains("ssid") -> "WiFi"
            lower.contains("lan") || lower.contains("eth") -> "LAN / WiFi"
            lower.contains("dhcp") -> "DHCP"
            else -> "WiFi / LAN"
        }
    }

    private fun mergeDevice(
        map: LinkedHashMap<String, ConnectedDevice>,
        device: ConnectedDevice
    ) {
        val key = device.macAddress.ifBlank { device.ipAddress }.lowercase()
        val existing = map[key]
        if (existing == null) {
            map[key] = device
        } else {
            map[key] = existing.copy(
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

    private fun login(
        client: OkHttpClient,
        baseUrl: String,
        username: String,
        password: String
    ): LoginResult {
        val entryBody = executeGet(client, "$baseUrl/?_type=loginData&_tag=login_entry", baseUrl)
            ?: return LoginResult.Failed("Tidak dapat menghubungi $baseUrl.")

        val entryJson = runCatching { JSONObject(entryBody) }.getOrNull()
            ?: return LoginResult.Failed("Respons login router ZTE tidak valid.")

        val lockingTime = entryJson.optInt("lockingTime", 0)
        if (lockingTime > 0) {
            return LoginResult.Failed("Login router terkunci sementara (${lockingTime} detik). Tunggu sebentar lalu coba lagi.")
        }

        val initialSessToken = entryJson.optString("sess_token", "")
        if (initialSessToken.isBlank()) {
            return LoginResult.Failed("Router ZTE tidak mengembalikan session token.")
        }

        val tokenXml = executeGet(client, "$baseUrl/?_type=loginData&_tag=login_token", baseUrl)
            ?: return LoginResult.Failed("Gagal mengambil login token dari router ZTE.")

        val loginToken = Regex("""<ajax_response_xml_root>\s*([^<]+?)\s*</ajax_response_xml_root>""")
            .find(tokenXml)?.groupValues?.get(1)?.trim()
            .orEmpty()
        if (loginToken.isBlank()) {
            return LoginResult.Failed("Format login token ZTE tidak dikenali.")
        }

        val hashedPassword = sha256Hex(password + loginToken)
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
            """<ParaName>\s*([^<]+?)\s*</ParaName>\s*<ParaValue>\s*(?:<!\[CDATA\[([\s\S]*?)\]\]>|([^<]*?))\s*</ParaValue>""",
            RegexOption.IGNORE_CASE
        )

        val devices = mutableListOf<ConnectedDevice>()
        instanceRegex.findAll(xml).forEach { match ->
            val fields = mutableMapOf<String, String>()
            paraRegex.findAll(match.groupValues[1]).forEach { para ->
                val value = (para.groupValues[2].ifEmpty { para.groupValues[3] }).trim()
                fields[para.groupValues[1].trim().lowercase()] = value
            }

            val ip = firstNonBlank(
                fields,
                "ipaddress", "ipaddr", "hostip", "ipv4address", "ipv4addr",
                "ip", "lanip", "clientip", "staip", "address"
            )
            val mac = MacVendorLookup.normalizeMac(
                firstNonBlank(
                    fields,
                    "macaddress", "macaddr", "mac", "physaddress",
                    "stamac", "clientmac", "devmac", "hostmac", "srcmacaddr"
                )
            )
            val hasValidIp = ip.matches(IP_REGEX) && ip != routerHost
            val hasValidMac = mac.isNotBlank() && mac != "00:00:00:00:00:00"
            if (!hasValidIp && !hasValidMac) return@forEach

            val activeRaw = firstNonBlank(fields, "active", "status", "online")
            val isOffline = activeRaw == "0" || activeRaw.equals("false", true) || activeRaw.equals("offline", true)
            if (isOffline) return@forEach

            val hostname = firstNonBlank(fields, "hostname", "devname", "name", "aliasname", "devicename", "modelname")
            val iface = firstNonBlank(fields, "interfacetype", "accesstype", "port", "ssid", "alias", "layer2interface", "ifname")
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
            val displayIp = if (hasValidIp) ip else "-"

            devices.add(
                ConnectedDevice(
                    id = mac.ifBlank { ip }.lowercase(),
                    ipAddress = displayIp,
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

    private fun extractSampleParaNames(xml: String): String {
        return Regex("""<ParaName>\s*([^<]{1,40}?)\s*</ParaName>""", RegexOption.IGNORE_CASE)
            .findAll(xml)
            .map { it.groupValues[1].trim() }
            .distinct()
            .take(12)
            .joinToString(",")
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

    private fun extractSessionTokenFromText(text: String): String {
        return Regex("""_sessionTOKEN["']?\s*[:=]\s*["']?([A-Za-z0-9]+)""")
            .find(text)?.groupValues?.get(1).orEmpty()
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

    companion object {
        private val IP_REGEX = Regex("""^\d{1,3}(\.\d{1,3}){3}$""")
        private val DEVICE_KEYWORDS = listOf(
            "dev", "assoc", "client", "dhcp", "host", "wlan", "wifi", "lan", "topo", "sta", "ssid", "localnet", "status", "home"
        )
        private val FILTER_KEYWORDS = listOf(
            "macfilter", "filter", "access", "blacklist", "parental", "acl"
        )
    }
}

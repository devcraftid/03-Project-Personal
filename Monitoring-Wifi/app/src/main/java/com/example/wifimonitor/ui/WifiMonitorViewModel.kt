package com.example.wifimonitor.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.wifimonitor.data.local.DevicePreferences
import com.example.wifimonitor.data.model.BlockOutcome
import com.example.wifimonitor.data.model.BlockedDeviceEntry
import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.ConnectionMode
import com.example.wifimonitor.data.model.DeviceEvent
import com.example.wifimonitor.data.model.DeviceFilter
import com.example.wifimonitor.data.model.DeviceMeta
import com.example.wifimonitor.data.model.EventType
import com.example.wifimonitor.data.model.RouterConfig
import com.example.wifimonitor.data.model.ScanOutcome
import com.example.wifimonitor.data.model.WifiNetworkInfo
import com.example.wifimonitor.data.network.LanScanner
import com.example.wifimonitor.data.network.TpLinkRouterClient
import com.example.wifimonitor.data.network.WifiInfoProvider
import com.example.wifimonitor.notifications.DeviceAlertNotifier
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.util.UUID

data class MonitorUiState(
    val config: RouterConfig = RouterConfig(),
    val wifiInfo: WifiNetworkInfo = WifiNetworkInfo(),
    val devices: List<ConnectedDevice> = emptyList(),
    val blockedDevices: List<BlockedDeviceEntry> = emptyList(),
    val events: List<DeviceEvent> = emptyList(),
    val filter: DeviceFilter = DeviceFilter.ALL,
    val searchQuery: String = "",
    val isScanning: Boolean = false,
    val sourceLabel: String = "Menunggu pemindaian...",
    val statusDetail: String = "",
    val errorMessage: String? = null,
    val suggestWebView: Boolean = false,
    val suggestLanScan: Boolean = false,
    val lastUpdatedMillis: Long = 0L,
    val secondsUntilNextScan: Int = 0
) {
    val totalActive: Int get() = devices.count { it.isOnline }
    val knownCount: Int get() = devices.count { it.isKnown }
    val unknownCount: Int get() = devices.count { !it.isKnown && !it.isRouter && !it.isCurrentPhone && !it.isBlocked }
    val blockedCount: Int get() = blockedDevices.size

    val filteredDevices: List<ConnectedDevice>
        get() {
            val query = searchQuery.trim().lowercase()
            return devices.filter { device ->
                val matchesFilter = when (filter) {
                    DeviceFilter.ALL -> true
                    DeviceFilter.UNKNOWN -> !device.isKnown && !device.isRouter && !device.isCurrentPhone && !device.isBlocked
                    DeviceFilter.KNOWN -> device.isKnown || device.isRouter || device.isCurrentPhone
                    DeviceFilter.ONLINE -> device.isOnline
                    DeviceFilter.BLOCKED -> device.isBlocked
                }
                val matchesQuery = query.isEmpty() ||
                    device.displayName.lowercase().contains(query) ||
                    device.hostname.lowercase().contains(query) ||
                    device.ipAddress.contains(query) ||
                    device.macAddress.lowercase().contains(query) ||
                    device.vendor.lowercase().contains(query)
                matchesFilter && matchesQuery
            }
        }
}

class WifiMonitorViewModel(application: Application) : AndroidViewModel(application) {

    private val prefs = DevicePreferences(application)
    private val wifiInfoProvider = WifiInfoProvider(application)
    private val tpLinkClient = TpLinkRouterClient()
    private val lanScanner = LanScanner()
    private val notifier = DeviceAlertNotifier(application)

    private var pollingJob: Job? = null
    private var previousDeviceMap: Map<String, ConnectedDevice> = emptyMap()
    private var hasCompletedFirstScan = false

    private val _uiState = MutableStateFlow(
        MonitorUiState(
            config = prefs.loadConfig(),
            wifiInfo = wifiInfoProvider.getCurrentWifiInfo(),
            blockedDevices = prefs.loadBlockedEntries(),
            events = prefs.loadEvents()
        )
    )
    val uiState: StateFlow<MonitorUiState> = _uiState.asStateFlow()

    init {
        startRealtimeLoop()
    }

    fun startRealtimeLoop() {
        pollingJob?.cancel()
        pollingJob = viewModelScope.launch {
            while (isActive) {
                performScan()

                val config = _uiState.value.config
                if (!config.autoRefreshEnabled) {
                    _uiState.update { it.copy(secondsUntilNextScan = 0) }
                    break
                }

                for (remaining in config.refreshIntervalSeconds downTo 1) {
                    _uiState.update { it.copy(secondsUntilNextScan = remaining) }
                    delay(1000L)
                }
            }
        }
    }

    fun refreshNow() {
        viewModelScope.launch {
            performScan()
        }
    }

    fun setFilter(filter: DeviceFilter) {
        _uiState.update { it.copy(filter = filter) }
    }

    fun setSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun updateConfig(newConfig: RouterConfig) {
        prefs.saveConfig(newConfig)
        _uiState.update {
            it.copy(
                config = newConfig,
                sourceLabel = newConfig.mode.label,
                statusDetail = "Menghubungkan...",
                errorMessage = null,
                suggestWebView = false,
                suggestLanScan = false
            )
        }
        hasCompletedFirstScan = false
        previousDeviceMap = emptyMap()
        startRealtimeLoop()
    }

    fun switchMode(mode: ConnectionMode) {
        val current = _uiState.value.config
        if (current.mode != mode) {
            updateConfig(current.copy(mode = mode))
        }
    }

    fun saveDeviceDetails(device: ConnectedDevice, alias: String, isKnown: Boolean) {
        val meta = DeviceMeta(alias = alias.trim(), isKnown = isKnown)
        prefs.saveDeviceMeta(device.id, meta)

        _uiState.update { state ->
            val updatedList = state.devices.map { item ->
                if (item.id == device.id) {
                    item.copy(alias = meta.alias, isKnown = meta.isKnown)
                } else {
                    item
                }
            }
            state.copy(devices = updatedList)
        }

        previousDeviceMap = _uiState.value.devices.associateBy { it.id }
    }

    fun toggleBlockDevice(
        device: ConnectedDevice,
        block: Boolean,
        onResult: (BlockOutcome) -> Unit
    ) {
        if (device.isRouter || device.isCurrentPhone) {
            onResult(BlockOutcome.Failure("Tidak dapat memblokir router atau HP ini sendiri."))
            return
        }

        viewModelScope.launch {
            val config = _uiState.value.config
            val outcome = tpLinkClient.setDeviceBlocked(
                config = config,
                macAddress = device.macAddress,
                description = device.displayName,
                blocked = block
            )

            if (outcome is BlockOutcome.Success) {
                if (block) {
                    prefs.saveBlockedEntry(
                        BlockedDeviceEntry(
                            macAddress = device.macAddress,
                            name = device.displayName,
                            ipAddress = device.ipAddress,
                            blockedAtMillis = System.currentTimeMillis()
                        )
                    )
                } else {
                    prefs.removeBlockedEntry(device.macAddress)
                }
                val event = DeviceEvent(
                    id = UUID.randomUUID().toString(),
                    deviceName = device.displayName,
                    deviceKey = device.id,
                    ipAddress = device.ipAddress,
                    type = if (block) EventType.BLOCKED else EventType.UNBLOCKED,
                    timestampMillis = System.currentTimeMillis()
                )
                val updatedEvents = (listOf(event) + _uiState.value.events).take(80)
                prefs.saveEvents(updatedEvents)

                _uiState.update { state ->
                    state.copy(
                        devices = state.devices.map { item ->
                            if (item.id == device.id) item.copy(isBlocked = block) else item
                        },
                        blockedDevices = prefs.loadBlockedEntries(),
                        events = updatedEvents
                    )
                }
            }

            onResult(outcome)
        }
    }

    fun unblockByEntry(
        entry: BlockedDeviceEntry,
        onResult: (BlockOutcome) -> Unit
    ) {
        viewModelScope.launch {
            val config = _uiState.value.config
            val outcome = tpLinkClient.setDeviceBlocked(
                config = config,
                macAddress = entry.macAddress,
                description = entry.name,
                blocked = false
            )

            if (outcome is BlockOutcome.Success) {
                prefs.removeBlockedEntry(entry.macAddress)
                val event = DeviceEvent(
                    id = UUID.randomUUID().toString(),
                    deviceName = entry.name,
                    deviceKey = entry.macAddress.lowercase(),
                    ipAddress = entry.ipAddress,
                    type = EventType.UNBLOCKED,
                    timestampMillis = System.currentTimeMillis()
                )
                val updatedEvents = (listOf(event) + _uiState.value.events).take(80)
                prefs.saveEvents(updatedEvents)

                _uiState.update { state ->
                    state.copy(
                        devices = state.devices.map { item ->
                            if (item.macAddress.equals(entry.macAddress, ignoreCase = true)) {
                                item.copy(isBlocked = false)
                            } else {
                                item
                            }
                        },
                        blockedDevices = prefs.loadBlockedEntries(),
                        events = updatedEvents
                    )
                }
            }

            onResult(outcome)
        }
    }

    fun clearEvents() {
        prefs.saveEvents(emptyList())
        _uiState.update { it.copy(events = emptyList()) }
    }

    fun useDetectedGatewayIp() {
        val gateway = wifiInfoProvider.getCurrentWifiInfo().gatewayIp
        if (gateway.isNotBlank() && gateway != "-") {
            updateConfig(_uiState.value.config.copy(routerIp = gateway))
        }
    }

    private suspend fun performScan() {
        val wifiInfo = wifiInfoProvider.getCurrentWifiInfo()
        val config = _uiState.value.config

        _uiState.update {
            it.copy(
                wifiInfo = wifiInfo,
                isScanning = true
            )
        }

        val outcome = when (config.mode) {
            ConnectionMode.TPLINK_ROUTER ->
                tpLinkClient.fetchConnectedDevices(config, wifiInfo.gatewayIp)

            ConnectionMode.LAN_SCAN ->
                lanScanner.scanLocalNetwork(wifiInfo)
        }

        when (outcome) {
            is ScanOutcome.Success -> {
                val metaMap = prefs.loadDeviceMetaMap()
                val blockedMacs = prefs.loadBlockedMacs()
                val merged = outcome.devices.map { device ->
                    val meta = metaMap[device.id.lowercase()]
                    val isBlocked = device.macAddress.isNotBlank() &&
                        blockedMacs.contains(device.macAddress.uppercase())
                    if (meta != null) {
                        device.copy(
                            alias = meta.alias,
                            isKnown = meta.isKnown || device.isRouter || device.isCurrentPhone,
                            isBlocked = isBlocked
                        )
                    } else {
                        device.copy(isBlocked = isBlocked)
                    }
                }.sortedWith(
                    compareByDescending<ConnectedDevice> { it.isRouter }
                        .thenByDescending { !it.isKnown }
                        .thenByDescending { it.isCurrentPhone }
                        .thenBy { it.displayName.lowercase() }
                )

                val newEvents = computeDeviceEvents(merged, config.notifyOnNewDevice)
                val combinedEvents = (newEvents + _uiState.value.events).take(80)
                if (newEvents.isNotEmpty()) {
                    prefs.saveEvents(combinedEvents)
                }

                previousDeviceMap = merged.associateBy { it.id }
                hasCompletedFirstScan = true

                _uiState.update {
                    it.copy(
                        devices = merged,
                        events = combinedEvents,
                        isScanning = false,
                        sourceLabel = outcome.sourceLabel,
                        statusDetail = outcome.detailMessage,
                        errorMessage = null,
                        suggestWebView = false,
                        suggestLanScan = false,
                        lastUpdatedMillis = System.currentTimeMillis()
                    )
                }
            }

            is ScanOutcome.Failure -> {
                _uiState.update {
                    it.copy(
                        isScanning = false,
                        errorMessage = outcome.message,
                        suggestWebView = outcome.suggestWebView,
                        suggestLanScan = outcome.suggestLanScan,
                        statusDetail = "Gagal memperbarui data"
                    )
                }
            }
        }
    }

    private fun computeDeviceEvents(
        currentList: List<ConnectedDevice>,
        notifyOnJoin: Boolean
    ): List<DeviceEvent> {
        if (!hasCompletedFirstScan) return emptyList()

        val now = System.currentTimeMillis()
        val currentMap = currentList.associateBy { it.id }
        val generated = mutableListOf<DeviceEvent>()

        // Perangkat baru bergabung
        currentMap.forEach { (id, device) ->
            if (!previousDeviceMap.containsKey(id)) {
                generated.add(
                    DeviceEvent(
                        id = UUID.randomUUID().toString(),
                        deviceName = device.displayName,
                        deviceKey = id,
                        ipAddress = device.ipAddress,
                        type = EventType.JOINED,
                        timestampMillis = now
                    )
                )
                if (notifyOnJoin && !device.isRouter && !device.isCurrentPhone) {
                    notifier.notifyNewDevice(device.displayName, device.ipAddress)
                }
            }
        }

        // Perangkat keluar / terputus
        previousDeviceMap.forEach { (id, oldDevice) ->
            if (!currentMap.containsKey(id)) {
                generated.add(
                    DeviceEvent(
                        id = UUID.randomUUID().toString(),
                        deviceName = oldDevice.displayName,
                        deviceKey = id,
                        ipAddress = oldDevice.ipAddress,
                        type = EventType.LEFT,
                        timestampMillis = now
                    )
                )
            }
        }

        return generated
    }

    override fun onCleared() {
        super.onCleared()
        pollingJob?.cancel()
    }
}

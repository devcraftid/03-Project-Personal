package com.example.wifimonitor

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Radar
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.wifimonitor.data.model.BlockOutcome
import com.example.wifimonitor.ui.WifiMonitorViewModel
import com.example.wifimonitor.ui.screens.HistoryScreen
import com.example.wifimonitor.ui.screens.MonitorScreen
import com.example.wifimonitor.ui.screens.SettingsScreen
import com.example.wifimonitor.ui.theme.AccentCyan
import com.example.wifimonitor.ui.theme.BgDark
import com.example.wifimonitor.ui.theme.SurfaceDark
import com.example.wifimonitor.ui.theme.TextSecondary
import com.example.wifimonitor.ui.theme.WiFiMonitorTheme
import kotlinx.coroutines.launch

private enum class AppTab(val label: String, val icon: ImageVector) {
    MONITOR("Monitor", Icons.Rounded.Radar),
    HISTORY("Riwayat", Icons.Rounded.History),
    SETTINGS("Pengaturan", Icons.Rounded.Settings)
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            WiFiMonitorTheme {
                WiFiMonitorApp()
            }
        }
    }
}

@Composable
private fun WiFiMonitorApp(vm: WifiMonitorViewModel = viewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var activeTab by remember { mutableStateOf(AppTab.MONITOR) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) {
        vm.refreshNow()
    }

    LaunchedEffect(Unit) {
        val permissions = buildList {
            add(Manifest.permission.ACCESS_FINE_LOCATION)
            add(Manifest.permission.ACCESS_COARSE_LOCATION)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }.toTypedArray()
        permissionLauncher.launch(permissions)
    }

    Scaffold(
        containerColor = BgDark,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            NavigationBar(containerColor = SurfaceDark) {
                AppTab.entries.forEach { tab ->
                    NavigationBarItem(
                        selected = activeTab == tab,
                        onClick = { activeTab = tab },
                        icon = { Icon(imageVector = tab.icon, contentDescription = tab.label) },
                        label = { Text(tab.label) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = AccentCyan,
                            selectedTextColor = AccentCyan,
                            indicatorColor = AccentCyan.copy(alpha = 0.16f),
                            unselectedIconColor = TextSecondary,
                            unselectedTextColor = TextSecondary
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when (activeTab) {
                AppTab.MONITOR -> MonitorScreen(
                    state = state,
                    onRefresh = vm::refreshNow,
                    onFilterChange = vm::setFilter,
                    onSearchChange = vm::setSearchQuery,
                    onSaveDeviceDetails = vm::saveDeviceDetails,
                    onToggleBlockDevice = { device, block, onDone ->
                        vm.toggleBlockDevice(device, block) { outcome ->
                            val msg = when (outcome) {
                                is BlockOutcome.Success -> outcome.message
                                is BlockOutcome.Failure -> outcome.message
                            }
                            onDone()
                            scope.launch {
                                snackbarHostState.showSnackbar(msg)
                            }
                        }
                    },
                    onUnblockEntry = { entry, onDone ->
                        vm.unblockByEntry(entry) { outcome ->
                            val msg = when (outcome) {
                                is BlockOutcome.Success -> outcome.message
                                is BlockOutcome.Failure -> outcome.message
                            }
                            onDone()
                            scope.launch {
                                snackbarHostState.showSnackbar(msg)
                            }
                        }
                    },
                    onSwitchMode = { mode ->
                        vm.switchMode(mode)
                        scope.launch {
                            snackbarHostState.showSnackbar("Mode diubah ke ${mode.label}")
                        }
                    }
                )

                AppTab.HISTORY -> HistoryScreen(
                    events = state.events,
                    onClearEvents = {
                        vm.clearEvents()
                        scope.launch {
                            snackbarHostState.showSnackbar("Riwayat koneksi dibersihkan")
                        }
                    }
                )

                AppTab.SETTINGS -> SettingsScreen(
                    config = state.config,
                    wifiInfo = state.wifiInfo,
                    onSaveConfig = vm::updateConfig,
                    onSavedFeedback = {
                        activeTab = AppTab.MONITOR
                        scope.launch {
                            snackbarHostState.showSnackbar("Pengaturan disimpan. Memulai pemindaian...")
                        }
                    }
                )
            }
        }
    }
}

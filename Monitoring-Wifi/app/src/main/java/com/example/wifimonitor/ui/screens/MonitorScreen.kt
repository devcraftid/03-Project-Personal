package com.example.wifimonitor.ui.screens

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DevicesOther
import androidx.compose.material.icons.rounded.Laptop
import androidx.compose.material.icons.rounded.Radar
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Router
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.material.icons.rounded.TabletAndroid
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wifimonitor.data.model.BlockedDeviceEntry
import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.ConnectionMode
import com.example.wifimonitor.data.model.DeviceFilter
import com.example.wifimonitor.data.model.DeviceType
import com.example.wifimonitor.ui.MonitorUiState
import com.example.wifimonitor.ui.theme.AccentAmber
import com.example.wifimonitor.ui.theme.AccentCoral
import com.example.wifimonitor.ui.theme.AccentCyan
import com.example.wifimonitor.ui.theme.AccentEmerald
import com.example.wifimonitor.ui.theme.BgDark
import com.example.wifimonitor.ui.theme.BorderSubtle
import com.example.wifimonitor.ui.theme.SurfaceDark
import com.example.wifimonitor.ui.theme.SurfaceElevated
import com.example.wifimonitor.ui.theme.TextPrimary
import com.example.wifimonitor.ui.theme.TextSecondary
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun MonitorScreen(
    state: MonitorUiState,
    onRefresh: () -> Unit,
    onFilterChange: (DeviceFilter) -> Unit,
    onSearchChange: (String) -> Unit,
    onSaveDeviceDetails: (ConnectedDevice, String, Boolean) -> Unit,
    onToggleBlockDevice: (ConnectedDevice, Boolean, () -> Unit) -> Unit,
    onUnblockEntry: (BlockedDeviceEntry, () -> Unit) -> Unit,
    onSwitchMode: (ConnectionMode) -> Unit
) {
    var selectedDevice by remember { mutableStateOf<ConnectedDevice?>(null) }
    var unblockingMac by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDark)
    ) {
        // Header dengan status realtime
        HeaderSection(
            state = state,
            onRefresh = onRefresh
        )

        LazyColumn(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                StatsRow(
                    active = state.totalActive,
                    known = state.knownCount,
                    unknown = state.unknownCount,
                    blocked = state.blockedCount
                )
            }

            if (state.errorMessage != null) {
                item {
                    DiagnosticCard(
                        message = state.errorMessage,
                        suggestLanScan = state.suggestLanScan,
                        onUseLanScan = { onSwitchMode(ConnectionMode.LAN_SCAN) }
                    )
                }
            }

            item {
                SearchAndFilterBar(
                    searchQuery = state.searchQuery,
                    onSearchChange = onSearchChange,
                    selectedFilter = state.filter,
                    onFilterChange = onFilterChange,
                    unknownCount = state.unknownCount,
                    blockedCount = state.blockedCount
                )
            }

            if (state.filter == DeviceFilter.BLOCKED) {
                val query = state.searchQuery.trim().lowercase()
                val visibleBlocked = state.blockedDevices.filter { entry ->
                    query.isEmpty() ||
                        entry.name.lowercase().contains(query) ||
                        entry.macAddress.lowercase().contains(query) ||
                        entry.ipAddress.contains(query)
                }
                if (visibleBlocked.isEmpty()) {
                    item {
                        EmptyBlockedState()
                    }
                } else {
                    items(visibleBlocked, key = { "blocked-${it.macAddress}" }) { entry ->
                        BlockedDeviceCard(
                            entry = entry,
                            isUnblocking = unblockingMac == entry.macAddress,
                            onUnblock = {
                                unblockingMac = entry.macAddress
                                onUnblockEntry(entry) {
                                    if (unblockingMac == entry.macAddress) {
                                        unblockingMac = null
                                    }
                                }
                            }
                        )
                    }
                }
            } else {
                val visibleDevices = state.filteredDevices
                if (visibleDevices.isEmpty() && !state.isScanning) {
                    item {
                        EmptyDeviceState(
                            isFiltered = state.searchQuery.isNotBlank() || state.filter != DeviceFilter.ALL,
                            onRefresh = onRefresh
                        )
                    }
                } else {
                    items(visibleDevices, key = { it.id }) { device ->
                        DeviceCard(
                            device = device,
                            onClick = { selectedDevice = device }
                        )
                    }
                }
            }

            item {
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }

    selectedDevice?.let { device ->
        DeviceDetailDialog(
            device = device,
            onDismiss = { selectedDevice = null },
            onSave = { alias, isKnown ->
                onSaveDeviceDetails(device, alias, isKnown)
                selectedDevice = null
            },
            onToggleBlock = { block, onDone ->
                onToggleBlockDevice(device, block) {
                    onDone()
                    selectedDevice = null
                }
            }
        )
    }
}

@Composable
private fun HeaderSection(
    state: MonitorUiState,
    onRefresh: () -> Unit
) {
    val pulseTransition = rememberInfiniteTransition(label = "pulse")
    val pulseAlpha by pulseTransition.animateFloat(
        initialValue = 0.35f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(900),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseAlpha"
    )

    Surface(
        color = SurfaceDark,
        tonalElevation = 0.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(9.dp)
                                .alpha(if (state.errorMessage == null) pulseAlpha else 1f)
                                .clip(CircleShape)
                                .background(
                                    when {
                                        state.errorMessage != null -> AccentCoral
                                        state.isScanning -> AccentCyan
                                        else -> AccentEmerald
                                    }
                                )
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = if (state.config.autoRefreshEnabled) "LIVE MONITOR" else "MANUAL MONITOR",
                            color = if (state.errorMessage == null) AccentEmerald else AccentCoral,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.sp
                        )
                        if (state.config.autoRefreshEnabled && state.secondsUntilNextScan > 0 && !state.isScanning) {
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "• ${state.secondsUntilNextScan}d",
                                color = TextSecondary,
                                fontSize = 11.sp
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (state.wifiInfo.isConnectedToWifi) {
                            state.wifiInfo.ssid
                        } else {
                            "WiFi Monitor"
                        },
                        color = TextPrimary,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                IconButton(
                    onClick = onRefresh,
                    enabled = !state.isScanning,
                    modifier = Modifier
                        .size(42.dp)
                        .clip(CircleShape)
                        .background(SurfaceElevated)
                ) {
                    if (state.isScanning) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            color = AccentCyan,
                            strokeWidth = 2.dp
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = "Muat Ulang",
                            tint = AccentCyan
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Wifi,
                        contentDescription = null,
                        tint = TextSecondary,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(5.dp))
                    Text(
                        text = if (state.statusDetail.isNotBlank()) {
                            "${state.sourceLabel} • ${state.statusDetail}"
                        } else {
                            state.sourceLabel
                        },
                        color = TextSecondary,
                        fontSize = 11.5.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                if (state.lastUpdatedMillis > 0L) {
                    Spacer(modifier = Modifier.width(8.dp))
                    val formatted = remember(state.lastUpdatedMillis) {
                        SimpleDateFormat("HH:mm:ss", Locale.getDefault())
                            .format(Date(state.lastUpdatedMillis))
                    }
                    Text(
                        text = formatted,
                        color = AccentCyan,
                        fontSize = 11.5.sp,
                        fontFamily = FontFamily.Monospace
                    )
                }
            }
        }
    }
}

@Composable
private fun StatsRow(
    active: Int,
    known: Int,
    unknown: Int,
    blocked: Int
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        StatCard(
            label = "Aktif",
            value = active.toString(),
            accent = AccentCyan,
            modifier = Modifier.weight(1f)
        )
        StatCard(
            label = "Dikenal",
            value = known.toString(),
            accent = AccentEmerald,
            modifier = Modifier.weight(1f)
        )
        StatCard(
            label = "Asing",
            value = unknown.toString(),
            accent = if (unknown > 0) AccentAmber else TextSecondary,
            modifier = Modifier.weight(1f)
        )
        StatCard(
            label = "Diblokir",
            value = blocked.toString(),
            accent = if (blocked > 0) AccentCoral else TextSecondary,
            modifier = Modifier.weight(1f)
        )
    }
}

@Composable
private fun StatCard(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 14.dp, horizontal = 12.dp)
        ) {
            Text(
                text = value,
                color = accent,
                fontSize = 24.sp,
                fontWeight = FontWeight.ExtraBold
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = label,
                color = TextSecondary,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium
            )
        }
    }
}

@Composable
private fun DiagnosticCard(
    message: String,
    suggestLanScan: Boolean,
    onUseLanScan: () -> Unit
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF281A1F)),
        border = BorderStroke(1.dp, AccentCoral.copy(alpha = 0.5f))
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = AccentCoral,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Info Koneksi Router",
                    color = TextPrimary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = message,
                color = TextPrimary.copy(alpha = 0.9f),
                fontSize = 12.sp,
                lineHeight = 18.sp
            )
            Spacer(modifier = Modifier.height(10.dp))
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (suggestLanScan) {
                    Button(
                        onClick = onUseLanScan,
                        colors = ButtonDefaults.buttonColors(containerColor = AccentCyan),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Radar,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Scan WiFi Lokal", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}

@Composable
private fun SearchAndFilterBar(
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    selectedFilter: DeviceFilter,
    onFilterChange: (DeviceFilter) -> Unit,
    unknownCount: Int,
    blockedCount: Int
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(
            value = searchQuery,
            onValueChange = onSearchChange,
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            placeholder = {
                Text(
                    "Cari nama, IP, MAC, atau merek...",
                    color = TextSecondary,
                    fontSize = 13.sp
                )
            },
            leadingIcon = {
                Icon(
                    imageVector = Icons.Rounded.Search,
                    contentDescription = null,
                    tint = TextSecondary
                )
            },
            trailingIcon = {
                if (searchQuery.isNotEmpty()) {
                    IconButton(onClick = { onSearchChange("") }) {
                        Icon(
                            imageVector = Icons.Rounded.Close,
                            contentDescription = "Hapus",
                            tint = TextSecondary
                        )
                    }
                }
            },
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = SurfaceDark,
                unfocusedContainerColor = SurfaceDark,
                focusedBorderColor = AccentCyan,
                unfocusedBorderColor = BorderSubtle,
                focusedTextColor = TextPrimary,
                unfocusedTextColor = TextPrimary
            )
        )

        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            DeviceFilter.entries.forEach { filter ->
                val chipLabel = when {
                    filter == DeviceFilter.UNKNOWN && unknownCount > 0 -> "${filter.label} ($unknownCount)"
                    filter == DeviceFilter.BLOCKED && blockedCount > 0 -> "${filter.label} ($blockedCount)"
                    else -> filter.label
                }
                FilterChip(
                    selected = selectedFilter == filter,
                    onClick = { onFilterChange(filter) },
                    label = {
                        Text(
                            text = chipLabel,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                    },
                    colors = FilterChipDefaults.filterChipColors(
                        containerColor = SurfaceDark,
                        labelColor = TextSecondary,
                        selectedContainerColor = AccentCyan.copy(alpha = 0.2f),
                        selectedLabelColor = AccentCyan
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        enabled = true,
                        selected = selectedFilter == filter,
                        borderColor = BorderSubtle,
                        selectedBorderColor = AccentCyan
                    )
                )
            }
        }
    }
}

@Composable
private fun DeviceCard(
    device: ConnectedDevice,
    onClick: () -> Unit
) {
    val statusColor = when {
        device.isBlocked -> AccentCoral
        device.isRouter -> AccentCyan
        device.isCurrentPhone -> AccentEmerald
        device.isKnown -> AccentEmerald
        else -> AccentAmber
    }
    val statusLabel = when {
        device.isBlocked -> "Diblokir"
        device.isRouter -> "Router"
        device.isCurrentPhone -> "HP Ini"
        device.isKnown -> "Dikenal"
        else -> "Asing"
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(
            width = 1.dp,
            color = if (!device.isKnown && !device.isRouter && !device.isCurrentPhone) {
                AccentAmber.copy(alpha = 0.45f)
            } else {
                BorderSubtle
            }
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(statusColor.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = deviceIcon(device.deviceType),
                    contentDescription = null,
                    tint = statusColor,
                    modifier = Modifier.size(24.dp)
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = device.displayName,
                        color = TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false)
                    )
                    Surface(
                        color = statusColor.copy(alpha = 0.16f),
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            text = statusLabel,
                            color = statusColor,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = buildString {
                        append(device.ipAddress)
                        if (device.macAddress.isNotBlank()) {
                            append(" • ")
                            append(device.macAddress)
                        }
                    },
                    color = TextSecondary,
                    fontSize = 11.5.sp,
                    fontFamily = FontFamily.Monospace,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(3.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = device.connectionType,
                        color = AccentCyan,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Medium
                    )
                    if (device.vendor.isNotBlank()) {
                        Text(
                            text = "• ${device.vendor}",
                            color = TextSecondary,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    if (device.signalInfo.isNotBlank()) {
                        Text(
                            text = "• ${device.signalInfo}",
                            color = TextSecondary,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun BlockedDeviceCard(
    entry: BlockedDeviceEntry,
    isUnblocking: Boolean,
    onUnblock: () -> Unit
) {
    val timeLabel = remember(entry.blockedAtMillis) {
        SimpleDateFormat("dd MMM • HH:mm", Locale.getDefault())
            .format(Date(entry.blockedAtMillis))
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, AccentCoral.copy(alpha = 0.55f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(AccentCoral.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.Block,
                    contentDescription = null,
                    tint = AccentCoral,
                    modifier = Modifier.size(22.dp)
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = entry.name,
                    color = TextPrimary,
                    fontSize = 14.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = if (entry.ipAddress != "-" && entry.ipAddress.isNotBlank()) {
                        "${entry.ipAddress} • ${entry.macAddress}"
                    } else {
                        entry.macAddress
                    },
                    color = TextSecondary,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Diblokir $timeLabel",
                    color = AccentCoral,
                    fontSize = 11.sp
                )
            }

            Spacer(modifier = Modifier.width(8.dp))

            Button(
                onClick = onUnblock,
                enabled = !isUnblocking,
                colors = ButtonDefaults.buttonColors(containerColor = AccentEmerald),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
            ) {
                if (isUnblocking) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(14.dp),
                        color = Color.White,
                        strokeWidth = 2.dp
                    )
                } else {
                    Text(
                        text = "Buka",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
private fun EmptyBlockedState() {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Rounded.CheckCircle,
                contentDescription = null,
                tint = AccentEmerald,
                modifier = Modifier.size(36.dp)
            )
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "Belum ada perangkat yang diblokir",
                color = TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Perangkat yang berhasil diblokir di router akan muncul di sini agar mudah dibuka kembali.",
                color = TextSecondary,
                fontSize = 12.sp
            )
        }
    }
}

@Composable
private fun EmptyDeviceState(
    isFiltered: Boolean,
    onRefresh: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Rounded.Radar,
                contentDescription = null,
                tint = TextSecondary,
                modifier = Modifier.size(36.dp)
            )
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = if (isFiltered) {
                    "Tidak ada perangkat yang cocok"
                } else {
                    "Belum ada perangkat terdeteksi"
                },
                color = TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = if (isFiltered) {
                    "Coba ubah filter atau kata kunci pencarian."
                } else {
                    "Pastikan HP terhubung ke WiFi router, lalu tekan Scan Ulang."
                },
                color = TextSecondary,
                fontSize = 12.sp
            )
            if (!isFiltered) {
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(onClick = onRefresh) {
                    Text("Scan Ulang", color = AccentCyan)
                }
            }
        }
    }
}

@Composable
private fun DeviceDetailDialog(
    device: ConnectedDevice,
    onDismiss: () -> Unit,
    onSave: (String, Boolean) -> Unit,
    onToggleBlock: (Boolean, () -> Unit) -> Unit
) {
    var alias by remember(device.id) { mutableStateOf(device.alias) }
    var isKnown by remember(device.id) { mutableStateOf(device.isKnown) }
    var isBlocking by remember(device.id) { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = SurfaceElevated,
        title = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = deviceIcon(device.deviceType),
                    contentDescription = null,
                    tint = AccentCyan
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Detail Perangkat",
                    color = TextPrimary,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                InfoRow("IP Address", device.ipAddress)
                if (device.macAddress.isNotBlank()) InfoRow("MAC Address", device.macAddress)
                if (device.hostname.isNotBlank()) InfoRow("Hostname", device.hostname)
                if (device.vendor.isNotBlank()) InfoRow("Merek / Vendor", device.vendor)
                InfoRow("Koneksi", device.connectionType)
                if (device.leaseTime.isNotBlank()) InfoRow("Lease DHCP", device.leaseTime)

                Spacer(modifier = Modifier.height(4.dp))
                OutlinedTextField(
                    value = alias,
                    onValueChange = { alias = it },
                    label = { Text("Nama Alias (mis. HP Adik)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AccentCyan,
                        unfocusedBorderColor = BorderSubtle,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary,
                        focusedLabelColor = AccentCyan,
                        unfocusedLabelColor = TextSecondary
                    )
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Rounded.VerifiedUser,
                            contentDescription = null,
                            tint = if (isKnown) AccentEmerald else TextSecondary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = if (isKnown) "Perangkat Dikenal" else "Tandai Dikenal",
                            color = TextPrimary,
                            fontSize = 13.sp
                        )
                    }
                    Switch(
                        checked = isKnown,
                        onCheckedChange = { isKnown = it },
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = Color.White,
                            checkedTrackColor = AccentEmerald
                        )
                    )
                }

                if (!device.isRouter && !device.isCurrentPhone) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Button(
                        onClick = {
                            isBlocking = true
                            onToggleBlock(!device.isBlocked) {
                                isBlocking = false
                            }
                        },
                        enabled = !isBlocking,
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (device.isBlocked) AccentEmerald else AccentCoral
                        ),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        if (isBlocking) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                color = Color.White,
                                strokeWidth = 2.dp
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Mengirim ke Router...", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        } else {
                            Icon(
                                imageVector = if (device.isBlocked) Icons.Rounded.CheckCircle else Icons.Rounded.Block,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = if (device.isBlocked) "Buka Blokir di Router" else "Blokir di Router",
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    Text(
                        text = if (device.macAddress.isBlank()) {
                            "MAC belum terbaca. Gunakan mode Router TP-Link di Pengaturan agar blokir real bekerja."
                        } else {
                            "Blokir dieksekusi langsung ke MAC Filter router."
                        },
                        color = TextSecondary,
                        fontSize = 10.5.sp,
                        lineHeight = 14.sp
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onSave(alias, isKnown) },
                colors = ButtonDefaults.buttonColors(containerColor = AccentCyan)
            ) {
                Text("Simpan", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Batal", color = TextSecondary)
            }
        }
    )
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(text = label, color = TextSecondary, fontSize = 12.sp)
        Text(
            text = value,
            color = TextPrimary,
            fontSize = 12.sp,
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.Medium
        )
    }
}

private fun deviceIcon(type: DeviceType) = when (type) {
    DeviceType.PHONE -> Icons.Rounded.Smartphone
    DeviceType.LAPTOP -> Icons.Rounded.Laptop
    DeviceType.TABLET -> Icons.Rounded.TabletAndroid
    DeviceType.ROUTER -> Icons.Rounded.Router
    DeviceType.TV_IOT -> Icons.Rounded.Tv
    DeviceType.UNKNOWN -> Icons.Rounded.DevicesOther
}

package com.example.wifimonitor.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.wifimonitor.data.model.ConnectionMode
import com.example.wifimonitor.data.model.RouterConfig
import com.example.wifimonitor.data.model.WifiNetworkInfo
import com.example.wifimonitor.ui.theme.AccentCyan
import com.example.wifimonitor.ui.theme.AccentEmerald
import com.example.wifimonitor.ui.theme.BgDark
import com.example.wifimonitor.ui.theme.BorderSubtle
import com.example.wifimonitor.ui.theme.SurfaceDark
import com.example.wifimonitor.ui.theme.TextPrimary
import com.example.wifimonitor.ui.theme.TextSecondary

@Composable
fun SettingsScreen(
    config: RouterConfig,
    wifiInfo: WifiNetworkInfo,
    onSaveConfig: (RouterConfig) -> Unit,
    onSavedFeedback: () -> Unit
) {
    var routerIp by remember(config.routerIp) { mutableStateOf(config.routerIp) }
    var username by remember(config.username) { mutableStateOf(config.username) }
    var password by remember(config.password) { mutableStateOf(config.password) }
    var mode by remember(config.mode) { mutableStateOf(config.mode) }
    var autoRefresh by remember(config.autoRefreshEnabled) { mutableStateOf(config.autoRefreshEnabled) }
    var intervalSec by remember(config.refreshIntervalSeconds) { mutableIntStateOf(config.refreshIntervalSeconds) }
    var notifyNew by remember(config.notifyOnNewDevice) { mutableStateOf(config.notifyOnNewDevice) }
    var passwordVisible by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgDark)
    ) {
        Surface(color = SurfaceDark, modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 14.dp)
            ) {
                Text(
                    text = "Pengaturan Router",
                    color = TextPrimary,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Konfigurasi integrasi TP-Link & interval pemantauan",
                    color = TextSecondary,
                    fontSize = 12.sp
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Pilih sumber data
            item {
                SectionCard(title = "Sumber Data Perangkat") {
                    ConnectionMode.entries.forEach { itemMode ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { mode = itemMode }
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = mode == itemMode,
                                onClick = { mode = itemMode },
                                colors = RadioButtonDefaults.colors(
                                    selectedColor = AccentCyan,
                                    unselectedColor = TextSecondary
                                )
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = itemMode.label,
                                    color = TextPrimary,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = itemMode.description,
                                    color = TextSecondary,
                                    fontSize = 11.5.sp,
                                    lineHeight = 16.sp
                                )
                            }
                        }
                    }
                }
            }

            // Kredensial router TP-Link
            item {
                SectionCard(title = "Login Admin Router (ZTE F672Y / TP-Link)") {
                    OutlinedTextField(
                        value = routerIp,
                        onValueChange = { routerIp = it },
                        label = { Text("Alamat IP Router (mis. 192.168.1.1)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        colors = textFieldColors()
                    )

                    if (wifiInfo.isConnectedToWifi && wifiInfo.gatewayIp != "-") {
                        Spacer(modifier = Modifier.height(6.dp))
                        OutlinedButton(
                            onClick = { routerIp = wifiInfo.gatewayIp },
                            border = BorderStroke(1.dp, AccentCyan)
                        ) {
                            Text(
                                text = "Gunakan Gateway Terdeteksi (${wifiInfo.gatewayIp})",
                                color = AccentCyan,
                                fontSize = 12.sp
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    OutlinedTextField(
                        value = username,
                        onValueChange = { username = it },
                        label = { Text("Username Admin") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        colors = textFieldColors()
                    )

                    Spacer(modifier = Modifier.height(10.dp))
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Password Admin Router") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        visualTransformation = if (passwordVisible) {
                            VisualTransformation.None
                        } else {
                            PasswordVisualTransformation()
                        },
                        trailingIcon = {
                            IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                Icon(
                                    imageVector = if (passwordVisible) {
                                        Icons.Rounded.VisibilityOff
                                    } else {
                                        Icons.Rounded.Visibility
                                    },
                                    contentDescription = "Tampilkan Password",
                                    tint = TextSecondary
                                )
                            }
                        },
                        colors = textFieldColors()
                    )

                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Tip: Router ZTE F672Y (192.168.1.1) terdeteksi otomatis menggunakan login SHA-256 resmi. Kredensial disimpan lokal di HP ini saja. Pilih mode Router (ZTE / TP-Link) untuk membaca MAC asli & mengaktifkan blokir real.",
                        color = TextSecondary,
                        fontSize = 11.sp,
                        lineHeight = 16.sp
                    )
                }
            }

            // Pengaturan realtime & notifikasi
            item {
                SectionCard(title = "Pemantauan Realtime & Notifikasi") {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Auto-Refresh Realtime",
                                color = TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium
                            )
                            Text(
                                text = "Perbarui daftar pengguna WiFi otomatis",
                                color = TextSecondary,
                                fontSize = 11.5.sp
                            )
                        }
                        Switch(
                            checked = autoRefresh,
                            onCheckedChange = { autoRefresh = it },
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = Color.White,
                                checkedTrackColor = AccentEmerald
                            )
                        )
                    }

                    if (autoRefresh) {
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "Interval Scan",
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf(3, 5, 10, 30).forEach { seconds ->
                                FilterChip(
                                    selected = intervalSec == seconds,
                                    onClick = { intervalSec = seconds },
                                    label = { Text("${seconds}d") },
                                    colors = FilterChipDefaults.filterChipColors(
                                        containerColor = BgDark,
                                        labelColor = TextSecondary,
                                        selectedContainerColor = AccentCyan.copy(alpha = 0.2f),
                                        selectedLabelColor = AccentCyan
                                    )
                                )
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Notifikasi Perangkat Baru",
                                color = TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Medium
                            )
                            Text(
                                text = "Kirim peringatan saat ada perangkat asing masuk",
                                color = TextSecondary,
                                fontSize = 11.5.sp
                            )
                        }
                        Switch(
                            checked = notifyNew,
                            onCheckedChange = { notifyNew = it },
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = Color.White,
                                checkedTrackColor = AccentEmerald
                            )
                        )
                    }
                }
            }

            item {
                Button(
                    onClick = {
                        onSaveConfig(
                            config.copy(
                                routerIp = routerIp.trim().ifBlank { "192.168.1.1" },
                                username = username.trim().ifBlank { "admin" },
                                password = password,
                                mode = mode,
                                autoRefreshEnabled = autoRefresh,
                                refreshIntervalSeconds = intervalSec,
                                notifyOnNewDevice = notifyNew
                            )
                        )
                        onSavedFeedback()
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = AccentCyan)
                ) {
                    Text(
                        text = "Simpan & Terapkan",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            item {
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun SectionCard(
    title: String,
    content: @Composable () -> Unit
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceDark),
        border = BorderStroke(1.dp, BorderSubtle)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp)
        ) {
            Text(
                text = title,
                color = AccentCyan,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(10.dp))
            content()
        }
    }
}

@Composable
private fun textFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AccentCyan,
    unfocusedBorderColor = BorderSubtle,
    focusedTextColor = TextPrimary,
    unfocusedTextColor = TextPrimary,
    focusedLabelColor = AccentCyan,
    unfocusedLabelColor = TextSecondary
)

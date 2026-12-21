package com.example.wifimonitor.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val BgDark = Color(0xFF0B1220)
val SurfaceDark = Color(0xFF131D31)
val SurfaceElevated = Color(0xFF1A2740)
val BorderSubtle = Color(0xFF253554)

val AccentCyan = Color(0xFF22D3EE)
val AccentEmerald = Color(0xFF10B981)
val AccentAmber = Color(0xFFF59E0B)
val AccentCoral = Color(0xFFF43F5E)
val TextPrimary = Color(0xFFF1F5F9)
val TextSecondary = Color(0xFF94A3B8)

private val AppDarkColors = darkColorScheme(
    primary = AccentCyan,
    onPrimary = Color(0xFF06202A),
    secondary = AccentEmerald,
    onSecondary = Color(0xFF042419),
    tertiary = AccentAmber,
    background = BgDark,
    onBackground = TextPrimary,
    surface = SurfaceDark,
    onSurface = TextPrimary,
    surfaceVariant = SurfaceElevated,
    onSurfaceVariant = TextSecondary,
    error = AccentCoral,
    onError = Color.White,
    outline = BorderSubtle
)

@Composable
fun WiFiMonitorTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = AppDarkColors,
        content = content
    )
}

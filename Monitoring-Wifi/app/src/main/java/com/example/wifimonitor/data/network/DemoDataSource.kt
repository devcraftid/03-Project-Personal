package com.example.wifimonitor.data.network

import com.example.wifimonitor.data.model.ConnectedDevice
import com.example.wifimonitor.data.model.DeviceType
import com.example.wifimonitor.data.model.ScanOutcome

/**
 * Data simulasi agar pengguna langsung bisa melihat tampilan realtime dashboard,
 * filter, notifikasi perangkat baru, dan riwayat sebelum menghubungkan router TP-Link asli.
 */
class DemoDataSource {

    private var tick = 0

    fun nextSnapshot(): ScanOutcome.Success {
        tick++
        val base = mutableListOf(
            ConnectedDevice(
                id = "router-192.168.0.1",
                ipAddress = "192.168.0.1",
                macAddress = "50:C7:BF:12:34:56",
                hostname = "TP-Link Archer",
                vendor = "TP-Link",
                connectionType = "Gateway",
                isRouter = true,
                isKnown = true,
                deviceType = DeviceType.ROUTER
            ),
            ConnectedDevice(
                id = "a4:5e:60:11:22:33",
                ipAddress = "192.168.0.101",
                macAddress = "A4:5E:60:11:22:33",
                hostname = "iPhone-Raka",
                alias = "HP Raka",
                vendor = "Apple",
                connectionType = "WiFi 5G",
                signalInfo = "-48 dBm",
                leaseTime = "01:52:10",
                isKnown = true,
                isCurrentPhone = true,
                deviceType = DeviceType.PHONE
            ),
            ConnectedDevice(
                id = "34:13:e8:44:55:66",
                ipAddress = "192.168.0.102",
                macAddress = "34:13:E8:44:55:66",
                hostname = "LAPTOP-KANTOR",
                alias = "Laptop Kerja",
                vendor = "Intel",
                connectionType = "WiFi 5G",
                signalInfo = "-54 dBm",
                leaseTime = "01:40:05",
                isKnown = true,
                deviceType = DeviceType.LAPTOP
            ),
            ConnectedDevice(
                id = "24:4b:81:77:88:99",
                ipAddress = "192.168.0.104",
                macAddress = "24:4B:81:77:88:99",
                hostname = "Galaxy-A55",
                vendor = "Samsung",
                connectionType = "WiFi 2.4G",
                signalInfo = "-63 dBm",
                leaseTime = "01:18:42",
                isKnown = false,
                deviceType = DeviceType.PHONE
            ),
            ConnectedDevice(
                id = "30:ae:a4:aa:bb:cc",
                ipAddress = "192.168.0.108",
                macAddress = "30:AE:A4:AA:BB:CC",
                hostname = "Smart-TV-RuangTamu",
                alias = "Smart TV",
                vendor = "Espressif IoT",
                connectionType = "WiFi 2.4G",
                signalInfo = "-59 dBm",
                leaseTime = "01:59:00",
                isKnown = true,
                deviceType = DeviceType.TV_IOT
            )
        )

        // Simulasikan perangkat tamu keluar-masuk tiap beberapa siklus polling
        if (tick % 3 != 0) {
            base.add(
                ConnectedDevice(
                    id = "c8:58:c0:dd:ee:11",
                    ipAddress = "192.168.0.115",
                    macAddress = "C8:58:C0:DD:EE:11",
                    hostname = "RMX3890",
                    vendor = "Realme",
                    connectionType = "WiFi 2.4G",
                    signalInfo = "-71 dBm",
                    leaseTime = "00:25:14",
                    isKnown = false,
                    deviceType = DeviceType.PHONE
                )
            )
        }

        if (tick % 4 == 2 || tick % 4 == 3) {
            base.add(
                ConnectedDevice(
                    id = "64:09:80:99:11:22",
                    ipAddress = "192.168.0.119",
                    macAddress = "64:09:80:99:11:22",
                    hostname = "Redmi-Note-13",
                    vendor = "Xiaomi",
                    connectionType = "WiFi 5G",
                    signalInfo = "-66 dBm",
                    leaseTime = "00:08:30",
                    isKnown = false,
                    deviceType = DeviceType.PHONE
                )
            )
        }

        return ScanOutcome.Success(
            devices = base,
            sourceLabel = "Mode Demo (Simulasi Realtime)",
            detailMessage = "Ganti ke Router TP-Link atau Scan WiFi Lokal di Pengaturan"
        )
    }
}

package com.faceclaw.app

import android.media.AudioDeviceInfo

/** Only call-capable Bluetooth ports can carry speech. Output and input IDs are distinct. */
object BluetoothVoiceRoute {
    data class Port(val id: Int, val type: Int, val address: String) {
        fun headset(): Boolean = id > 0 && (type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
            type == AudioDeviceInfo.TYPE_BLE_HEADSET)
    }

    /** Prefer Android's current headset. AudioManager can expose the source only after SCO starts. */
    fun choose(outputs: List<Port>, currentId: Int?, inputs: List<Port>): Port? {
        val headsets = outputs.filter { it.headset() }
        return headsets.firstOrNull { it.id == currentId }
            ?: headsets.firstOrNull { input(it, headsets, inputs) != null }
            ?: headsets.firstOrNull()
    }

    /** When addresses are redacted, accept only an unambiguous pair for the chosen profile. */
    fun input(sink: Port, outputs: List<Port>, inputs: List<Port>): Port? {
        if (!sink.headset() || sink !in outputs) return null
        val candidates = inputs.filter { it.headset() && it.type == sink.type }
        if (sink.address.isNotBlank()) {
            candidates.singleOrNull { it.address.equals(sink.address, ignoreCase = true) }?.let { return it }
        }
        val only = candidates.singleOrNull() ?: return null
        if (sink.address.isNotBlank() && only.address.isNotBlank()) return null
        return only.takeIf { outputs.count { it.type == sink.type } == 1 }
    }

    fun verified(expected: Port, routes: List<Port>, configured: Port?, silenced: Boolean): Boolean =
        expected.headset() && !silenced && routes.singleOrNull() == expected && configured == expected
}

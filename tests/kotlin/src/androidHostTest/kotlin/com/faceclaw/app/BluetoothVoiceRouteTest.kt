package com.faceclaw.app

import android.media.AudioDeviceInfo
import com.faceclaw.app.BluetoothVoiceRoute.Port
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BluetoothVoiceRouteTest {
    private val route = BluetoothVoiceRoute
    private val classic = Port(8, AudioDeviceInfo.TYPE_BLUETOOTH_SCO, "AA")
    private val source = classic.copy(id = 9)
    private val le = Port(10, AudioDeviceInfo.TYPE_BLE_HEADSET, "BB")
    private val leMic = le.copy(id = 11)
    private val phone = Port(1, AudioDeviceInfo.TYPE_BUILTIN_MIC, "")
    private val stereo = Port(2, AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, "AA")

    @Test
    fun prioritizeCurrentBluetoothHeadsetThenMatchedPairThenDeferredInput() {
        val outputs = listOf(stereo, classic, le)
        assertEquals(le, route.choose(outputs, le.id, listOf(source, leMic)))
        assertEquals(classic, route.choose(outputs, classic.id, listOf(leMic)))
        assertEquals(le, route.choose(outputs, null, listOf(leMic)))
        assertEquals(classic, route.choose(outputs, null, listOf(phone)))
        assertNull(route.choose(listOf(stereo), stereo.id, listOf(phone, source)))
        assertNull(route.choose(emptyList(), null, emptyList()))
    }

    @Test
    fun matchOnlyOneInputOfTheRightProfileAndAddress() {
        val outputs = listOf(classic, le)
        assertEquals(source, route.input(classic, outputs, listOf(phone, source, leMic)))
        assertNull(route.input(classic, outputs, listOf(phone, leMic)))
        assertNull(route.input(classic, outputs, listOf(source.copy(address = "BB"))))
        assertNull(route.input(classic, listOf(le), listOf(source)))
        val redacted = leMic.copy(address = "")
        assertEquals(redacted, route.input(le, outputs, listOf(redacted)))
        assertNull(route.input(le, outputs + le.copy(id = 6), listOf(redacted)))
        assertNull(route.input(le, outputs, listOf(redacted, redacted.copy(id = 7))))
        assertNull(route.input(stereo, listOf(stereo), listOf(stereo)))
    }

    @Test
    fun rejectSilentMissingReplacedAndMixedCaptureRoutes() {
        assertTrue(route.verified(source, listOf(source), source, false))
        assertTrue(route.verified(leMic, listOf(leMic), leMic, false))
        assertFalse(route.verified(source, listOf(source), source, true))
        assertFalse(route.verified(source, listOf(source), null, false))
        assertFalse(route.verified(source, emptyList(), source, false))
        assertFalse(route.verified(source, listOf(source, phone), source, false))
        assertFalse(route.verified(source, listOf(phone), source, false))
        assertFalse(route.verified(source, listOf(source), phone, false))
        assertFalse(route.verified(source, listOf(leMic), leMic, false))
        assertFalse(route.verified(phone, listOf(phone), phone, false))
    }
}

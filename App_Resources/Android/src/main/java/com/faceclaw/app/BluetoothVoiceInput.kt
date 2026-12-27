package com.faceclaw.app

import android.annotation.SuppressLint
import android.annotation.TargetApi
import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioRouting
import android.media.MediaRecorder
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import com.faceclaw.app.BluetoothVoiceRoute.Port
import java.util.concurrent.atomic.AtomicBoolean

/**
 * One short-lived communication route per voice session. All setup, reads and
 * cleanup run on the existing capture worker, never the NativeScript UI thread.
 */
@TargetApi(31)
internal class BluetoothVoiceInput private constructor(
    private val audio: AudioManager,
    private val wanted: () -> Boolean,
) : PcmAudioSource {
    companion object {
        private const val TAG = "FaceClawMic"
        private const val RATE = 16_000
        private const val CHUNK = RATE / 20
        private const val SETUP_MS = 5_000L
        private const val VERIFY_MS = 1_000L
        private const val STALL_MS = 1_500L

        // The communication route is process-wide, even across private reply controllers.
        private val busy = AtomicBoolean(false)

        fun open(context: Context, wanted: () -> Boolean): PcmAudioSource? {
            if (Build.VERSION.SDK_INT < 31 || !wanted()) return null
            val audio = context.getSystemService(AudioManager::class.java) ?: return null
            if (!busy.compareAndSet(false, true)) return null
            val mic = BluetoothVoiceInput(audio, wanted)
            var keep = false
            try {
                keep = mic.connect() && wanted()
                return if (keep) mic else null
            } catch (error: Exception) {
                Log.i(TAG, "BT unavailable: ${error.javaClass.simpleName}")
                return null
            } finally {
                if (!keep) mic.close()
            }
        }
    }

    private fun AudioDeviceInfo.port() = Port(id, type, address.orEmpty())
    private fun outputs() = audio.availableCommunicationDevices.filter { it.isSink }
    private fun inputs() = audio.getDevices(AudioManager.GET_DEVICES_INPUTS).filter { it.isSource }
    private var changedMode = false
    private var requested = false
    private var recorder: AudioRecord? = null
    private lateinit var output: Port
    private lateinit var input: Port
    private var lastData = 0L
    @Volatile private var ready = false
    @Volatile private var lost = false
    private val closed = AtomicBoolean(false)
    private val routing = AudioRouting.OnRoutingChangedListener { device ->
        // A transient reroute during a slow recognition pass must invalidate buffered data.
        if (ready && !closed.get() && runCatching { device.routedDevice?.port() != input }.getOrDefault(true)) {
            lost = true
        }
    }

    @SuppressLint("MissingPermission") // The voice controller checks RECORD_AUDIO before starting.
    private fun connect(): Boolean {
        if (audio.mode != AudioManager.MODE_NORMAL || audio.isMicrophoneMute) return false
        val sinks = outputs()
        output = BluetoothVoiceRoute.choose(sinks.map { it.port() }, audio.communicationDevice?.id,
            inputs().map { it.port() }) ?: return false
        val sink = sinks.first { it.id == output.id }
        if (!wanted()) return false
        audio.mode = AudioManager.MODE_IN_COMMUNICATION
        changedMode = true
        requested = audio.setCommunicationDevice(sink)
        if (!requested) return false

        val until = SystemClock.elapsedRealtime() + SETUP_MS
        while (wanted() && SystemClock.elapsedRealtime() < until) {
            if (audio.communicationDevice?.port() == output) {
                val sources = inputs()
                val match = BluetoothVoiceRoute.input(output, outputs().map { it.port() }, sources.map { it.port() })
                if (match != null) {
                    input = match
                    return beginRecording(sources.first { it.id == input.id })
                }
            }
            SystemClock.sleep(40)
        }
        return false
    }

    @SuppressLint("MissingPermission")
    private fun beginRecording(source: AudioDeviceInfo): Boolean {
        val mono = AudioFormat.CHANNEL_IN_MONO
        val pcm = AudioFormat.ENCODING_PCM_16BIT
        val minimum = AudioRecord.getMinBufferSize(RATE, mono, pcm)
        if (minimum <= 0 || !wanted()) return false
        val r = AudioRecord.Builder()
            .setAudioSource(MediaRecorder.AudioSource.VOICE_COMMUNICATION)
            .setAudioFormat(AudioFormat.Builder().setSampleRate(RATE).setChannelMask(mono).setEncoding(pcm).build())
            .setBufferSizeInBytes(maxOf(minimum, RATE * 2))
            .build()
        recorder = r
        if (r.state != AudioRecord.STATE_INITIALIZED || !r.setPreferredDevice(source)) return false
        r.addOnRoutingChangedListener(routing, Handler(Looper.getMainLooper()))
        if (!wanted() || audio.communicationDevice?.port() != output) return false
        r.startRecording()
        val until = SystemClock.elapsedRealtime() + VERIFY_MS
        val discard = ShortArray(CHUNK * 2)
        var received = false
        while (wanted() && SystemClock.elapsedRealtime() < until) {
            // Config may appear after startRecording. Drop all pre-verification samples
            // and drain the backlog before publishing a source to the HUD.
            val n = r.read(discard, 0, discard.size, AudioRecord.READ_NON_BLOCKING)
            if (n < 0) return false
            received = received || n > 0
            if (received && n < discard.size && verified(r)) {
                ready = true
                if (!verified(r)) return false
                lastData = SystemClock.elapsedRealtime()
                Log.i(TAG, "Verified BT input (${if (input.type == AudioDeviceInfo.TYPE_BLE_HEADSET) "LE" else "SCO"})")
                return true
            }
            SystemClock.sleep(25)
        }
        return false
    }

    private fun verified(r: AudioRecord): Boolean {
        if (lost || closed.get() || r.recordingState != AudioRecord.RECORDSTATE_RECORDING ||
            audio.mode != AudioManager.MODE_IN_COMMUNICATION || audio.isMicrophoneMute ||
            audio.communicationDevice?.port() != output) return false
        val routes = if (Build.VERSION.SDK_INT >= 36) r.routedDevices else listOfNotNull(r.routedDevice)
        val config = r.activeRecordingConfiguration ?: return false
        if (!BluetoothVoiceRoute.verified(input, routes.map { it.port() }, config.audioDevice?.port(),
                config.isClientSilenced)) return false
        val active = r.activeMicrophones
        return active.isNotEmpty() && active.all { it.id == input.id && it.type == input.type } && !lost
    }

    override fun read(pcm: ShortArray): Int {
        val r = recorder ?: return -1
        try {
            var offset = 0
            while (wanted() && offset < pcm.size) {
                if (!verified(r)) return -1
                val n = r.read(pcm, offset, pcm.size - offset, AudioRecord.READ_NON_BLOCKING)
                if (n < 0 || !verified(r)) return -1
                val now = SystemClock.elapsedRealtime()
                if (n > 0) lastData = now
                if (now - lastData >= STALL_MS) return -1
                offset += n
                if (offset < pcm.size) SystemClock.sleep(((pcm.size - offset) / 16).coerceIn(5, 50).toLong())
            }
            return if (wanted() && !lost) offset else -1
        } catch (error: Exception) {
            Log.i(TAG, "Lost BT input: ${error.javaClass.simpleName}")
            return -1
        }
    }

    override fun close() {
        if (!closed.compareAndSet(false, true)) return
        ready = false
        try {
            recorder?.let { r ->
                runCatching { r.removeOnRoutingChangedListener(routing) }
                runCatching { r.stop() }
                runCatching { r.release() }
            }
            recorder = null
            if (requested) runCatching { audio.clearCommunicationDevice() }
            if (changedMode) runCatching { audio.mode = AudioManager.MODE_NORMAL }
            if (changedMode) Log.i(TAG, "BT route released")
        } finally {
            busy.set(false)
        }
    }
}

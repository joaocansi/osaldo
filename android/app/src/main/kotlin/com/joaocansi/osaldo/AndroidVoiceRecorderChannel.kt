package com.joaocansi.osaldo

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.NoiseSuppressor
import android.os.Handler
import android.os.Looper
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import java.io.ByteArrayOutputStream
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.sqrt

/**
 * In-memory 16kHz mono 16-bit PCM voice recorder backed by Android's native
 * [AudioRecord]. Never writes audio files to disk, preserving OSaldo's
 * local-first privacy guarantees.
 */
class AndroidVoiceRecorderChannel(
    private val activity: Activity,
    messenger: BinaryMessenger,
) : MethodChannel.MethodCallHandler, EventChannel.StreamHandler {

    companion object {
        const val METHOD_CHANNEL = "com.joaocansi.osaldo/voice_recorder"
        const val LEVEL_CHANNEL = "com.joaocansi.osaldo/voice_recorder_levels"
        const val REQUEST_RECORD_AUDIO = 9407
        private const val SAMPLE_RATE = 16000
        private const val METER_FRAME_BYTES = 1600 // 50ms @ 16kHz 16-bit mono
        private const val MAX_RECORD_BYTES = SAMPLE_RATE * 2 * 180 // 3 min cap
    }

    private val methodChannel = MethodChannel(messenger, METHOD_CHANNEL)
    private val levelChannel = EventChannel(messenger, LEVEL_CHANNEL)
    private val mainHandler = Handler(Looper.getMainLooper())
    private val lock = Any()
    private val recording = AtomicBoolean(false)

    @Volatile
    private var levelSink: EventChannel.EventSink? = null

    private var audioRecord: AudioRecord? = null
    private var noiseSuppressor: NoiseSuppressor? = null
    private var captureThread: Thread? = null
    private var pcmStream: ByteArrayOutputStream? = null

    private var pendingStartResult: MethodChannel.Result? = null
    private var cancelledDuringPermission = false

    init {
        methodChannel.setMethodCallHandler(this)
        levelChannel.setStreamHandler(this)
    }

    override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
        levelSink = events
    }

    override fun onCancel(arguments: Any?) {
        levelSink = null
    }

    override fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
        when (call.method) {
            "isSupported" -> {
                val hasMic = activity.packageManager.hasSystemFeature(
                    PackageManager.FEATURE_MICROPHONE,
                )
                result.success(hasMic)
            }
            "start" -> handleStart(result)
            "stop" -> handleStop(result)
            "cancel" -> {
                cancelInternal()
                result.success(null)
            }
            else -> result.notImplemented()
        }
    }

    fun onRequestPermissionsResult(
        requestCode: Int,
        grantResults: IntArray,
    ): Boolean {
        if (requestCode != REQUEST_RECORD_AUDIO) return false
        val pending = synchronized(lock) {
            val res = pendingStartResult
            pendingStartResult = null
            res
        } ?: return true

        val granted = grantResults.isNotEmpty() &&
            grantResults[0] == PackageManager.PERMISSION_GRANTED
        val wasCancelled = synchronized(lock) {
            val flag = cancelledDuringPermission
            cancelledDuringPermission = false
            flag
        }

        if (!granted) {
            pending.error(
                "PERMISSION_DENIED",
                "Permita o acesso ao microfone nas configurações do Android para falar com a IA.",
                null,
            )
            return true
        }
        if (wasCancelled) {
            pending.error(
                "PERMISSION_GRANTED_RETRY",
                "Microfone liberado! Segure ou toque novamente para falar.",
                null,
            )
            return true
        }
        startCapture(pending)
        return true
    }

    fun dispose() {
        cancelInternal()
        methodChannel.setMethodCallHandler(null)
        levelChannel.setStreamHandler(null)
        levelSink = null
    }

    private fun handleStart(result: MethodChannel.Result) {
        if (!hasRecordPermission()) {
            synchronized(lock) {
                pendingStartResult?.error(
                    "CANCELLED",
                    "Solicitação anterior de microfone cancelada.",
                    null,
                )
                pendingStartResult = result
                cancelledDuringPermission = false
            }
            ActivityCompat.requestPermissions(
                activity,
                arrayOf(Manifest.permission.RECORD_AUDIO),
                REQUEST_RECORD_AUDIO,
            )
            return
        }
        startCapture(result)
    }

    @SuppressLint("MissingPermission")
    private fun startCapture(result: MethodChannel.Result) {
        cancelInternal()
        val minBuf = AudioRecord.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
        )
        if (minBuf <= 0) {
            result.error(
                "INIT_FAILED",
                "Não foi possível inicializar o microfone neste aparelho.",
                null,
            )
            return
        }
        val bufferSize = maxOf(minBuf * 2, METER_FRAME_BYTES * 2)
        val record = createAudioRecord(bufferSize)
        if (record == null) {
            result.error(
                "INIT_FAILED",
                "Não foi possível abrir o microfone. Verifique se outro app está usando o áudio.",
                null,
            )
            return
        }

        val suppressor = try {
            if (NoiseSuppressor.isAvailable()) {
                NoiseSuppressor.create(record.audioSessionId)?.apply {
                    enabled = true
                }
            } else {
                null
            }
        } catch (_: Throwable) {
            null
        }

        val out = ByteArrayOutputStream(SAMPLE_RATE * 2 * 10)
        try {
            record.startRecording()
        } catch (e: Throwable) {
            suppressor?.release()
            record.release()
            result.error(
                "START_FAILED",
                "Não foi possível iniciar a gravação de áudio: ${e.message ?: "erro interno"}",
                null,
            )
            return
        }

        recording.set(true)
        val worker = Thread({
            val chunk = ByteArray(METER_FRAME_BYTES)
            while (recording.get()) {
                val read = try {
                    record.read(chunk, 0, chunk.size)
                } catch (_: Throwable) {
                    break
                }
                if (read > 0) {
                    synchronized(out) {
                        if (out.size() + read <= MAX_RECORD_BYTES) {
                            out.write(chunk, 0, read)
                        }
                    }
                    val level = computeRmsLevel(chunk, read)
                    mainHandler.post { levelSink?.success(level) }
                } else if (read < 0) {
                    break
                }
            }
        }, "OSaldoVoiceCapture")

        synchronized(lock) {
            audioRecord = record
            noiseSuppressor = suppressor
            pcmStream = out
            captureThread = worker
        }
        worker.start()
        result.success(null)
    }

    private fun handleStop(result: MethodChannel.Result) {
        val (record, suppressor, worker, out) = synchronized(lock) {
            recording.set(false)
            val snapshot = CaptureSnapshot(
                audioRecord,
                noiseSuppressor,
                captureThread,
                pcmStream,
            )
            audioRecord = null
            noiseSuppressor = null
            captureThread = null
            pcmStream = null
            snapshot
        }

        if (record == null || out == null) {
            result.success(null)
            return
        }

        Thread({
            try {
                if (record.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
                    record.stop()
                }
            } catch (_: Throwable) {
            }
            try {
                worker?.join(1500)
            } catch (_: InterruptedException) {
            }
            try {
                suppressor?.release()
            } catch (_: Throwable) {
            }
            try {
                record.release()
            } catch (_: Throwable) {
            }
            val bytes = synchronized(out) { out.toByteArray() }
            mainHandler.post { result.success(bytes) }
        }, "OSaldoVoiceStop").start()
    }

    private fun cancelInternal() {
        val (record, suppressor, worker) = synchronized(lock) {
            if (pendingStartResult != null) {
                cancelledDuringPermission = true
            }
            recording.set(false)
            val snapshot = CaptureSnapshot(
                audioRecord,
                noiseSuppressor,
                captureThread,
                pcmStream,
            )
            audioRecord = null
            noiseSuppressor = null
            captureThread = null
            pcmStream = null
            snapshot
        }

        if (record != null) {
            try {
                if (record.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
                    record.stop()
                }
            } catch (_: Throwable) {
            }
            try {
                worker?.join(500)
            } catch (_: InterruptedException) {
            }
            try {
                suppressor?.release()
            } catch (_: Throwable) {
            }
            try {
                record.release()
            } catch (_: Throwable) {
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun createAudioRecord(bufferSize: Int): AudioRecord? {
        val sources = intArrayOf(
            MediaRecorder.AudioSource.VOICE_RECOGNITION,
            MediaRecorder.AudioSource.MIC,
        )
        for (source in sources) {
            val candidate = try {
                AudioRecord(
                    source,
                    SAMPLE_RATE,
                    AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    bufferSize,
                )
            } catch (_: Throwable) {
                null
            }
            if (candidate != null && candidate.state == AudioRecord.STATE_INITIALIZED) {
                return candidate
            }
            try {
                candidate?.release()
            } catch (_: Throwable) {
            }
        }
        return null
    }

    private fun hasRecordPermission(): Boolean =
        ContextCompat.checkSelfPermission(
            activity,
            Manifest.permission.RECORD_AUDIO,
        ) == PackageManager.PERMISSION_GRANTED

    private fun computeRmsLevel(pcmBytes: ByteArray, length: Int): Double {
        val sampleCount = length / 2
        if (sampleCount == 0) return 0.0
        var sumSquares = 0.0
        var i = 0
        while (i + 1 < length) {
            val lo = pcmBytes[i].toInt() and 0xFF
            val hi = pcmBytes[i + 1].toInt()
            val sample = ((hi shl 8) or lo).toShort().toDouble() / 32768.0
            sumSquares += sample * sample
            i += 2
        }
        val rms = sqrt(sumSquares / sampleCount)
        return (rms / 0.18).coerceIn(0.0, 1.0)
    }

    private data class CaptureSnapshot(
        val record: AudioRecord?,
        val suppressor: NoiseSuppressor?,
        val worker: Thread?,
        val out: ByteArrayOutputStream?,
    )
}

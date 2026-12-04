import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';

class RecordedAudio {
  const RecordedAudio({
    required this.bytes,
    required this.format,
    required this.duration,
  });

  final Uint8List bytes;
  final String format;
  final Duration duration;
}

class VoiceRecorderException implements Exception {
  const VoiceRecorderException(this.message);

  final String message;

  @override
  String toString() => message;
}

/// Real-time speech / silence state emitted while recording.
class VoiceRecordingState {
  const VoiceRecordingState({
    this.level = 0,
    this.speechDetected = false,
    this.silenceProgress = 0,
    this.shouldAutoStop = false,
    this.noSpeechTimedOut = false,
  });

  /// Normalized audio amplitude in `[0.0, 1.0]` for live waveform animation.
  final double level;

  /// Whether real speech has been detected since recording started.
  final bool speechDetected;

  /// Progress in `[0.0, 1.0]` through the trailing silence delay after speech.
  final double silenceProgress;

  /// True once trailing silence has lasted at least the configured delay.
  final bool shouldAutoStop;

  /// True if the microphone stayed open without speech past the timeout.
  final bool noSpeechTimedOut;

  bool get isCountingSilence =>
      speechDetected && silenceProgress > 0 && !shouldAutoStop;
}

/// Adaptive voice-activity and trailing-silence detector.
///
/// Calibrates ambient noise during the initial window, requires sustained
/// speech to avoid tripping on a mouse click, and then waits for a configurable
/// [silenceDelay] before signaling [VoiceRecordingState.shouldAutoStop].
/// Resuming speech before the delay finishes resets the silence timer cleanly.
class VoiceActivityTracker {
  VoiceActivityTracker({
    this.autoStopEnabled = true,
    this.silenceDelay = const Duration(milliseconds: 1800),
    this.minSpeechDuration = const Duration(milliseconds: 220),
    this.calibrationWindow = const Duration(milliseconds: 300),
    this.noSpeechTimeout = const Duration(seconds: 10),
    this.minSpeechRms = 0.024,
  });

  final bool autoStopEnabled;
  final Duration silenceDelay;
  final Duration minSpeechDuration;
  final Duration calibrationWindow;
  final Duration noSpeechTimeout;
  final double minSpeechRms;

  Duration _elapsed = Duration.zero;
  Duration _continuousSpeech = Duration.zero;
  Duration _trailingSilence = Duration.zero;
  bool _speechDetected = false;
  double _noiseFloorSum = 0;
  int _noiseSamples = 0;

  double get _threshold {
    if (_noiseSamples == 0) return minSpeechRms;
    final avgNoise = _noiseFloorSum / _noiseSamples;
    return math.max(minSpeechRms, math.min(avgNoise * 2.4, 0.14));
  }

  /// Processes one PCM frame with normalized [rms] in `[0.0, 1.0]` spanning
  /// [frameDuration] and returns the updated [VoiceRecordingState].
  VoiceRecordingState addFrame({
    required double rms,
    required Duration frameDuration,
  }) {
    _elapsed += frameDuration;
    final clampedRms = rms.clamp(0.0, 1.0);
    final visualLevel = (clampedRms / 0.18).clamp(0.0, 1.0);

    // Calibrate quiet background noise early without letting loud speech skew it.
    if (!_speechDetected &&
        _elapsed <= calibrationWindow &&
        clampedRms < 0.05) {
      _noiseFloorSum += clampedRms;
      _noiseSamples++;
    }

    final isSpeechFrame = clampedRms >= _threshold;

    if (isSpeechFrame) {
      _continuousSpeech += frameDuration;
      if (_continuousSpeech >= minSpeechDuration) {
        _speechDetected = true;
      }
      _trailingSilence = Duration.zero;
    } else {
      if (!_speechDetected) {
        _continuousSpeech = Duration.zero;
      } else {
        _trailingSilence += frameDuration;
      }
    }

    if (!_speechDetected) {
      final timedOut = autoStopEnabled && _elapsed >= noSpeechTimeout;
      return VoiceRecordingState(
        level: visualLevel,
        speechDetected: false,
        silenceProgress: 0,
        shouldAutoStop: false,
        noSpeechTimedOut: timedOut,
      );
    }

    if (!autoStopEnabled || silenceDelay.inMilliseconds <= 0) {
      return VoiceRecordingState(
        level: visualLevel,
        speechDetected: true,
        silenceProgress: 0,
        shouldAutoStop: false,
      );
    }

    final progress =
        (_trailingSilence.inMilliseconds / silenceDelay.inMilliseconds).clamp(
          0.0,
          1.0,
        );
    return VoiceRecordingState(
      level: visualLevel,
      speechDetected: true,
      silenceProgress: progress,
      shouldAutoStop: _trailingSilence >= silenceDelay,
    );
  }
}

/// Computes normalized RMS amplitude in `[0.0, 1.0]` for signed 16-bit LE PCM.
double computePcm16Rms(Uint8List bytes) {
  final sampleCount = bytes.length ~/ 2;
  if (sampleCount == 0) return 0;
  final data = ByteData.sublistView(bytes);
  var sumSquares = 0.0;
  for (var i = 0; i < sampleCount; i++) {
    final sample = data.getInt16(i * 2, Endian.little) / 32768.0;
    sumSquares += sample * sample;
  }
  return math.sqrt(sumSquares / sampleCount);
}

/// Wraps raw signed 16-bit little-endian mono PCM into a standard RIFF WAV file.
Uint8List encodePcm16MonoToWav(Uint8List pcmBytes, {int sampleRate = 16000}) {
  const channels = 1;
  const bitsPerSample = 16;
  final byteRate = sampleRate * channels * (bitsPerSample ~/ 8);
  const blockAlign = channels * (bitsPerSample ~/ 8);
  final dataSize = pcmBytes.length;

  final buffer = ByteData(44 + dataSize);
  void writeAscii(int offset, String value) {
    for (var i = 0; i < value.length; i++) {
      buffer.setUint8(offset + i, value.codeUnitAt(i));
    }
  }

  writeAscii(0, 'RIFF');
  buffer.setUint32(4, 36 + dataSize, Endian.little);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  buffer.setUint32(16, 16, Endian.little);
  buffer.setUint16(20, 1, Endian.little); // PCM
  buffer.setUint16(22, channels, Endian.little);
  buffer.setUint32(24, sampleRate, Endian.little);
  buffer.setUint32(28, byteRate, Endian.little);
  buffer.setUint16(32, blockAlign, Endian.little);
  buffer.setUint16(34, bitsPerSample, Endian.little);
  writeAscii(36, 'data');
  buffer.setUint32(40, dataSize, Endian.little);

  final out = buffer.buffer.asUint8List();
  out.setRange(44, 44 + dataSize, pcmBytes);
  return out;
}

abstract interface class VoiceRecorder {
  Stream<VoiceRecordingState> get stateStream;
  Future<bool> isSupported();
  Future<void> start({
    bool autoStopOnSilence = true,
    Duration silenceDelay = const Duration(milliseconds: 1800),
  });
  Future<RecordedAudio?> stop({Duration trimTrailingSilence = Duration.zero});
  Future<void> cancel();
  Future<void> dispose();
}

/// Native in-memory PCM voice recorder using PipeWire / ALSA / PulseAudio on
/// Linux with real-time RMS level tracking and trailing-silence auto-stop.
class LocalVoiceRecorder implements VoiceRecorder {
  static const int _sampleRate = 16000;
  static const int _bytesPerSecond = _sampleRate * 2; // 16-bit mono
  static const int _analysisFrameBytes = 1600; // 50ms window

  static String? _cachedLinuxBackend;
  static bool _linuxBackendChecked = false;

  final _stateController = StreamController<VoiceRecordingState>.broadcast();
  Process? _process;
  StreamSubscription<List<int>>? _stdoutSub;
  BytesBuilder? _pcmBuilder;
  final List<int> _analysisBuffer = [];
  DateTime? _startedAt;
  bool _autoStopSignaled = false;

  @override
  Stream<VoiceRecordingState> get stateStream => _stateController.stream;

  @override
  Future<bool> isSupported() async {
    if (Platform.isLinux) {
      return (await _findLinuxBackend()) != null;
    }
    return false;
  }

  @override
  Future<void> start({
    bool autoStopOnSilence = true,
    Duration silenceDelay = const Duration(milliseconds: 1800),
  }) async {
    await cancel();
    if (!Platform.isLinux) {
      throw const VoiceRecorderException(
        'Gravação direta de áudio está disponível no Linux. Você pode digitar '
        'naturalmente no campo abaixo ou desativar a voz em Configurações.',
      );
    }

    final backend = await _findLinuxBackend();
    if (backend == null) {
      throw const VoiceRecorderException(
        'Nenhum gravador de áudio encontrado (pw-record, arecord ou parecord). '
        'Digite seu lançamento abaixo ou desative a voz em Configurações.',
      );
    }

    final process = await Process.start(backend, _rawArgsForBackend(backend));
    final pcmBuilder = BytesBuilder(copy: false);
    final tracker = VoiceActivityTracker(
      autoStopEnabled: autoStopOnSilence,
      silenceDelay: silenceDelay,
    );
    _analysisBuffer.clear();
    _autoStopSignaled = false;

    final stderrChunks = <String>[];
    final stderrSub = process.stderr
        .transform(const SystemEncoding().decoder)
        .listen(stderrChunks.add);

    _stdoutSub = process.stdout.listen((chunk) {
      pcmBuilder.add(chunk);
      _analysisBuffer.addAll(chunk);
      while (_analysisBuffer.length >= _analysisFrameBytes) {
        final frame = Uint8List.fromList(
          _analysisBuffer.sublist(0, _analysisFrameBytes),
        );
        _analysisBuffer.removeRange(0, _analysisFrameBytes);
        final rms = computePcm16Rms(frame);
        final state = tracker.addFrame(
          rms: rms,
          frameDuration: const Duration(milliseconds: 50),
        );
        if (!_stateController.isClosed) {
          if (state.shouldAutoStop || state.noSpeechTimedOut) {
            if (!_autoStopSignaled) {
              _autoStopSignaled = true;
              _stateController.add(state);
            }
          } else {
            _stateController.add(state);
          }
        }
      }
    });

    var exitedEarly = false;
    final exitCheck = process.exitCode.then((_) => exitedEarly = true);
    await Future.any([
      exitCheck,
      Future<void>.delayed(const Duration(milliseconds: 80)),
    ]);
    if (exitedEarly) {
      await _stdoutSub?.cancel();
      _stdoutSub = null;
      await stderrSub.cancel();
      final err = stderrChunks.join().trim();
      throw VoiceRecorderException(
        err.isEmpty
            ? 'Não foi possível iniciar o microfone ($backend).'
            : 'Não foi possível iniciar o microfone: $err',
      );
    }
    unawaited(process.exitCode.whenComplete(stderrSub.cancel));

    _process = process;
    _pcmBuilder = pcmBuilder;
    _startedAt = DateTime.now();
  }

  @override
  Future<RecordedAudio?> stop({
    Duration trimTrailingSilence = Duration.zero,
  }) async {
    final process = _process;
    final builder = _pcmBuilder;
    final startedAt = _startedAt;
    final sub = _stdoutSub;
    _process = null;
    _pcmBuilder = null;
    _startedAt = null;
    _stdoutSub = null;
    _analysisBuffer.clear();

    if (process == null || builder == null || startedAt == null) {
      return null;
    }

    try {
      process.kill(ProcessSignal.sigint);
      await process.exitCode.timeout(
        const Duration(seconds: 2),
        onTimeout: () {
          process.kill(ProcessSignal.sigkill);
          return -1;
        },
      );
    } catch (_) {}

    try {
      await sub?.cancel();
    } catch (_) {}

    var pcmBytes = builder.takeBytes();
    if (pcmBytes.isEmpty) {
      throw const VoiceRecorderException(
        'A gravação ficou vazia. Fale por pelo menos 1 segundo e tente novamente.',
      );
    }

    // Ensure even byte count for 16-bit PCM samples.
    if (pcmBytes.length.isOdd) {
      pcmBytes = Uint8List.sublistView(pcmBytes, 0, pcmBytes.length - 1);
    }

    // Trim trailing silence while keeping a small natural tail.
    if (trimTrailingSilence > Duration.zero) {
      final trimBytes =
          ((trimTrailingSilence.inMilliseconds / 1000.0) * _bytesPerSecond)
              .round() &
          ~1;
      const minKeepBytes = _bytesPerSecond ~/ 2; // at least 0.5s
      if (pcmBytes.length - trimBytes >= minKeepBytes) {
        pcmBytes = Uint8List.sublistView(
          pcmBytes,
          0,
          pcmBytes.length - trimBytes,
        );
      }
    }

    if (pcmBytes.length < _bytesPerSecond ~/ 4) {
      throw const VoiceRecorderException(
        'A gravação ficou muito curta. Fale por pelo menos 1 segundo e tente novamente.',
      );
    }

    final wavBytes = encodePcm16MonoToWav(pcmBytes, sampleRate: _sampleRate);
    return RecordedAudio(
      bytes: wavBytes,
      format: 'wav',
      duration: DateTime.now().difference(startedAt),
    );
  }

  @override
  Future<void> cancel() async {
    final process = _process;
    final sub = _stdoutSub;
    _process = null;
    _pcmBuilder = null;
    _startedAt = null;
    _stdoutSub = null;
    _analysisBuffer.clear();
    _autoStopSignaled = false;

    if (process != null) {
      try {
        process.kill(ProcessSignal.sigkill);
      } catch (_) {}
    }
    try {
      await sub?.cancel();
    } catch (_) {}
  }

  @override
  Future<void> dispose() async {
    await cancel();
    await _stateController.close();
  }

  Future<String?> _findLinuxBackend() async {
    if (_linuxBackendChecked) return _cachedLinuxBackend;
    for (final binary in const ['pw-record', 'arecord', 'parecord']) {
      try {
        final result = await Process.run('which', [binary]);
        if (result.exitCode == 0 &&
            result.stdout.toString().trim().isNotEmpty) {
          _cachedLinuxBackend = binary;
          _linuxBackendChecked = true;
          return binary;
        }
      } catch (_) {}
    }
    _linuxBackendChecked = true;
    return null;
  }

  List<String> _rawArgsForBackend(String backend) => switch (backend) {
    'pw-record' => const [
      '--raw',
      '--format=s16',
      '--rate=16000',
      '--channels=1',
      '--latency=60ms',
      '-',
    ],
    'arecord' => const [
      '-q',
      '-f',
      'S16_LE',
      '-r',
      '16000',
      '-c',
      '1',
      '-t',
      'raw',
    ],
    _ => const [
      '--raw',
      '--format=s16le',
      '--rate=16000',
      '--channels=1',
    ],
  };
}

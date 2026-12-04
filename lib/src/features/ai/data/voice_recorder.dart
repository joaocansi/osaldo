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

  /// Normalized speech energy above the ambient noise floor in `[0.0, 1.0]`.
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

/// First-order high-pass filter for signed 16-bit PCM that removes DC offset,
/// 50/60Hz electrical hum, desk rumble, and fan/AC low-frequency noise before
/// voice activity detection.
class HighPassPcmFilter {
  HighPassPcmFilter({double cutoffHz = 180, int sampleRate = 16000})
    : _alpha = _computeAlpha(cutoffHz, sampleRate);

  final double _alpha;
  double _prevInput = 0;
  double _prevOutput = 0;

  static double _computeAlpha(double cutoffHz, int sampleRate) {
    final rc = 1.0 / (2.0 * math.pi * cutoffHz);
    final dt = 1.0 / sampleRate;
    return rc / (rc + dt);
  }

  /// Processes signed 16-bit LE PCM bytes and returns filtered normalized RMS
  /// in `[0.0, 1.0]`, updating filter state seamlessly across frames.
  double processRms(Uint8List pcmBytes) {
    final sampleCount = pcmBytes.length ~/ 2;
    if (sampleCount == 0) return 0;
    final data = ByteData.sublistView(pcmBytes);
    var sumSquares = 0.0;
    for (var i = 0; i < sampleCount; i++) {
      final input = data.getInt16(i * 2, Endian.little) / 32768.0;
      final output = _alpha * (_prevOutput + input - _prevInput);
      _prevInput = input;
      _prevOutput = output;
      sumSquares += output * output;
    }
    return math.sqrt(sumSquares / sampleCount).clamp(0.0, 1.0);
  }

  /// Applies the high-pass filter to a PCM buffer and returns a cleaned copy.
  static Uint8List filterBuffer(
    Uint8List pcmBytes, {
    double cutoffHz = 110,
    int sampleRate = 16000,
  }) {
    final sampleCount = pcmBytes.length ~/ 2;
    if (sampleCount == 0) return pcmBytes;
    final alpha = _computeAlpha(cutoffHz, sampleRate);
    final inputData = ByteData.sublistView(pcmBytes);
    final outputBytes = Uint8List(sampleCount * 2);
    final outputData = ByteData.sublistView(outputBytes);
    var prevInput = 0.0;
    var prevOutput = 0.0;
    for (var i = 0; i < sampleCount; i++) {
      final input = inputData.getInt16(i * 2, Endian.little) / 32768.0;
      final output = alpha * (prevOutput + input - prevInput);
      prevInput = input;
      prevOutput = output;
      final quantized = (output * 32767.0).round().clamp(-32768, 32767);
      outputData.setInt16(i * 2, quantized, Endian.little);
    }
    return outputBytes;
  }
}

/// Noise-resistant voice-activity and trailing-silence detector.
///
/// Uses continuous adaptive ambient noise estimation (works even with loud PC
/// fans or room hum) paired with dual-threshold hysteresis (`startThreshold` vs
/// `keepThreshold`) so steady background noise never triggers false speech or
/// prevents auto-stop after the user finishes speaking.
class VoiceActivityTracker {
  VoiceActivityTracker({
    this.autoStopEnabled = true,
    this.silenceDelay = const Duration(milliseconds: 1800),
    this.minSpeechDuration = const Duration(milliseconds: 260),
    this.calibrationWindow = const Duration(milliseconds: 400),
    this.noSpeechTimeout = const Duration(seconds: 10),
    this.minSpeechRms = 0.036,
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
  bool _inActiveSpeech = false;
  final List<double> _calibrationSamples = [];
  double? _noiseFloor;

  double get noiseFloor => _noiseFloor ?? 0.0;

  double get _startThreshold {
    final floor = noiseFloor;
    return math.max(minSpeechRms, math.max(floor * 2.6, floor + 0.022));
  }

  double get _keepThreshold {
    final floor = noiseFloor;
    return math.max(minSpeechRms * 0.72, math.max(floor * 1.85, floor + 0.013));
  }

  /// Processes one filtered PCM frame with normalized [rms] in `[0.0, 1.0]`
  /// spanning [frameDuration] and returns the updated [VoiceRecordingState].
  VoiceRecordingState addFrame({
    required double rms,
    required Duration frameDuration,
  }) {
    _elapsed += frameDuration;
    final clampedRms = rms.clamp(0.0, 1.0);

    // 1. Initial ambient noise calibration using lower-half median so even an
    //    early bump or loud fan gets calibrated accurately.
    if (_elapsed <= calibrationWindow) {
      _calibrationSamples.add(clampedRms);
      final sorted = List<double>.of(_calibrationSamples)..sort();
      _noiseFloor = sorted[sorted.length ~/ 3];
      return const VoiceRecordingState(
        level: 0,
        speechDetected: false,
        silenceProgress: 0,
        shouldAutoStop: false,
      );
    }

    _noiseFloor ??= clampedRms;

    // 2. Dual-threshold hysteresis: harder to enter speech, gentler to sustain,
    //    cleanly drops back to silence when returning to ambient noise.
    final activeThreshold = _inActiveSpeech ? _keepThreshold : _startThreshold;
    final isSpeechFrame = clampedRms >= activeThreshold;

    // 3. Slowly adapt noise floor when clearly below speech threshold so gradual
    //    background noise changes (AC / fan) never jam silence detection.
    if (!isSpeechFrame) {
      final alpha = clampedRms < _noiseFloor! ? 0.14 : 0.05;
      _noiseFloor = _noiseFloor! * (1 - alpha) + clampedRms * alpha;
    }

    // Visual level subtracts the ambient noise floor so bars stay calm in silence.
    final excess = math.max(0.0, clampedRms - (_noiseFloor! * 1.25));
    final visualLevel = (excess / 0.14).clamp(0.0, 1.0);

    if (isSpeechFrame) {
      _inActiveSpeech = true;
      _continuousSpeech += frameDuration;
      if (_continuousSpeech >= minSpeechDuration) {
        _speechDetected = true;
      }
      _trailingSilence = Duration.zero;
    } else {
      _inActiveSpeech = false;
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
/// Linux with high-pass noise filtering, adaptive VAD, and trailing-silence auto-stop.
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
    final vadFilter = HighPassPcmFilter(
      cutoffHz: 180,
      sampleRate: _sampleRate,
    );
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
        final filteredRms = vadFilter.processRms(frame);
        final state = tracker.addFrame(
          rms: filteredRms,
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

    if (pcmBytes.length.isOdd) {
      pcmBytes = Uint8List.sublistView(pcmBytes, 0, pcmBytes.length - 1);
    }

    if (trimTrailingSilence > Duration.zero) {
      final trimBytes =
          ((trimTrailingSilence.inMilliseconds / 1000.0) * _bytesPerSecond)
              .round() &
          ~1;
      const minKeepBytes = _bytesPerSecond ~/ 2;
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

    // Apply gentle 110Hz high-pass cleanup to remove DC offset and low rumble
    // before sending the WAV audio to the AI model.
    final cleanedPcm = HighPassPcmFilter.filterBuffer(
      pcmBytes,
      cutoffHz: 110,
      sampleRate: _sampleRate,
    );
    final wavBytes = encodePcm16MonoToWav(cleanedPcm, sampleRate: _sampleRate);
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
      '--media-category=Capture',
      '--media-role=Communication',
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

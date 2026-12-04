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

/// First-order high-pass filter for signed 16-bit PCM that removes DC offset
/// and low-frequency electrical/fan rumble before waveform metering and WAV export.
class HighPassPcmFilter {
  HighPassPcmFilter({double cutoffHz = 110, int sampleRate = 16000})
    : _alpha = _computeAlpha(cutoffHz, sampleRate);

  final double _alpha;
  double _prevInput = 0;
  double _prevOutput = 0;

  static double _computeAlpha(double cutoffHz, int sampleRate) {
    final rc = 1.0 / (2.0 * math.pi * cutoffHz);
    final dt = 1.0 / sampleRate;
    return rc / (rc + dt);
  }

  double processLevel(Uint8List pcmBytes) {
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
    final rms = math.sqrt(sumSquares / sampleCount);
    return (rms / 0.18).clamp(0.0, 1.0);
  }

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
  /// Normalized live microphone level in `[0.0, 1.0]` for waveform animation.
  Stream<double> get levelStream;
  Future<bool> isSupported();
  Future<void> start();
  Future<RecordedAudio?> stop();
  Future<void> cancel();
  Future<void> dispose();
}

/// Native in-memory PCM voice recorder using PipeWire / ALSA / PulseAudio on
/// Linux. Recording always starts and stops strictly under user control.
class LocalVoiceRecorder implements VoiceRecorder {
  static const int _sampleRate = 16000;
  static const int _bytesPerSecond = _sampleRate * 2;
  static const int _meterFrameBytes = 1600; // 50ms window

  static String? _cachedLinuxBackend;
  static bool _linuxBackendChecked = false;

  final _levelController = StreamController<double>.broadcast();
  Process? _process;
  StreamSubscription<List<int>>? _stdoutSub;
  BytesBuilder? _pcmBuilder;
  final List<int> _meterBuffer = [];
  DateTime? _startedAt;

  @override
  Stream<double> get levelStream => _levelController.stream;

  @override
  Future<bool> isSupported() async {
    if (Platform.isLinux) {
      return (await _findLinuxBackend()) != null;
    }
    return false;
  }

  @override
  Future<void> start() async {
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
    final meterFilter = HighPassPcmFilter(
      cutoffHz: 150,
      sampleRate: _sampleRate,
    );
    _meterBuffer.clear();

    final stderrChunks = <String>[];
    final stderrSub = process.stderr
        .transform(const SystemEncoding().decoder)
        .listen(stderrChunks.add);

    _stdoutSub = process.stdout.listen((chunk) {
      pcmBuilder.add(chunk);
      _meterBuffer.addAll(chunk);
      while (_meterBuffer.length >= _meterFrameBytes) {
        final frame = Uint8List.fromList(
          _meterBuffer.sublist(0, _meterFrameBytes),
        );
        _meterBuffer.removeRange(0, _meterFrameBytes);
        if (!_levelController.isClosed) {
          _levelController.add(meterFilter.processLevel(frame));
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
  Future<RecordedAudio?> stop() async {
    final process = _process;
    final builder = _pcmBuilder;
    final startedAt = _startedAt;
    final sub = _stdoutSub;
    _process = null;
    _pcmBuilder = null;
    _startedAt = null;
    _stdoutSub = null;
    _meterBuffer.clear();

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
    if (pcmBytes.length.isOdd) {
      pcmBytes = Uint8List.sublistView(pcmBytes, 0, pcmBytes.length - 1);
    }

    if (pcmBytes.length < _bytesPerSecond ~/ 4) {
      throw const VoiceRecorderException(
        'A gravação ficou muito curta. Fale por pelo menos 1 segundo e tente novamente.',
      );
    }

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
    _meterBuffer.clear();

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
    await _levelController.close();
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

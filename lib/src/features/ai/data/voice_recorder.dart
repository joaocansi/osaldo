import 'dart:async';
import 'dart:io';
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

abstract interface class VoiceRecorder {
  Future<bool> isSupported();
  Future<void> start();
  Future<RecordedAudio?> stop();
  Future<void> cancel();
  Future<void> dispose();
}

/// Native WAV voice recorder that uses Linux audio daemons (PipeWire, ALSA or
/// PulseAudio) without fragile third-party plugin binaries, and gracefully
/// reports unsupported environments so the user can type naturally.
class LocalVoiceRecorder implements VoiceRecorder {
  Process? _process;
  File? _tempFile;
  DateTime? _startedAt;
  String? _activeBackend;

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

    final path =
        '${Directory.systemTemp.path}/osaldo_voice_${DateTime.now().microsecondsSinceEpoch}.wav';
    final file = File(path);
    final args = _argsForBackend(backend, path);
    final process = await Process.start(backend, args);

    // Wait briefly to make sure the recorder process did not fail immediately.
    var exitedEarly = false;
    final exitCheck = process.exitCode.then((_) => exitedEarly = true);
    await Future.any([
      exitCheck,
      Future<void>.delayed(const Duration(milliseconds: 140)),
    ]);
    if (exitedEarly) {
      final stderrText = await process.stderr
          .transform(const SystemEncoding().decoder)
          .join();
      await _safeDelete(file);
      throw VoiceRecorderException(
        stderrText.trim().isEmpty
            ? 'Não foi possível iniciar o microfone ($backend).'
            : 'Não foi possível iniciar o microfone: ${stderrText.trim()}',
      );
    }

    _process = process;
    _tempFile = file;
    _startedAt = DateTime.now();
    _activeBackend = backend;
  }

  @override
  Future<RecordedAudio?> stop() async {
    final process = _process;
    final file = _tempFile;
    final startedAt = _startedAt;
    final backend = _activeBackend;
    _process = null;
    _tempFile = null;
    _startedAt = null;
    _activeBackend = null;

    if (process == null || file == null || startedAt == null) {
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
    } catch (_) {
      // Ignore process teardown errors after kill.
    }

    // Wait briefly for the audio backend to flush the WAV header to disk.
    for (var i = 0; i < 8; i++) {
      if (await file.exists() && await file.length() > 44) break;
      await Future<void>.delayed(const Duration(milliseconds: 60));
    }

    if (!await file.exists()) {
      throw VoiceRecorderException(
        'O arquivo de áudio gravado não foi encontrado ($backend). '
        'Verifique o microfone ou digite o lançamento abaixo.',
      );
    }

    final bytes = await file.readAsBytes();
    await _safeDelete(file);

    if (bytes.length <= 44) {
      throw const VoiceRecorderException(
        'A gravação ficou vazia. Fale por pelo menos 1 segundo e tente novamente.',
      );
    }

    return RecordedAudio(
      bytes: bytes,
      format: 'wav',
      duration: DateTime.now().difference(startedAt),
    );
  }

  @override
  Future<void> cancel() async {
    final process = _process;
    final file = _tempFile;
    _process = null;
    _tempFile = null;
    _startedAt = null;
    _activeBackend = null;

    if (process != null) {
      try {
        process.kill(ProcessSignal.sigkill);
      } catch (_) {}
    }
    if (file != null) {
      await _safeDelete(file);
    }
  }

  @override
  Future<void> dispose() => cancel();

  Future<String?> _findLinuxBackend() async {
    for (final binary in const ['pw-record', 'arecord', 'parecord']) {
      try {
        final result = await Process.run('which', [binary]);
        if (result.exitCode == 0 &&
            result.stdout.toString().trim().isNotEmpty) {
          return binary;
        }
      } catch (_) {}
    }
    return null;
  }

  List<String> _argsForBackend(String backend, String path) => switch (backend) {
    'pw-record' => [
      '--format=s16',
      '--rate=16000',
      '--channels=1',
      path,
    ],
    'arecord' => [
      '-q',
      '-f',
      'S16_LE',
      '-r',
      '16000',
      '-c',
      '1',
      '-t',
      'wav',
      path,
    ],
    _ => [
      '--file-format=wav',
      '--rate=16000',
      '--channels=1',
      path,
    ],
  };

  Future<void> _safeDelete(File file) async {
    try {
      if (await file.exists()) await file.delete();
    } catch (_) {}
  }
}

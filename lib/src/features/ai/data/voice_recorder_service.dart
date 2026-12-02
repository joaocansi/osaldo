import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';

class RecordedAudio {
  const RecordedAudio({
    required this.bytes,
    required this.format,
    required this.duration,
  });

  final Uint8List bytes;
  final String format; // 'wav'
  final Duration duration;
}

class VoiceRecorderService {
  final AudioRecorder _pluginRecorder = AudioRecorder();

  Process? _linuxProcess;
  String? _linuxErrorLog;
  DateTime? _startedAt;
  String? _currentPath;

  Future<bool> hasPermission() async {
    if (Platform.isLinux) {
      return (await _findLinuxRecorder()) != null;
    }
    return _pluginRecorder.hasPermission();
  }

  Future<bool> isRecording() async {
    if (Platform.isLinux) {
      return _linuxProcess != null;
    }
    return _pluginRecorder.isRecording();
  }

  Future<void> startRecording() async {
    final tmpDir = await getTemporaryDirectory();
    final filePath = p.join(
      tmpDir.path,
      'osaldo_voice_${DateTime.now().millisecondsSinceEpoch}.wav',
    );
    _currentPath = filePath;
    _startedAt = DateTime.now();

    if (Platform.isLinux) {
      await _startLinuxRecording(filePath);
      return;
    }

    final allowed = await _pluginRecorder.hasPermission();
    if (!allowed) {
      _currentPath = null;
      _startedAt = null;
      throw StateError(
        'Permissão de microfone negada. Habilite o microfone nas configurações do sistema.',
      );
    }

    await _pluginRecorder.start(
      const RecordConfig(
        encoder: AudioEncoder.wav,
        sampleRate: 16000,
        numChannels: 1,
      ),
      path: filePath,
    );
  }

  Future<RecordedAudio> stopRecording() async {
    final duration = _startedAt != null
        ? DateTime.now().difference(_startedAt!)
        : Duration.zero;
    _startedAt = null;

    String? path = _currentPath;
    _currentPath = null;

    if (Platform.isLinux) {
      await _stopLinuxRecording();
    } else {
      path = await _pluginRecorder.stop() ?? path;
    }

    if (path == null) {
      throw StateError('Nenhum arquivo de áudio foi gravado.');
    }

    final file = File(path);
    if (!await file.exists()) {
      final extra = (_linuxErrorLog != null && _linuxErrorLog!.trim().isNotEmpty)
          ? ' Detalhe: ${_linuxErrorLog!.trim()}'
          : '';
      throw StateError(
        'Não foi possível gravar o áudio do microfone.$extra',
      );
    }

    final bytes = await file.readAsBytes();
    try {
      await file.delete();
    } catch (_) {
      // Ignora falha ao remover temporário
    }

    if (bytes.length < 100) {
      throw StateError(
        'Áudio muito curto ou vazio. Fale por pelo menos 1 segundo perto do microfone.',
      );
    }

    return RecordedAudio(
      bytes: bytes,
      format: 'wav',
      duration: duration,
    );
  }

  Future<void> cancel() async {
    if (Platform.isLinux) {
      await _stopLinuxRecording();
    } else {
      try {
        await _pluginRecorder.cancel();
      } catch (_) {}
    }

    if (_currentPath != null) {
      try {
        final f = File(_currentPath!);
        if (await f.exists()) await f.delete();
      } catch (_) {}
    }
    _startedAt = null;
    _currentPath = null;
  }

  Future<void> dispose() async {
    await cancel();
    await _pluginRecorder.dispose();
  }

  // ---- Gravação nativa Linux (PipeWire pw-record -> ALSA arecord -> PulseAudio parecord) ----

  Future<({String bin, List<String> Function(String path) args})?> _findLinuxRecorder() async {
    final candidates = <({String bin, List<String> Function(String path) args})>[
      (
        bin: 'pw-record',
        args: (String outPath) => <String>[
              '--format=s16',
              '--rate=16000',
              '--channels=1',
              outPath,
            ],
      ),
      (
        bin: 'arecord',
        args: (String outPath) => <String>[
              '-q',
              '-f',
              'S16_LE',
              '-r',
              '16000',
              '-c',
              '1',
              '-t',
              'wav',
              outPath,
            ],
      ),
      (
        bin: 'parecord',
        args: (String outPath) => <String>[
              '--file-format=wav',
              '--format=s16le',
              '--rate=16000',
              '--channels=1',
              outPath,
            ],
      ),
    ];

    for (final candidate in candidates) {
      final check = await Process.run('which', <String>[candidate.bin]);
      if (check.exitCode == 0 && (check.stdout as String).trim().isNotEmpty) {
        return candidate;
      }
    }
    return null;
  }

  Future<void> _startLinuxRecording(String filePath) async {
    final recorder = await _findLinuxRecorder();
    if (recorder == null) {
      throw StateError(
        'Nenhum gravador de áudio nativo (pw-record, arecord ou parecord) encontrado no Linux.',
      );
    }

    _linuxErrorLog = '';
    final process = await Process.start(recorder.bin, recorder.args(filePath));
    _linuxProcess = process;

    final errBuffer = StringBuffer();
    process.stderr.transform(const SystemEncoding().decoder).listen((chunk) {
      errBuffer.write(chunk);
      _linuxErrorLog = errBuffer.toString();
    });
  }

  Future<void> _stopLinuxRecording() async {
    final process = _linuxProcess;
    _linuxProcess = null;
    if (process == null) return;

    // SIGINT permite ao pw-record / arecord finalizar o cabeçalho WAV corretamente no disco
    process.kill(ProcessSignal.sigint);
    try {
      await process.exitCode.timeout(const Duration(seconds: 2));
    } catch (_) {
      process.kill(ProcessSignal.sigterm);
      try {
        await process.exitCode.timeout(const Duration(seconds: 1));
      } catch (_) {
        process.kill(ProcessSignal.sigkill);
      }
    }
  }
}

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
  final AudioRecorder _recorder = AudioRecorder();
  DateTime? _startedAt;
  String? _currentPath;

  Future<bool> hasPermission() => _recorder.hasPermission();

  Future<bool> isRecording() => _recorder.isRecording();

  Future<void> startRecording() async {
    final allowed = await _recorder.hasPermission();
    if (!allowed) {
      throw StateError(
        'Permissão de microfone negada. Habilite o microfone nas configurações do sistema.',
      );
    }

    final tmpDir = await getTemporaryDirectory();
    final filePath = p.join(
      tmpDir.path,
      'osaldo_voice_${DateTime.now().millisecondsSinceEpoch}.wav',
    );
    _currentPath = filePath;
    _startedAt = DateTime.now();

    await _recorder.start(
      const RecordConfig(
        encoder: AudioEncoder.wav,
        sampleRate: 16000,
        numChannels: 1,
      ),
      path: filePath,
    );
  }

  Future<RecordedAudio> stopRecording() async {
    final path = await _recorder.stop() ?? _currentPath;
    final duration = _startedAt != null
        ? DateTime.now().difference(_startedAt!)
        : Duration.zero;
    _startedAt = null;
    _currentPath = null;

    if (path == null) {
      throw StateError('Nenhum arquivo de áudio foi gravado.');
    }

    final file = File(path);
    if (!await file.exists()) {
      throw StateError('O arquivo de áudio gravado não foi encontrado.');
    }

    final bytes = await file.readAsBytes();
    try {
      await file.delete();
    } catch (_) {
      // Ignora erro na limpeza do arquivo temporário
    }

    if (bytes.length < 100) {
      throw StateError('Áudio muito curto ou vazio. Fale um pouco mais perto do microfone.');
    }

    return RecordedAudio(
      bytes: bytes,
      format: 'wav',
      duration: duration,
    );
  }

  Future<void> cancel() async {
    try {
      await _recorder.cancel();
    } catch (_) {}
    if (_currentPath != null) {
      try {
        final f = File(_currentPath!);
        if (await f.exists()) await f.delete();
      } catch (_) {}
    }
    _startedAt = null;
    _currentPath = null;
  }

  Future<void> dispose() => _recorder.dispose();
}

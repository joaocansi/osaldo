import 'dart:async';

import 'package:core/core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Thrown when the user just granted microphone permission during a hold
/// gesture, so the UI can show a friendly retry hint rather than a failure.
class VoicePermissionJustGrantedException extends VoiceRecorderException {
  const VoicePermissionJustGrantedException([
    super.message = 'Microfone liberado! Segure ou toque novamente para falar.',
  ]);
}

/// Platform-aware [VoiceRecorder] that uses Android's native `AudioRecord`
/// channel on Android and [LocalVoiceRecorder] (PipeWire/ALSA/PulseAudio) on
/// Linux.
class PlatformVoiceRecorder implements VoiceRecorder {
  PlatformVoiceRecorder({VoiceRecorder? delegate})
    : _delegate = delegate ?? _createDefaultDelegate();

  final VoiceRecorder _delegate;

  static VoiceRecorder _createDefaultDelegate() {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return AndroidVoiceRecorder();
    }
    return LocalVoiceRecorder();
  }

  @override
  Stream<double> get levelStream => _delegate.levelStream;

  @override
  Future<bool> isSupported() => _delegate.isSupported();

  @override
  Future<void> start() => _delegate.start();

  @override
  Future<RecordedAudio?> stop() => _delegate.stop();

  @override
  Future<void> cancel() => _delegate.cancel();

  @override
  Future<void> dispose() => _delegate.dispose();
}

/// Android native PCM voice recorder backed by `AndroidVoiceRecorderChannel`.
class AndroidVoiceRecorder implements VoiceRecorder {
  AndroidVoiceRecorder({
    MethodChannel? methodChannel,
    EventChannel? levelChannel,
  }) : _methodChannel =
           methodChannel ??
           const MethodChannel('com.joaocansi.osaldo/voice_recorder'),
       _levelChannel =
           levelChannel ??
           const EventChannel('com.joaocansi.osaldo/voice_recorder_levels');

  static const int _sampleRate = 16000;
  static const int _bytesPerSecond = _sampleRate * 2;

  final MethodChannel _methodChannel;
  final EventChannel _levelChannel;
  final _levelController = StreamController<double>.broadcast();
  StreamSubscription<dynamic>? _levelSub;
  DateTime? _startedAt;

  @override
  Stream<double> get levelStream => _levelController.stream;

  @override
  Future<bool> isSupported() async {
    try {
      return await _methodChannel.invokeMethod<bool>('isSupported') ?? false;
    } on PlatformException {
      return false;
    } on MissingPluginException {
      return false;
    }
  }

  @override
  Future<void> start() async {
    await _stopLevelStream();
    _levelSub = _levelChannel.receiveBroadcastStream().listen((dynamic event) {
      if (event is num && !_levelController.isClosed) {
        _levelController.add(event.toDouble().clamp(0.0, 1.0));
      }
    }, onError: (_) {});

    try {
      await _methodChannel.invokeMethod<void>('start');
      _startedAt = DateTime.now();
    } on PlatformException catch (error) {
      await _stopLevelStream();
      if (error.code == 'PERMISSION_GRANTED_RETRY') {
        throw VoicePermissionJustGrantedException(
          error.message ??
              'Microfone liberado! Segure ou toque novamente para falar.',
        );
      }
      throw VoiceRecorderException(
        error.message ?? 'Não foi possível acessar o microfone. Verifique as permissões do Android.',
      );
    } on MissingPluginException {
      await _stopLevelStream();
      throw const VoiceRecorderException(
        'Gravador de voz nativo indisponível nesta versão do aplicativo.',
      );
    }
  }

  @override
  Future<RecordedAudio?> stop() async {
    final startedAt = _startedAt;
    _startedAt = null;
    await _stopLevelStream();

    Uint8List? pcmBytes;
    try {
      pcmBytes = await _methodChannel.invokeMethod<Uint8List>('stop');
    } on PlatformException catch (error) {
      throw VoiceRecorderException(
        error.message ?? 'Não foi possível finalizar a gravação de áudio.',
      );
    } on MissingPluginException {
      return null;
    }

    if (pcmBytes == null || startedAt == null) return null;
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
    _startedAt = null;
    await _stopLevelStream();
    try {
      await _methodChannel.invokeMethod<void>('cancel');
    } catch (_) {}
  }

  @override
  Future<void> dispose() async {
    await cancel();
    await _levelController.close();
  }

  Future<void> _stopLevelStream() async {
    final sub = _levelSub;
    _levelSub = null;
    if (sub != null) {
      try {
        await sub.cancel();
      } catch (_) {}
    }
  }
}

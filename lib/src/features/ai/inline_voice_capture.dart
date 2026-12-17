import 'dart:async';

import 'package:core/core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import '../../platform/platform_voice_recorder.dart';

enum InlineVoicePhase { idle, listening, processing }

/// Immutable snapshot of inline voice capture used by bottom bar and desktop
/// quick-register buttons.
class InlineVoiceSnapshot {
  const InlineVoiceSnapshot({
    this.phase = InlineVoicePhase.idle,
    this.level = 0,
    this.elapsedSeconds = 0,
  });

  final InlineVoicePhase phase;
  final double level;
  final int elapsedSeconds;

  bool get isIdle => phase == InlineVoicePhase.idle;
  bool get isListening => phase == InlineVoicePhase.listening;
  bool get isProcessing => phase == InlineVoicePhase.processing;
}

/// Manages direct voice recording + AI processing from the bottom bar (hold on
/// mobile) or desktop quick-register button (click once to start, click again
/// to stop and process).
class InlineVoiceCaptureController extends ChangeNotifier {
  InlineVoiceCaptureController({VoiceRecorder? recorder})
    : _ownsRecorder = recorder == null,
      _recorder = recorder ?? PlatformVoiceRecorder();

  final VoiceRecorder _recorder;
  final bool _ownsRecorder;

  InlineVoicePhase _phase = InlineVoicePhase.idle;
  double _level = 0;
  int _elapsedSeconds = 0;
  bool _starting = false;
  bool _pendingStopAfterStart = false;
  bool _pendingCancelAfterStart = false;
  Timer? _timer;
  StreamSubscription<double>? _levelSub;

  InlineVoiceSnapshot get snapshot => InlineVoiceSnapshot(
    phase: _phase,
    level: _level,
    elapsedSeconds: _elapsedSeconds,
  );

  bool get isIdle => _phase == InlineVoicePhase.idle;
  bool get isListening => _phase == InlineVoicePhase.listening;
  bool get isProcessing => _phase == InlineVoicePhase.processing;

  Future<void> startListening({
    required bool Function() canStart,
    required void Function(String message, {bool openSettings}) onMessage,
    bool holdGesture = false,
  }) async {
    if (_phase != InlineVoicePhase.idle || _starting) return;
    if (!canStart()) return;

    _starting = true;
    _pendingStopAfterStart = false;
    _pendingCancelAfterStart = false;
    final startClock = Stopwatch()..start();

    try {
      await _levelSub?.cancel();
      _levelSub = null;
      await _recorder.start();
      _starting = false;

      if (_pendingCancelAfterStart) {
        _pendingCancelAfterStart = false;
        _pendingStopAfterStart = false;
        await _recorder.cancel();
        if (holdGesture && startClock.elapsedMilliseconds > 400) {
          onMessage('Microfone liberado! Segure novamente para falar.');
        }
        return;
      }

      if (_pendingStopAfterStart) {
        _pendingStopAfterStart = false;
        await _recorder.cancel();
        if (holdGesture) {
          onMessage('Segure o microfone enquanto fala e solte para enviar.');
        }
        return;
      }

      unawaited(HapticFeedback.mediumImpact());
      _phase = InlineVoicePhase.listening;
      _level = 0;
      _elapsedSeconds = 0;
      notifyListeners();

      _levelSub = _recorder.levelStream.listen((value) {
        if (_phase != InlineVoicePhase.listening) return;
        _level = value.clamp(0.0, 1.0);
        notifyListeners();
      });
      _timer?.cancel();
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (_phase != InlineVoicePhase.listening) return;
        _elapsedSeconds++;
        notifyListeners();
      });
    } on VoicePermissionJustGrantedException catch (error) {
      _resetFlags();
      onMessage(error.message);
    } on VoiceRecorderException catch (error) {
      _resetFlags();
      onMessage(error.message);
    } catch (_) {
      _resetFlags();
      onMessage('Não foi possível acessar o microfone.');
    }
  }

  Future<void> stopAndProcess({
    required Future<AIGatewayResult> Function(RecordedAudio audio) processAudio,
    required Future<void> Function(AIGatewayResult result) onResult,
    required void Function(String message, {bool openSettings}) onMessage,
  }) async {
    if (_starting) {
      _pendingStopAfterStart = true;
      return;
    }
    if (_phase != InlineVoicePhase.listening) return;

    _timer?.cancel();
    _timer = null;
    final sub = _levelSub;
    _levelSub = null;
    _phase = InlineVoicePhase.processing;
    _level = 0;
    notifyListeners();
    unawaited(sub?.cancel());
    unawaited(HapticFeedback.lightImpact());

    try {
      final audio = await _recorder.stop();
      if (audio == null) {
        _setIdle();
        return;
      }
      final result = await processAudio(audio);
      _setIdle();
      await onResult(result);
    } on VoiceRecorderException catch (error) {
      _setIdle();
      onMessage(error.message);
    } on AssistantUnavailableException catch (error) {
      _setIdle();
      onMessage(error.message, openSettings: true);
    } catch (_) {
      _setIdle();
      onMessage('Não foi possível processar o áudio com a IA.');
    }
  }

  Future<void> cancelListening() async {
    if (_starting) {
      _pendingCancelAfterStart = true;
      return;
    }
    if (_phase != InlineVoicePhase.listening) return;
    _timer?.cancel();
    _timer = null;
    final sub = _levelSub;
    _levelSub = null;
    _setIdle();
    unawaited(sub?.cancel());
    await _recorder.cancel();
  }

  void _resetFlags() {
    _starting = false;
    _pendingStopAfterStart = false;
    _pendingCancelAfterStart = false;
  }

  void _setIdle() {
    _resetFlags();
    _phase = InlineVoicePhase.idle;
    _level = 0;
    _elapsedSeconds = 0;
    notifyListeners();
  }

  @override
  void dispose() {
    _timer?.cancel();
    unawaited(_levelSub?.cancel());
    if (_ownsRecorder) {
      unawaited(_recorder.dispose());
    }
    super.dispose();
  }
}

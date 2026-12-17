import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:core/core.dart';

import '../../../platform/platform_voice_recorder.dart';
import '../../../ui/app_theme.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_inputs.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../../finance/widgets/finance_widgets.dart';

part 'ai_quick_entry_capture.dart';
part 'ai_quick_entry_draft_card.dart';
part 'ai_quick_entry_voice.dart';

sealed class AIQuickEntryAction {
  const AIQuickEntryAction();
}

final class AIQuickEntryOpenManual extends AIQuickEntryAction {
  const AIQuickEntryOpenManual([this.draft]);
  final TransactionDraft? draft;
}

final class AIQuickEntryOpenSettings extends AIQuickEntryAction {
  const AIQuickEntryOpenSettings();
}

/// Editorial quick-entry sheet for capturing transactions with AI (voice or
/// natural text) while keeping the manual form always one tap away.
class AIQuickEntrySheet extends StatefulWidget {
  const AIQuickEntrySheet({
    super.key,
    required this.service,
    required this.settings,
    required this.hasAIKey,
    required this.accounts,
    required this.onConfirmDraft,
    this.recorder,
    this.holdToRecord,
    this.initialResult,
  });

  final AssistantService service;
  final AISettings settings;
  final bool hasAIKey;
  final List<FinanceAccount> accounts;
  final Future<bool> Function(TransactionDraft draft) onConfirmDraft;
  final VoiceRecorder? recorder;

  /// When `true`, uses WhatsApp-style hold-to-record + slide-to-cancel
  /// (default on mobile platforms). When `false`, uses simple click-to-toggle
  /// (default on desktop).
  final bool? holdToRecord;

  /// Optional pre-processed AI result from direct inline voice recording.
  final AIGatewayResult? initialResult;

  @override
  State<AIQuickEntrySheet> createState() => _AIQuickEntrySheetState();
}

class _AIQuickEntrySheetState extends State<AIQuickEntrySheet>
    with SingleTickerProviderStateMixin {
  static const double _slideCancelThreshold = -88.0;

  final _textController = TextEditingController();
  final _textFocus = FocusNode();
  late final VoiceRecorder _recorder;
  late final bool _ownsRecorder;
  late final AnimationController _pulseController;

  final List<AIConversationMessage> _turnHistory = [];
  List<TransactionDraft> _drafts = [];
  Set<int> _savedIndexes = {};
  String? _assistantMessage;
  String? _errorMessage;
  String? _progressMessage;
  String? _tapHint;
  bool _recording = false;
  bool _busy = false;
  bool _savingAll = false;
  bool _inputFocused = false;
  bool _inputHovered = false;
  bool _startingVoice = false;
  bool _pendingStopAfterStart = false;
  bool _pendingCancelAfterStart = false;
  bool _slideCancelled = false;
  double _slideCancelOffset = 0;
  double _voiceLevel = 0;
  int _recordSeconds = 0;
  Timer? _recordTimer;
  Timer? _tapHintTimer;
  StreamSubscription<double>? _levelSub;

  bool get _voiceEnabled => widget.settings.voiceEnabled;
  bool get _useHoldToRecord {
    if (widget.holdToRecord != null) return widget.holdToRecord!;
    return defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS;
  }

  @override
  void initState() {
    super.initState();
    _ownsRecorder = widget.recorder == null;
    _recorder = widget.recorder ?? PlatformVoiceRecorder();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    _textFocus.addListener(_handleTextFocus);
    final initial = widget.initialResult;
    if (initial != null) {
      _drafts = List<TransactionDraft>.of(initial.drafts);
      _assistantMessage = initial.message.trim().isEmpty
          ? null
          : initial.message.trim();
      _turnHistory.add(
        const AIConversationMessage(
          role: 'user',
          content: '[Lançamento enviado por áudio]',
        ),
      );
      if (_assistantMessage != null) {
        _turnHistory.add(
          AIConversationMessage(role: 'assistant', content: _assistantMessage!),
        );
      }
    }
  }

  @override
  void dispose() {
    _recordTimer?.cancel();
    _tapHintTimer?.cancel();
    unawaited(_levelSub?.cancel());
    if (_ownsRecorder) {
      unawaited(_recorder.dispose());
    }
    _pulseController.dispose();
    _textFocus
      ..removeListener(_handleTextFocus)
      ..dispose();
    _textController.dispose();
    super.dispose();
  }

  void _handleTextFocus() {
    if (!mounted) return;
    final next = _textFocus.hasFocus;
    if (_inputFocused != next) setState(() => _inputFocused = next);
  }

  void _showTapHint(String message) {
    _tapHintTimer?.cancel();
    setState(() => _tapHint = message);
    _tapHintTimer = Timer(const Duration(milliseconds: 2600), () {
      if (!mounted) return;
      setState(() => _tapHint = null);
    });
  }

  Future<void> _toggleVoice() async {
    if (_busy) return;
    if (_recording) {
      await _stopAndSendVoice();
      return;
    }
    await _startVoice();
  }

  Future<void> _startVoice() async {
    if (_busy || _recording || _startingVoice) return;
    _startingVoice = true;
    _pendingStopAfterStart = false;
    _pendingCancelAfterStart = false;
    _tapHintTimer?.cancel();
    setState(() {
      _errorMessage = null;
      _tapHint = null;
      _voiceLevel = 0;
    });
    final startClock = Stopwatch()..start();
    try {
      await _levelSub?.cancel();
      _levelSub = null;
      await _recorder.start();
      if (!mounted) {
        unawaited(_recorder.cancel());
        return;
      }
      _startingVoice = false;
      if (_pendingCancelAfterStart) {
        _pendingCancelAfterStart = false;
        _pendingStopAfterStart = false;
        await _recorder.cancel();
        if (mounted &&
            !_slideCancelled &&
            startClock.elapsedMilliseconds > 400) {
          _showTapHint('Microfone liberado! Segure novamente para falar.');
        }
        return;
      }
      if (_pendingStopAfterStart) {
        _pendingStopAfterStart = false;
        await _recorder.cancel();
        if (mounted) {
          _showTapHint('Segure o botão para falar e solte para enviar.');
        }
        return;
      }
      _levelSub = _recorder.levelStream.listen((level) {
        if (!mounted || !_recording) return;
        setState(() => _voiceLevel = level);
      });
      _recordTimer?.cancel();
      setState(() {
        _recording = true;
        _recordSeconds = 0;
      });
      _pulseController.repeat(reverse: true);
      _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted || !_recording) return;
        setState(() => _recordSeconds++);
      });
    } on VoicePermissionJustGrantedException catch (error) {
      _startingVoice = false;
      _pendingStopAfterStart = false;
      _pendingCancelAfterStart = false;
      if (!mounted) return;
      _showTapHint(error.message);
    } on VoiceRecorderException catch (error) {
      _startingVoice = false;
      _pendingStopAfterStart = false;
      _pendingCancelAfterStart = false;
      if (!mounted) return;
      setState(() => _errorMessage = error.message);
    } catch (_) {
      _startingVoice = false;
      _pendingStopAfterStart = false;
      _pendingCancelAfterStart = false;
      if (!mounted) return;
      setState(() {
        _errorMessage = 'Não foi possível acessar o microfone. Você pode digitar o lançamento abaixo.';
      });
    }
  }

  void _handleHoldModeQuickTap() {
    if (_busy || _recording || _startingVoice) return;
    unawaited(HapticFeedback.selectionClick());
    _showTapHint('Segure o botão para falar e solte para enviar.');
  }

  void _handleHoldStart(LongPressStartDetails _) {
    if (_busy) return;
    setState(() {
      _slideCancelled = false;
      _slideCancelOffset = 0;
    });
    unawaited(HapticFeedback.mediumImpact());
    unawaited(_startVoice());
  }

  void _handleHoldMoveUpdate(LongPressMoveUpdateDetails details) {
    if (_slideCancelled || (!_recording && !_startingVoice)) return;
    final dx = details.offsetFromOrigin.dx.clamp(-120.0, 0.0);
    if (dx <= _slideCancelThreshold) {
      setState(() {
        _slideCancelled = true;
        _slideCancelOffset = 0;
      });
      unawaited(HapticFeedback.heavyImpact());
      if (_startingVoice) {
        _pendingCancelAfterStart = true;
      } else {
        unawaited(_cancelVoice());
      }
      return;
    }
    if ((dx - _slideCancelOffset).abs() >= 0.5) {
      setState(() => _slideCancelOffset = dx);
    }
  }

  void _handleHoldEnd(LongPressEndDetails _) {
    final wasCancelled = _slideCancelled;
    setState(() {
      _slideCancelled = false;
      _slideCancelOffset = 0;
    });
    if (wasCancelled) return;
    if (_startingVoice) {
      _pendingStopAfterStart = true;
      return;
    }
    if (_recording) {
      unawaited(HapticFeedback.lightImpact());
      unawaited(_stopAndSendVoice());
    }
  }

  void _handleHoldCancel() {
    setState(() {
      _slideCancelled = false;
      _slideCancelOffset = 0;
    });
    if (_startingVoice) {
      _pendingCancelAfterStart = true;
    } else if (_recording) {
      unawaited(_cancelVoice());
    }
  }

  Future<void> _cancelVoice() async {
    _startingVoice = false;
    _pendingCancelAfterStart = false;
    _pendingStopAfterStart = false;
    _recordTimer?.cancel();
    final sub = _levelSub;
    _levelSub = null;
    _pulseController
      ..stop()
      ..reset();
    if (mounted) {
      setState(() {
        _recording = false;
        _recordSeconds = 0;
        _voiceLevel = 0;
        _slideCancelOffset = 0;
      });
    }
    unawaited(sub?.cancel());
    await _recorder.cancel();
  }

  Future<void> _stopAndSendVoice() async {
    if (!_recording) return;
    _recordTimer?.cancel();
    final sub = _levelSub;
    _levelSub = null;
    _pulseController
      ..stop()
      ..reset();
    setState(() {
      _recording = false;
      _busy = true;
      _errorMessage = null;
      _voiceLevel = 0;
      _slideCancelOffset = 0;
      _progressMessage = 'Processando áudio gravado…';
    });
    unawaited(sub?.cancel());
    try {
      final audio = await _recorder.stop();
      if (audio == null) {
        if (mounted) {
          setState(() {
            _busy = false;
            _progressMessage = null;
          });
        }
        return;
      }
      await _askAI(prompt: _textController.text.trim(), audio: audio);
    } on VoiceRecorderException catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _progressMessage = null;
        _errorMessage = error.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _progressMessage = null;
        _errorMessage = 'Não foi possível finalizar a gravação de áudio.';
      });
    }
  }

  Future<void> _sendText([String? overrideText]) async {
    final text = (overrideText ?? _textController.text).trim();
    if (text.isEmpty || _busy || _recording) return;
    _textController.clear();
    await _askAI(prompt: text);
  }

  Future<void> _askAI({required String prompt, RecordedAudio? audio}) async {
    setState(() {
      _busy = true;
      _errorMessage = null;
      _progressMessage = audio != null
          ? 'Ouvindo o áudio e estruturando o lançamento…'
          : 'Interpretando o lançamento…';
    });
    try {
      final result = await widget.service.ask(
        prompt: prompt,
        settings: widget.settings,
        history: List.unmodifiable(_turnHistory),
        audio: audio,
        onProgress: (event) {
          if (!mounted) return;
          setState(() => _progressMessage = event.message);
        },
      );
      if (!mounted) return;
      final userLog = prompt.isEmpty ? '[Áudio de lançamento]' : prompt;
      _turnHistory.add(AIConversationMessage(role: 'user', content: userLog));
      _turnHistory.add(
        AIConversationMessage(role: 'assistant', content: result.message),
      );
      setState(() {
        _busy = false;
        _progressMessage = null;
        _assistantMessage = result.message;
        if (result.drafts.isNotEmpty) {
          _drafts = result.drafts;
          _savedIndexes = {};
        }
      });
    } on AssistantUnavailableException catch (error) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _progressMessage = null;
        _errorMessage = error.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _progressMessage = null;
        _errorMessage = 'Não foi possível falar com a IA agora. Tente novamente ou use o modo Manual.';
      });
    }
  }

  Future<void> _confirmSingle(int index) async {
    if (_savingAll || _savedIndexes.contains(index)) return;
    setState(() => _savingAll = true);
    final saved = await widget.onConfirmDraft(_drafts[index]);
    if (!mounted) return;
    if (saved) {
      _savedIndexes = {..._savedIndexes, index};
      if (_savedIndexes.length == _drafts.length) {
        Navigator.pop(context);
        return;
      }
    }
    setState(() => _savingAll = false);
  }

  Future<void> _confirmAll() async {
    if (_savingAll) return;
    setState(() => _savingAll = true);
    for (var i = 0; i < _drafts.length; i++) {
      if (_savedIndexes.contains(i)) continue;
      final saved = await widget.onConfirmDraft(_drafts[i]);
      if (!mounted) return;
      if (saved) {
        _savedIndexes = {..._savedIndexes, i};
      }
    }
    if (!mounted) return;
    if (_savedIndexes.length == _drafts.length) {
      Navigator.pop(context);
      return;
    }
    setState(() => _savingAll = false);
  }

  void _resetToCapture() {
    setState(() {
      _drafts = [];
      _savedIndexes = {};
      _assistantMessage = null;
      _errorMessage = null;
    });
  }

  String _formatTimer(int seconds) {
    final mins = (seconds ~/ 60).toString();
    final secs = (seconds % 60).toString().padLeft(2, '0');
    return '$mins:$secs';
  }

  String _accountName(String accountId) {
    for (final account in widget.accounts) {
      if (account.id == accountId) return account.name;
    }
    return 'Conta não encontrada';
  }

  String _friendlyDate(DateTime date) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final target = DateTime(date.year, date.month, date.day);
    final diff = today.difference(target).inDays;
    final dayMonth =
        '${target.day.toString().padLeft(2, '0')}/${target.month.toString().padLeft(2, '0')}';
    if (diff == 0) return 'Hoje · $dayMonth';
    if (diff == 1) return 'Ontem · $dayMonth';
    if (diff == -1) return 'Amanhã · $dayMonth';
    return shortDate(target);
  }

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 760;
    final theme = Theme.of(context);
    final hasDrafts = _drafts.isNotEmpty;

    final content = Material(
      color: theme.scaffoldBackgroundColor,
      borderRadius: isWide
          ? BorderRadius.zero
          : const BorderRadius.vertical(top: Radius.circular(24)),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: isWide ? MainAxisSize.max : MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (!isWide) ...[
              const SizedBox(height: 10),
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: theme.colorScheme.outlineVariant,
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
            ],
            Padding(
              padding: EdgeInsets.fromLTRB(20, isWide ? 18 : 14, 16, 10),
              child: _buildHeader(context, hasDrafts),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(
                  20,
                  4,
                  20,
                  MediaQuery.viewInsetsOf(context).bottom + 20,
                ),
                child: !widget.hasAIKey
                    ? _buildUnconfiguredState(context)
                    : hasDrafts
                    ? _buildDraftReview(context)
                    : _buildCaptureState(context),
              ),
            ),
          ],
        ),
      ),
    );

    if (isWide) return content;
    return ConstrainedBox(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.88,
      ),
      child: content,
    );
  }

  void _update(VoidCallback fn) => setState(fn);
}

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../../finance/application/transaction_builder.dart';
import '../../../finance/domain/models.dart';
import '../../../finance/presentation/widgets/finance_widgets.dart';
import '../../../settings/domain/app_settings.dart';
import '../../application/ai_gateway.dart';
import '../../application/assistant_service.dart';
import '../../data/voice_recorder.dart';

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
  });

  final AssistantService service;
  final AISettings settings;
  final bool hasAIKey;
  final List<FinanceAccount> accounts;
  final Future<bool> Function(TransactionDraft draft) onConfirmDraft;
  final VoiceRecorder? recorder;

  @override
  State<AIQuickEntrySheet> createState() => _AIQuickEntrySheetState();
}

class _AIQuickEntrySheetState extends State<AIQuickEntrySheet>
    with SingleTickerProviderStateMixin {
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
  bool _recording = false;
  bool _busy = false;
  bool _savingAll = false;
  bool _inputFocused = false;
  bool _inputHovered = false;
  int _recordSeconds = 0;
  Timer? _recordTimer;
  StreamSubscription<VoiceRecordingState>? _voiceStateSub;
  VoiceRecordingState _voiceState = const VoiceRecordingState();

  bool get _voiceEnabled => widget.settings.voiceEnabled;
  bool get _autoStopEnabled => widget.settings.autoStopVoiceOnSilence;

  @override
  void initState() {
    super.initState();
    _ownsRecorder = widget.recorder == null;
    _recorder = widget.recorder ?? LocalVoiceRecorder();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    _textFocus.addListener(_handleTextFocus);
  }

  @override
  void dispose() {
    _recordTimer?.cancel();
    unawaited(_voiceStateSub?.cancel());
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

  Future<void> _toggleVoice() async {
    if (_busy) return;
    if (_recording) {
      await _stopAndSendVoice();
      return;
    }
    setState(() {
      _errorMessage = null;
      _voiceState = const VoiceRecordingState();
    });
    try {
      await _voiceStateSub?.cancel();
      await _recorder.start(
        autoStopOnSilence: _autoStopEnabled,
        silenceDelay: widget.settings.voiceSilenceDelay,
      );
      if (!mounted) return;
      _voiceStateSub = _recorder.stateStream.listen(_handleVoiceState);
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
    } on VoiceRecorderException catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _errorMessage =
            'Não foi possível acessar o microfone. Você pode digitar o lançamento abaixo.';
      });
    }
  }

  void _handleVoiceState(VoiceRecordingState state) {
    if (!mounted || !_recording) return;
    if (state.noSpeechTimedOut) {
      unawaited(_handleNoSpeechTimeout());
      return;
    }
    if (state.shouldAutoStop) {
      unawaited(_stopAndSendVoice(trimSilence: true));
      return;
    }
    setState(() => _voiceState = state);
  }

  Future<void> _handleNoSpeechTimeout() async {
    await _cancelVoice();
    if (!mounted) return;
    setState(() {
      _errorMessage =
          'Nenhuma fala detectada. Toque no microfone para tentar novamente.';
    });
  }

  Future<void> _cancelVoice() async {
    _recordTimer?.cancel();
    final sub = _voiceStateSub;
    _voiceStateSub = null;
    _pulseController
      ..stop()
      ..reset();
    if (mounted) {
      setState(() {
        _recording = false;
        _recordSeconds = 0;
        _voiceState = const VoiceRecordingState();
      });
    }
    unawaited(sub?.cancel());
    await _recorder.cancel();
  }

  Future<void> _stopAndSendVoice({bool trimSilence = false}) async {
    if (!_recording) return;
    _recordTimer?.cancel();
    final sub = _voiceStateSub;
    _voiceStateSub = null;
    _pulseController
      ..stop()
      ..reset();
    setState(() {
      _recording = false;
      _busy = true;
      _errorMessage = null;
      _voiceState = const VoiceRecordingState();
      _progressMessage = 'Processando áudio gravado…';
    });
    unawaited(sub?.cancel());
    try {
      final trimDuration = trimSilence
          ? Duration(
              milliseconds: (widget.settings.voiceSilenceDelayMs - 250).clamp(
                0,
                3500,
              ),
            )
          : Duration.zero;
      final audio = await _recorder.stop(trimTrailingSilence: trimDuration);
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
        _errorMessage =
            'Não foi possível falar com a IA agora. Tente novamente ou use o modo Manual.';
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

  Widget _buildHeader(BuildContext context, bool hasDrafts) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    return Row(
      children: [
        Expanded(
          child: Text(
            hasDrafts ? 'Confirmar lançamento' : 'Lançar com IA',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontFamily: 'Georgia',
              fontSize: 22,
              fontWeight: FontWeight.w700,
              letterSpacing: -.3,
              color: dark
                  ? SaldoBrandColors.beige50
                  : SaldoBrandColors.forestDeep,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Material(
          color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
          borderRadius: BorderRadius.circular(999),
          child: InkWell(
            key: const ValueKey('ai-quick-entry-manual-btn'),
            onTap: _busy || _savingAll
                ? null
                : () => Navigator.pop(context, const AIQuickEntryOpenManual()),
            borderRadius: BorderRadius.circular(999),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(999),
                border: Border.all(
                  color: dark
                      ? SaldoBrandColors.darkBorder
                      : SaldoBrandColors.beige300,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.list_alt_rounded,
                    size: 16,
                    color: colors.onSurface,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Manual',
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurface,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 4),
        IconButton(
          tooltip: 'Fechar',
          visualDensity: VisualDensity.compact,
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.close_rounded, size: 20),
        ),
      ],
    );
  }

  Widget _buildUnconfiguredState(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              width: 48,
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                Icons.auto_awesome_rounded,
                color: colors.primary,
                size: 24,
              ),
            ),
            const SizedBox(height: 14),
            const Text(
              'Configure sua IA para lançar conversando',
              style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              'Conecte sua chave da OpenAI, OpenRouter ou endpoint compatível '
              'em Configurações. Enquanto isso, você pode lançar manualmente '
              'normalmente.',
              style: TextStyle(
                fontSize: 14,
                color: colors.onSurfaceVariant,
                height: 1.45,
              ),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => Navigator.pop(
                      context,
                      const AIQuickEntryOpenManual(),
                    ),
                    child: const Text('Lançar manual'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton(
                    onPressed: () => Navigator.pop(
                      context,
                      const AIQuickEntryOpenSettings(),
                    ),
                    child: const Text('Configurar IA'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCaptureState(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_assistantMessage != null && _assistantMessage!.isNotEmpty) ...[
          SurfacePanel(
            color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
            borderColor: dark
                ? SaldoBrandColors.darkBorder
                : SaldoBrandColors.sageBorder,
            radius: 14,
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.auto_awesome_rounded,
                  size: 18,
                  color: colors.primary,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _assistantMessage!,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.45,
                      color: colors.onSurface,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        if (_voiceEnabled) ...[
          const SizedBox(height: 8),
          _buildVoiceCenter(context),
          const SizedBox(height: 20),
        ] else ...[
          Text(
            'Descreva um ou mais lançamentos em texto natural.',
            style: TextStyle(
              fontSize: 14,
              color: colors.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final example in const [
                'Padaria 48,50 no cartão hoje',
                'Mercado 120 na conta ontem',
                'Salário 3500 na conta',
              ])
                ActionChip(
                  label: Text(example),
                  onPressed: _busy
                      ? null
                      : () {
                          _textController.text = example;
                          _textController.selection =
                              TextSelection.collapsed(offset: example.length);
                        },
                ),
            ],
          ),
          const SizedBox(height: 14),
        ],
        if (_busy && _progressMessage != null) ...[
          SurfacePanel(
            color: colors.primaryContainer.withValues(alpha: dark ? .45 : .7),
            borderColor: dark
                ? SaldoBrandColors.darkBorder
                : SaldoBrandColors.sageBorder,
            radius: 12,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            child: Row(
              children: [
                SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: colors.primary,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _progressMessage!,
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: colors.onPrimaryContainer,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
        ],
        if (_errorMessage != null) ...[
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              color: colors.errorContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              _errorMessage!,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: colors.onErrorContainer,
              ),
            ),
          ),
          const SizedBox(height: 14),
        ],
        _buildNaturalTextComposer(context),
        const SizedBox(height: 10),
        Center(
          child: Text(
            _voiceEnabled
                ? 'Voz e texto · revisão antes de salvar'
                : 'Modo texto ativo (voz desativada em Configurações)',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ),
      ],
    );
  }

  Widget _buildVoiceCenter(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final outerRing = dark
        ? SaldoBrandColors.sageDarkContainer.withValues(alpha: .55)
        : SaldoBrandColors.sageSoft;
    final midRing = dark
        ? SaldoBrandColors.sageDarkContainer
        : SaldoBrandColors.sageBorder.withValues(alpha: .72);

    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _WaveDecoration(
              active: _recording,
              level: _voiceState.level,
              mirror: true,
            ),
            const SizedBox(width: 16),
            AnimatedBuilder(
              animation: _pulseController,
              builder: (context, child) {
                final dynamicBoost = _recording
                    ? (_voiceState.level * 0.12)
                    : 0.0;
                final scale = _recording
                    ? 1.0 + (_pulseController.value * 0.05) + dynamicBoost
                    : 1.0;
                return Transform.scale(
                  scale: scale,
                  child: Container(
                    width: 112,
                    height: 112,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: outerRing,
                      shape: BoxShape.circle,
                    ),
                    child: Container(
                      width: 90,
                      height: 90,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: midRing,
                        shape: BoxShape.circle,
                      ),
                      child: child,
                    ),
                  ),
                );
              },
              child: Material(
                color: _recording ? colors.error : colors.primary,
                shape: const CircleBorder(),
                elevation: 2,
                child: InkWell(
                  key: const ValueKey('ai-quick-entry-mic-btn'),
                  onTap: _busy ? null : _toggleVoice,
                  customBorder: const CircleBorder(),
                  child: SizedBox(
                    width: 68,
                    height: 68,
                    child: Icon(
                      _recording
                          ? Icons.stop_rounded
                          : Icons.mic_none_rounded,
                      size: 30,
                      color: _recording ? colors.onError : colors.onPrimary,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 16),
            _WaveDecoration(
              active: _recording,
              level: _voiceState.level,
              mirror: false,
            ),
          ],
        ),
        const SizedBox(height: 14),
        Text(
          !_recording
              ? 'Toque para falar'
              : _voiceState.isCountingSilence
              ? 'Pausa detectada… enviando em breve'
              : _voiceState.speechDetected
              ? 'Ouvindo… ${_formatTimer(_recordSeconds)}'
              : 'Pode falar… ${_formatTimer(_recordSeconds)}',
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w600,
            color: _recording
                ? (_voiceState.isCountingSilence
                      ? colors.primary
                      : colors.error)
                : colors.onSurface,
            fontFeatures: SaldoTextStyles.tabularFeatures,
          ),
        ),
        if (_recording && _voiceState.isCountingSilence) ...[
          const SizedBox(height: 8),
          SizedBox(
            width: 150,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(99),
              child: LinearProgressIndicator(
                value: _voiceState.silenceProgress,
                minHeight: 4,
                backgroundColor: dark
                    ? Colors.white.withValues(alpha: .10)
                    : SaldoBrandColors.beige200,
                color: colors.primary,
              ),
            ),
          ),
        ],
        if (_recording) ...[
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              TextButton(
                onPressed: _cancelVoice,
                child: const Text('Cancelar'),
              ),
              if (_autoStopEnabled)
                TextButton(
                  onPressed: _stopAndSendVoice,
                  child: const Text('Enviar agora'),
                ),
            ],
          ),
        ] else ...[
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(
              color: dark
                  ? SaldoBrandColors.darkSurface
                  : SaldoBrandColors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Text(
              '“Gastei 48,50 na padaria no cartão hoje”',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13.5,
                fontStyle: FontStyle.italic,
                color: colors.onSurfaceVariant,
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildNaturalTextComposer(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final multiline = !_voiceEnabled;
    return MouseRegion(
      onEnter: (_) => setState(() => _inputHovered = true),
      onExit: (_) => setState(() => _inputHovered = false),
      child: SaldoInputSurface(
        focused: _inputFocused,
        hovered: _inputHovered,
        enabled: !_busy && !_recording,
        radius: 13,
        minHeight: multiline ? 68 : 48,
        padding: const EdgeInsets.fromLTRB(14, 6, 8, 6),
        child: Row(
          crossAxisAlignment: multiline
              ? CrossAxisAlignment.end
              : CrossAxisAlignment.center,
          children: [
            Expanded(
              child: CallbackShortcuts(
                bindings: {
                  const SingleActivator(LogicalKeyboardKey.enter): _sendText,
                  const SingleActivator(LogicalKeyboardKey.numpadEnter):
                      _sendText,
                },
                child: TextField(
                  key: const ValueKey('ai-quick-entry-text-field'),
                  controller: _textController,
                  focusNode: _textFocus,
                  autofocus: !_voiceEnabled,
                  enabled: !_busy && !_recording,
                  minLines: multiline ? 2 : 1,
                  maxLines: 4,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => _sendText(),
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w500,
                    color: colors.onSurface,
                  ),
                  decoration: InputDecoration(
                    hintText: _voiceEnabled
                        ? 'Ou digite… ex.: mercado 120 nubank'
                        : 'Ex.: gastei 48,50 na padaria no Inter hoje…',
                    hintStyle: TextStyle(
                      fontSize: 14,
                      color: colors.onSurfaceVariant.withValues(alpha: .72),
                    ),
                    filled: false,
                    isDense: true,
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            IconButton.filled(
              key: const ValueKey('ai-quick-entry-send-btn'),
              tooltip: 'Interpretar com IA',
              onPressed: _busy || _recording ? null : _sendText,
              style: IconButton.styleFrom(
                minimumSize: const Size(38, 38),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(11),
                ),
              ),
              icon: _busy
                  ? const SizedBox.square(
                      dimension: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.arrow_forward_rounded, size: 20),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDraftReview(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final pendingCount = _drafts.length - _savedIndexes.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < _drafts.length; i++) ...[
          if (i > 0) const SizedBox(height: 12),
          _DraftConfirmCard(
            draft: _drafts[i],
            accountName: _accountName(_drafts[i].accountId),
            targetAccountName: _drafts[i].targetAccountId == null
                ? null
                : _accountName(_drafts[i].targetAccountId!),
            dateLabel: _friendlyDate(_drafts[i].date),
            saved: _savedIndexes.contains(i),
            busy: _savingAll,
            onEditManual: () =>
                Navigator.pop(context, AIQuickEntryOpenManual(_drafts[i])),
            onConfirm: () => _confirmSingle(i),
          ),
        ],
        if (pendingCount > 1) ...[
          const SizedBox(height: 14),
          SizedBox(
            height: 46,
            child: FilledButton.icon(
              onPressed: _savingAll ? null : _confirmAll,
              icon: const Icon(Icons.done_all_rounded, size: 19),
              label: Text('Confirmar todos ($pendingCount)'),
            ),
          ),
        ],
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            TextButton.icon(
              onPressed: _savingAll ? null : _resetToCapture,
              icon: const Icon(Icons.refresh_rounded, size: 17),
              label: const Text('Tentar novamente'),
            ),
            Text(
              'Salvo localmente no dispositivo',
              style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
            ),
          ],
        ),
      ],
    );
  }
}

class _DraftConfirmCard extends StatelessWidget {
  const _DraftConfirmCard({
    required this.draft,
    required this.accountName,
    required this.dateLabel,
    required this.saved,
    required this.busy,
    required this.onEditManual,
    required this.onConfirm,
    this.targetAccountName,
  });

  final TransactionDraft draft;
  final String accountName;
  final String? targetAccountName;
  final String dateLabel;
  final bool saved;
  final bool busy;
  final VoidCallback onEditManual;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);

    final isIncome = draft.type == 'income';
    final isTransfer = draft.type == 'transfer';
    final typeLabel = isIncome
        ? 'Receita'
        : isTransfer
        ? 'Transferência'
        : 'Despesa';
    final typeColor = isIncome
        ? financeColors.income
        : isTransfer
        ? financeColors.transfer
        : financeColors.expense;
    final sign = isIncome
        ? '+ '
        : isTransfer
        ? ''
        : '- ';
    final stColor = statusColor(context, draft.status);
    final dividerColor = dark
        ? SaldoBrandColors.darkBorder
        : const Color(0xffEFE9DD);

    return Container(
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: dark
              ? SaldoBrandColors.darkBorder
              : SaldoBrandColors.sageBorder,
          width: 1.2,
        ),
        boxShadow: dark
            ? null
            : [
                BoxShadow(
                  color: SaldoBrandColors.forestDeep.withValues(alpha: .05),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: typeColor.withValues(alpha: .14),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    typeLabel,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: typeColor,
                    ),
                  ),
                ),
                if (!isTransfer)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: dark
                          ? SaldoBrandColors.darkSurfaceHigh
                          : SaldoBrandColors.beige100,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      draft.category,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(
                  child: Text(
                    draft.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -.2,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  '$sign${money(draft.amount)}',
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                    color: typeColor,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Divider(height: 1, color: dividerColor),
            const SizedBox(height: 10),
            _MetaRow(label: 'Conta', value: accountName),
            if (targetAccountName != null) ...[
              const SizedBox(height: 7),
              _MetaRow(label: 'Destino', value: targetAccountName!),
            ],
            const SizedBox(height: 7),
            _MetaRow(label: 'Data', value: dateLabel),
            const SizedBox(height: 7),
            _MetaRow(
              label: 'Situação',
              valueWidget: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: stColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    statusLabel(draft.status),
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurface,
                    ),
                  ),
                ],
              ),
            ),
            if (draft.mode == 'installment') ...[
              const SizedBox(height: 7),
              _MetaRow(
                label: 'Parcelamento',
                value:
                    '${draft.initialInstallment}/${draft.installmentCount} · '
                    '${draft.installmentCount - draft.initialInstallment + 1}×',
              ),
            ],
            if (draft.mode == 'recurring') ...[
              const SizedBox(height: 7),
              _MetaRow(
                label: 'Recorrência',
                value: switch (draft.recurrence) {
                  'daily' => 'Diária',
                  'weekly' => 'Semanal',
                  'yearly' => 'Anual',
                  _ => 'Mensal',
                },
              ),
            ],
            const SizedBox(height: 16),
            if (saved)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: financeColors.income.withValues(alpha: .14),
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.check_circle_rounded,
                      size: 18,
                      color: financeColors.income,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Lançamento salvo',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: financeColors.income,
                      ),
                    ),
                  ],
                ),
              )
            else
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: busy ? null : onEditManual,
                      child: const Text('Editar manual'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: busy ? null : onConfirm,
                      child: const Text('Confirmar'),
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({
    required this.label,
    this.value,
    this.valueWidget,
  });

  final String label;
  final String? value;
  final Widget? valueWidget;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
            color: colors.onSurfaceVariant,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Align(
            alignment: Alignment.centerRight,
            child:
                valueWidget ??
                Text(
                  value ?? '',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurface,
                  ),
                ),
          ),
        ),
      ],
    );
  }
}

class _WaveDecoration extends StatelessWidget {
  const _WaveDecoration({
    required this.active,
    required this.mirror,
    this.level = 0,
  });

  final bool active;
  final bool mirror;
  final double level;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final weights = mirror
        ? const [0.45, 0.78, 1.0, 0.62]
        : const [0.62, 1.0, 0.78, 0.45];
    final energy = active ? (0.35 + level.clamp(0.0, 1.0) * 0.95) : 0.35;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < weights.length; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          AnimatedContainer(
            duration: const Duration(milliseconds: 90),
            width: 3,
            height: (weights[i] * 32 * energy).clamp(7.0, 38.0),
            decoration: BoxDecoration(
              color: active
                  ? colors.primary
                  : colors.onSurfaceVariant.withValues(alpha: .28),
              borderRadius: BorderRadius.circular(99),
            ),
          ),
        ],
      ],
    );
  }
}

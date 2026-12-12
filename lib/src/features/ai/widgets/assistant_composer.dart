part of '../assistant_page.dart';

class _AssistantComposer extends StatefulWidget {
  const _AssistantComposer({
    required this.controller,
    required this.enabled,
    required this.sending,
    required this.onSend,
    required this.voiceEnabled,
    required this.recording,
    required this.recordSeconds,
    required this.voiceLevel,
    required this.onStartVoice,
    required this.onStopVoice,
    required this.onCancelVoice,
  });

  final TextEditingController controller;
  final bool enabled;
  final bool sending;
  final VoidCallback onSend;
  final bool voiceEnabled;
  final bool recording;
  final int recordSeconds;
  final double voiceLevel;
  final VoidCallback onStartVoice;
  final VoidCallback onStopVoice;
  final VoidCallback onCancelVoice;

  @override
  State<_AssistantComposer> createState() => _AssistantComposerState();
}

class _AssistantComposerState extends State<_AssistantComposer> {
  final _focusNode = FocusNode();
  bool _focused = false;
  bool _hovered = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void dispose() {
    _focusNode
      ..removeListener(_onFocusChange)
      ..dispose();
    super.dispose();
  }

  void _onFocusChange() {
    if (!mounted) return;
    final next = _focusNode.hasFocus;
    if (_focused != next) setState(() => _focused = next);
  }

  String _formatTimer(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    if (widget.recording) {
      return SaldoInputSurface(
        focused: true,
        hovered: false,
        enabled: true,
        radius: 24,
        minHeight: 46,
        padding: const EdgeInsets.fromLTRB(6, 4, 5, 4),
        child: Row(
          spacing: 8,
          children: [
            IconButton(
              key: const ValueKey('assistant-voice-cancel-btn'),
              onPressed: widget.onCancelVoice,
              tooltip: 'Cancelar áudio',
              style: IconButton.styleFrom(
                minimumSize: const Size(36, 36),
                maximumSize: const Size(36, 36),
                padding: EdgeInsets.zero,
              ),
              icon: Icon(
                Icons.close_rounded,
                size: 18,
                color: colors.onSurfaceVariant,
              ),
            ),
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: colors.error,
                shape: BoxShape.circle,
              ),
            ),
            Text(
              _formatTimer(widget.recordSeconds),
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: colors.error,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
            Expanded(
              child: _AssistantVoiceMeter(
                level: widget.voiceLevel,
                color: colors.error,
              ),
            ),
            IconButton.filled(
              key: const ValueKey('assistant-voice-send-btn'),
              onPressed: widget.onStopVoice,
              tooltip: 'Enviar áudio',
              style: IconButton.styleFrom(
                minimumSize: const Size(36, 36),
                maximumSize: const Size(36, 36),
                padding: EdgeInsets.zero,
                shape: const CircleBorder(),
              ),
              icon: const Icon(Icons.arrow_upward_rounded, size: 18),
            ),
          ],
        ),
      );
    }

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: SaldoInputSurface(
        focused: _focused,
        hovered: _hovered,
        enabled: widget.enabled,
        radius: 24,
        minHeight: 46,
        padding: const EdgeInsets.fromLTRB(14, 4, 5, 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Icon(
                Icons.auto_awesome_rounded,
                size: 16,
                color: _focused ? context.accentBlue : colors.onSurfaceVariant,
              ),
            ),
            Expanded(
              child: CallbackShortcuts(
                bindings: {
                  const SingleActivator(LogicalKeyboardKey.enter):
                      widget.onSend,
                  const SingleActivator(LogicalKeyboardKey.numpadEnter):
                      widget.onSend,
                },
                child: TextField(
                  controller: widget.controller,
                  focusNode: _focusNode,
                  enabled: widget.enabled,
                  minLines: 1,
                  maxLines: 4,
                  maxLength: 4000,
                  textInputAction:
                      defaultTargetPlatform == TargetPlatform.android
                      ? TextInputAction.send
                      : TextInputAction.newline,
                  onSubmitted: (_) => widget.onSend(),
                  style: TextStyle(
                    fontSize: 13.5,
                    height: 1.35,
                    color: colors.onSurface,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Converse com o OSaldo…',
                    hintStyle: TextStyle(
                      fontSize: 13.5,
                      color: colors.onSurfaceVariant.withValues(alpha: .72),
                    ),
                    counterText: '',
                    filled: false,
                    isDense: true,
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    errorBorder: InputBorder.none,
                    focusedErrorBorder: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                ),
              ),
            ),
            if (widget.voiceEnabled) ...[
              const SizedBox(width: 4),
              IconButton(
                key: const ValueKey('assistant-mic-btn'),
                onPressed: widget.sending || !widget.enabled
                    ? null
                    : widget.onStartVoice,
                tooltip: 'Falar com a IA',
                style: IconButton.styleFrom(
                  minimumSize: const Size(36, 36),
                  maximumSize: const Size(36, 36),
                  padding: EdgeInsets.zero,
                ),
                icon: Icon(
                  Icons.mic_none_rounded,
                  size: 19,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
            const SizedBox(width: 4),
            IconButton.filled(
              onPressed: widget.sending || !widget.enabled
                  ? null
                  : widget.onSend,
              style: IconButton.styleFrom(
                minimumSize: const Size(36, 36),
                maximumSize: const Size(36, 36),
                padding: EdgeInsets.zero,
                shape: const CircleBorder(),
              ),
              icon: widget.sending
                  ? const SizedBox.square(
                      dimension: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.arrow_upward_rounded, size: 18),
            ),
          ],
        ),
      ),
    );
  }
}

class _AssistantVoiceMeter extends StatelessWidget {
  const _AssistantVoiceMeter({required this.level, required this.color});

  final double level;
  final Color color;

  static const _weights = [0.42, 0.72, 1.0, 0.85, 0.95, 0.68, 0.45];

  @override
  Widget build(BuildContext context) {
    final boosted = (0.22 + level * 0.78).clamp(0.22, 1.0);
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      spacing: 4,
      children: [
        for (final weight in _weights)
          AnimatedContainer(
            duration: const Duration(milliseconds: 90),
            width: 3,
            height: 6 + (16 * weight * boosted),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.55 + (0.45 * weight)),
              borderRadius: BorderRadius.circular(999),
            ),
          ),
      ],
    );
  }
}

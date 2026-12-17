part of 'finance_widgets.dart';

class StatusPill extends StatelessWidget {
  const StatusPill(this.label, this.color, {super.key, this.compact = false});

  final String label;
  final Color color;
  final bool compact;

  @override
  Widget build(BuildContext context) => Container(
    margin: compact ? EdgeInsets.zero : const EdgeInsets.only(left: 5, top: 2),
    padding: EdgeInsets.symmetric(
      horizontal: compact ? 8 : 8,
      vertical: compact ? 2.5 : 3,
    ),
    decoration: BoxDecoration(
      color: color.withValues(alpha: .14),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: color,
        fontSize: compact ? 11.5 : 12,
        fontWeight: FontWeight.w600,
      ),
    ),
  );
}

String statusLabel(String status) => status == 'paid'
    ? 'Pago'
    : status == 'pending'
    ? 'Pendente'
    : 'Previsto';

Color statusColor(BuildContext context, String status) {
  final colors = FinanceColors.of(context);
  return status == 'paid'
      ? colors.income
      : status == 'pending'
      ? colors.warning
      : colors.installment;
}

class PageHeading extends StatelessWidget {
  const PageHeading(this.title, this.subtitle, {super.key});

  final String title, subtitle;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            fontSize: 25,
            fontWeight: FontWeight.w800,
            letterSpacing: -.55,
            color: dark ? SaldoBrandColors.sageDark : SaldoBrandColors.ink,
          ),
        ),
        if (subtitle.isNotEmpty) ...[
          const SizedBox(height: 3),
          Text(
            subtitle,
            style: TextStyle(
              fontSize: 13.5,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ],
    );
  }
}

/// Primary desktop register button that respects the user's chosen default mode
/// (AI quick entry or manual form) while keeping the alternate mode one click
/// away. When AI voice mode is active, a single click starts listening and a
/// second click stops and processes with an in-circle loading spinner.
class QuickRegisterSplitButton extends StatefulWidget {
  const QuickRegisterSplitButton({
    super.key,
    required this.aiPrimary,
    required this.voiceEnabled,
    required this.onPrimary,
    this.onAlternative,
    this.voiceState = const InlineVoiceSnapshot(),
    this.onVoiceToggle,
    this.onVoiceCancel,
  });

  final bool aiPrimary;
  final bool voiceEnabled;
  final VoidCallback onPrimary;
  final VoidCallback? onAlternative;
  final InlineVoiceSnapshot voiceState;
  final VoidCallback? onVoiceToggle;
  final VoidCallback? onVoiceCancel;

  bool get _inlineVoiceReady =>
      aiPrimary && voiceEnabled && onVoiceToggle != null;

  @override
  State<QuickRegisterSplitButton> createState() =>
      _QuickRegisterSplitButtonState();
}

class _QuickRegisterSplitButtonState extends State<QuickRegisterSplitButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 950),
    );
    if (widget.voiceState.isListening) {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant QuickRegisterSplitButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.voiceState.isListening && !_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    } else if (!widget.voiceState.isListening && _pulse.isAnimating) {
      _pulse
        ..stop()
        ..reset();
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  String _formatTimer(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final listening = widget.voiceState.isListening;
    final processing = widget.voiceState.isProcessing;
    final bgColor = listening ? colors.error : colors.primary;
    final fgColor = listening ? colors.onError : colors.onPrimary;

    final primaryIcon = widget.aiPrimary
        ? (widget.voiceEnabled
              ? Icons.mic_none_rounded
              : Icons.auto_awesome_rounded)
        : Icons.add_rounded;
    final primaryLabel = listening
        ? 'Ouvindo ${_formatTimer(widget.voiceState.elapsedSeconds)} · Parar'
        : processing
        ? 'Processando…'
        : widget.aiPrimary
        ? 'Lançar com IA'
        : 'Registrar';
    final altLabel = widget.aiPrimary ? 'Lançamento manual' : 'Lançar com IA';
    final altIcon = widget.aiPrimary
        ? Icons.list_alt_rounded
        : (widget.voiceEnabled
              ? Icons.mic_none_rounded
              : Icons.auto_awesome_rounded);

    final Widget leadingIcon;
    if (processing) {
      leadingIcon = SizedBox.square(
        key: const ValueKey('desktop-voice-loading'),
        dimension: 18,
        child: CircularProgressIndicator(strokeWidth: 2.2, color: fgColor),
      );
    } else if (listening) {
      leadingIcon = AnimatedBuilder(
        animation: _pulse,
        builder: (_, _) {
          final boost = (0.4 + widget.voiceState.level * 0.6).clamp(0.4, 1.0);
          return Container(
            width: 22,
            height: 22,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: fgColor.withValues(alpha: 0.16 + (_pulse.value * 0.14)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 2,
              children: [
                for (final weight in const [0.65, 1.0, 0.7])
                  Container(
                    width: 2.4,
                    height:
                        5 + (9 * weight * boost * (0.65 + _pulse.value * 0.35)),
                    decoration: BoxDecoration(
                      color: fgColor,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
              ],
            ),
          );
        },
      );
    } else {
      leadingIcon = Icon(primaryIcon, size: 18, color: fgColor);
    }

    final VoidCallback? mainTap = processing
        ? null
        : widget._inlineVoiceReady
        ? widget.onVoiceToggle
        : widget.onPrimary;

    final showMenu = widget.onAlternative != null || widget._inlineVoiceReady;

    if (!showMenu && !listening) {
      return FilledButton.icon(
        key: const ValueKey('desktop-quick-register-btn'),
        onPressed: mainTap,
        style: FilledButton.styleFrom(
          backgroundColor: bgColor,
          foregroundColor: fgColor,
          minimumSize: const Size(0, 42),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        icon: leadingIcon,
        label: Text(
          primaryLabel,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        ),
      );
    }

    return Material(
      color: bgColor,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: SizedBox(
        height: 42,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              key: const ValueKey('desktop-quick-register-btn'),
              onTap: mainTap,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 15),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    leadingIcon,
                    const SizedBox(width: 8),
                    Text(
                      primaryLabel,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: fgColor,
                        fontFeatures: SaldoTextStyles.tabularFeatures,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            if (listening && widget.onVoiceCancel != null) ...[
              Container(
                width: 1,
                height: 22,
                color: fgColor.withValues(alpha: .28),
              ),
              InkWell(
                key: const ValueKey('desktop-voice-cancel-btn'),
                onTap: widget.onVoiceCancel,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  child: Icon(Icons.close_rounded, size: 19, color: fgColor),
                ),
              ),
            ] else if (!processing && showMenu) ...[
              Container(
                width: 1,
                height: 22,
                color: fgColor.withValues(alpha: .25),
              ),
              PopupMenuButton<String>(
                tooltip: 'Outras formas de lançar',
                position: PopupMenuPosition.under,
                offset: const Offset(0, 6),
                onSelected: (value) {
                  if (value == 'sheet') {
                    widget.onPrimary();
                  } else {
                    widget.onAlternative?.call();
                  }
                },
                itemBuilder: (_) => [
                  if (widget._inlineVoiceReady)
                    PopupMenuItem<String>(
                      value: 'sheet',
                      child: Row(
                        children: [
                          Icon(
                            Icons.auto_awesome_rounded,
                            size: 18,
                            color: colors.primary,
                          ),
                          const SizedBox(width: 10),
                          const Text(
                            'Digitar com IA',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  if (widget.onAlternative != null)
                    PopupMenuItem<String>(
                      value: 'alt',
                      child: Row(
                        children: [
                          Icon(altIcon, size: 18, color: colors.primary),
                          const SizedBox(width: 10),
                          Text(
                            altLabel,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 9),
                  child: Icon(
                    Icons.keyboard_arrow_down_rounded,
                    size: 20,
                    color: fgColor,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

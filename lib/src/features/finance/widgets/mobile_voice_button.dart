part of 'navigation.dart';

/// Center circular register button for the Option 1 bottom bar.
/// Supports direct hold-to-talk on mobile and click-to-toggle on desktop when
/// AI voice quick entry is active, with live listening animation and an
/// in-circle loading indicator while processing.
class _CenterVoiceRegisterButton extends StatefulWidget {
  const _CenterVoiceRegisterButton({
    required this.aiQuickEntry,
    required this.voiceEnabled,
    required this.voiceState,
    required this.holdToRecord,
    required this.onRegister,
    this.onRegisterLongPress,
    this.onVoiceHoldStart,
    this.onVoiceHoldEnd,
    this.onVoiceCancel,
    this.onVoiceToggle,
    this.onSlideCancelChanged,
  });

  final bool aiQuickEntry;
  final bool voiceEnabled;
  final InlineVoiceSnapshot voiceState;
  final bool holdToRecord;
  final VoidCallback onRegister;
  final VoidCallback? onRegisterLongPress;
  final VoidCallback? onVoiceHoldStart;
  final VoidCallback? onVoiceHoldEnd;
  final VoidCallback? onVoiceCancel;
  final VoidCallback? onVoiceToggle;
  final ValueChanged<double>? onSlideCancelChanged;

  bool get _inlineVoiceReady =>
      aiQuickEntry &&
      voiceEnabled &&
      (holdToRecord
          ? (onVoiceHoldStart != null && onVoiceHoldEnd != null)
          : onVoiceToggle != null);

  @override
  State<_CenterVoiceRegisterButton> createState() =>
      _CenterVoiceRegisterButtonState();
}

class _CenterVoiceRegisterButtonState extends State<_CenterVoiceRegisterButton>
    with SingleTickerProviderStateMixin {
  static const double _cancelThreshold = -72.0;

  late final AnimationController _pulse;
  double _slideOffset = 0;
  bool _slideCancelled = false;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    );
    if (widget.voiceState.isListening) {
      _pulse.repeat();
    }
  }

  @override
  void didUpdateWidget(covariant _CenterVoiceRegisterButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.voiceState.isListening && !_pulse.isAnimating) {
      _pulse.repeat();
    } else if (!widget.voiceState.isListening && _pulse.isAnimating) {
      _pulse
        ..stop()
        ..reset();
      if (_slideOffset != 0) {
        _slideOffset = 0;
        widget.onSlideCancelChanged?.call(0);
      }
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  double get _cancelProgress =>
      (_slideOffset / _cancelThreshold).clamp(0.0, 1.0);

  void _handleHoldStart(LongPressStartDetails _) {
    if (widget.voiceState.isProcessing) return;
    setState(() {
      _slideCancelled = false;
      _slideOffset = 0;
    });
    widget.onSlideCancelChanged?.call(0);
    widget.onVoiceHoldStart?.call();
  }

  void _handleHoldMove(LongPressMoveUpdateDetails details) {
    if (_slideCancelled || !widget.voiceState.isListening) return;
    final dx = details.offsetFromOrigin.dx.clamp(-96.0, 0.0);
    if (dx <= _cancelThreshold) {
      setState(() {
        _slideCancelled = true;
        _slideOffset = 0;
      });
      widget.onSlideCancelChanged?.call(0);
      HapticFeedback.heavyImpact();
      widget.onVoiceCancel?.call();
      return;
    }
    if ((dx - _slideOffset).abs() >= 0.5) {
      setState(() => _slideOffset = dx);
      widget.onSlideCancelChanged?.call(_cancelProgress);
    }
  }

  void _handleHoldEnd(LongPressEndDetails _) {
    final wasCancelled = _slideCancelled;
    setState(() {
      _slideCancelled = false;
      _slideOffset = 0;
    });
    widget.onSlideCancelChanged?.call(0);
    if (wasCancelled) return;
    widget.onVoiceHoldEnd?.call();
  }

  void _handleHoldCancel() {
    setState(() {
      _slideCancelled = false;
      _slideOffset = 0;
    });
    widget.onSlideCancelChanged?.call(0);
    widget.onVoiceCancel?.call();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final listening = widget.voiceState.isListening;
    final processing = widget.voiceState.isProcessing;

    final circleColor = listening ? colors.error : colors.primary;
    final iconColor = listening ? colors.onError : colors.onPrimary;
    final showTrash = listening && _cancelProgress >= 0.55;

    final Widget iconChild;
    if (processing) {
      iconChild = SizedBox.square(
        key: const ValueKey('mobile-voice-loading'),
        dimension: 20,
        child: CircularProgressIndicator(strokeWidth: 2.3, color: iconColor),
      );
    } else if (listening) {
      iconChild = showTrash
          ? Icon(Icons.delete_outline_rounded, color: iconColor, size: 22)
          : AnimatedBuilder(
              animation: _pulse,
              builder: (_, _) => _MiniListeningBars(
                level: widget.voiceState.level,
                phase: _pulse.value,
                color: iconColor,
              ),
            );
    } else {
      iconChild = Icon(
        widget.aiQuickEntry
            ? (widget.voiceEnabled
                  ? Icons.mic_none_rounded
                  : Icons.auto_awesome_rounded)
            : Icons.add_rounded,
        color: iconColor,
        size: widget.aiQuickEntry ? 22 : 24,
      );
    }

    final circle = AnimatedScale(
      scale: listening ? 1.12 : 1.0,
      duration: const Duration(milliseconds: 140),
      curve: Curves.easeOutCubic,
      child: Material(
        color: circleColor,
        shape: const CircleBorder(),
        elevation: listening ? 4 : (dark ? 0 : 1.5),
        shadowColor: Colors.black.withValues(alpha: dark ? .45 : .18),
        child: SizedBox.square(dimension: 44, child: Center(child: iconChild)),
      ),
    );

    final animatedCircle = SizedBox(
      width: 64,
      height: 58,
      child: Stack(
        alignment: Alignment.center,
        clipBehavior: Clip.none,
        children: [
          if (listening)
            AnimatedBuilder(
              animation: _pulse,
              builder: (_, _) {
                final boost = widget.voiceState.level * 0.22;
                final wave1 = 1.0 + (_pulse.value * 0.55) + boost;
                final alpha1 = (1.0 - _pulse.value) * 0.36;
                final t2 = (_pulse.value + 0.5) % 1.0;
                final wave2 = 1.0 + (t2 * 0.55) + boost * 0.6;
                final alpha2 = (1.0 - t2) * 0.28;
                return Stack(
                  alignment: Alignment.center,
                  clipBehavior: Clip.none,
                  children: [
                    Transform.scale(
                      scale: wave1,
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: colors.error.withValues(alpha: alpha1),
                        ),
                      ),
                    ),
                    Transform.scale(
                      scale: wave2,
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: colors.error.withValues(alpha: alpha2),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          Transform.translate(
            offset: Offset(_slideOffset * 0.18, 0),
            child: circle,
          ),
        ],
      ),
    );

    final semanticsLabel = processing
        ? 'Processando áudio com a IA'
        : listening
        ? 'Ouvindo áudio'
        : widget.aiQuickEntry
        ? (widget.voiceEnabled
              ? (widget.holdToRecord
                    ? 'Segure para falar ou toque para lançar com IA'
                    : 'Clique para falar com a IA')
              : 'Lançar com IA')
        : 'Registrar lançamento';

    if (!widget._inlineVoiceReady) {
      return Semantics(
        button: true,
        label: semanticsLabel,
        child: Material(
          color: circleColor,
          shape: const CircleBorder(),
          elevation: dark ? 0 : 1.5,
          shadowColor: Colors.black.withValues(alpha: .16),
          child: InkWell(
            key: const ValueKey('mobile-quick-register-btn'),
            onTap: processing ? null : widget.onRegister,
            onLongPress: processing ? null : widget.onRegisterLongPress,
            customBorder: const CircleBorder(),
            child: SizedBox.square(
              dimension: 44,
              child: Center(child: iconChild),
            ),
          ),
        ),
      );
    }

    if (!widget.holdToRecord) {
      return Semantics(
        button: true,
        label: semanticsLabel,
        child: GestureDetector(
          key: const ValueKey('mobile-quick-register-btn'),
          behavior: HitTestBehavior.opaque,
          onTap: processing ? null : widget.onVoiceToggle,
          onLongPress: processing || listening
              ? null
              : widget.onRegisterLongPress,
          child: animatedCircle,
        ),
      );
    }

    return Semantics(
      button: true,
      label: semanticsLabel,
      child: RawGestureDetector(
        key: const ValueKey('mobile-quick-register-btn'),
        behavior: HitTestBehavior.opaque,
        gestures: <Type, GestureRecognizerFactory>{
          TapGestureRecognizer:
              GestureRecognizerFactoryWithHandlers<TapGestureRecognizer>(
                TapGestureRecognizer.new,
                (instance) {
                  instance.onTap = processing || listening
                      ? null
                      : widget.onRegister;
                },
              ),
          LongPressGestureRecognizer:
              GestureRecognizerFactoryWithHandlers<LongPressGestureRecognizer>(
                () => LongPressGestureRecognizer(
                  duration: const Duration(milliseconds: 160),
                ),
                (instance) {
                  instance
                    ..onLongPressStart = processing ? null : _handleHoldStart
                    ..onLongPressMoveUpdate = processing
                        ? null
                        : _handleHoldMove
                    ..onLongPressEnd = processing ? null : _handleHoldEnd
                    ..onLongPressCancel = _handleHoldCancel;
                },
              ),
        },
        child: animatedCircle,
      ),
    );
  }
}

class _MiniListeningBars extends StatelessWidget {
  const _MiniListeningBars({
    required this.level,
    required this.phase,
    required this.color,
  });

  final double level;
  final double phase;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final energy = (0.35 + level * 0.65).clamp(0.35, 1.0);
    double barHeight(double offset, double maxH) {
      final wave = 0.5 + 0.5 * ((phase + offset) % 1.0 * 2 - 1).abs();
      return 6 + (maxH * energy * (0.45 + 0.55 * wave));
    }

    return Row(
      mainAxisSize: MainAxisSize.min,
      spacing: 3,
      children: [
        for (final (offset, maxH) in const [
          (0.0, 11.0),
          (0.33, 15.0),
          (0.66, 11.0),
        ])
          Container(
            width: 3,
            height: barHeight(offset, maxH),
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(999),
            ),
          ),
      ],
    );
  }
}

class _InlineVoiceFloatingBanner extends StatelessWidget {
  const _InlineVoiceFloatingBanner({
    required this.voiceState,
    required this.holdToRecord,
    required this.cancelProgress,
    this.onCancel,
  });

  final InlineVoiceSnapshot voiceState;
  final bool holdToRecord;
  final double cancelProgress;
  final VoidCallback? onCancel;

  String _formatTimer(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final bg = dark ? SaldoBrandColors.darkSurfaceHigh : SaldoBrandColors.white;
    final isProcessing = voiceState.isProcessing;
    final cancelling = cancelProgress >= 0.55;

    final label = isProcessing
        ? 'Processando áudio com a IA…'
        : cancelling
        ? 'Solte para cancelar'
        : holdToRecord
        ? 'Solte para enviar · deslize p/ cancelar'
        : 'Ouvindo · clique novamente para enviar';

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: isProcessing
              ? saldoHairlineBorder(context)
              : colors.error.withValues(alpha: .42),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: dark ? .35 : .12),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          if (isProcessing)
            SizedBox.square(
              dimension: 12,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: colors.primary,
              ),
            )
          else ...[
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: colors.error,
                shape: BoxShape.circle,
              ),
            ),
            Text(
              _formatTimer(voiceState.elapsedSeconds),
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: colors.error,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: cancelling ? colors.error : colors.onSurface,
            ),
          ),
          if (!isProcessing && !holdToRecord && onCancel != null)
            InkWell(
              onTap: onCancel,
              borderRadius: BorderRadius.circular(999),
              child: Padding(
                padding: const EdgeInsets.all(2),
                child: Icon(
                  Icons.close_rounded,
                  size: 15,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

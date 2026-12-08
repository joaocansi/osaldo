part of 'ai_quick_entry_sheet.dart';

extension _AIQuickEntryVoice on _AIQuickEntrySheetState {
  Widget _buildVoiceCenter(BuildContext context) {
    return _useHoldToRecord
        ? _buildMobileHoldVoiceCenter(context)
        : _buildDesktopClickVoiceCenter(context);
  }

  Widget _buildMobileHoldVoiceCenter(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final baseOuterRing = dark
        ? SaldoBrandColors.sageDarkContainer.withValues(alpha: .55)
        : SaldoBrandColors.sageSoft;
    final baseMidRing = dark
        ? SaldoBrandColors.sageDarkContainer
        : SaldoBrandColors.sageBorder.withValues(alpha: .72);
    final cancelProgress =
        (-_slideCancelOffset / -_AIQuickEntrySheetState._slideCancelThreshold)
            .clamp(0.0, 1.0);
    final activeButtonColor =
        Color.lerp(colors.primary, colors.error, cancelProgress) ??
        colors.primary;
    final outerRing = _recording
        ? (Color.lerp(
                baseOuterRing,
                colors.error.withValues(alpha: dark ? .28 : .16),
                cancelProgress,
              ) ??
              baseOuterRing)
        : baseOuterRing;
    final midRing = _recording
        ? (Color.lerp(
                baseMidRing,
                colors.error.withValues(alpha: dark ? .45 : .28),
                cancelProgress,
              ) ??
              baseMidRing)
        : baseMidRing;
    final showTrashOnMic = _recording && cancelProgress >= 0.55;

    return Column(
      children: [
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 180),
          child: _recording
              ? Padding(
                  key: const ValueKey('mobile-recording-pill'),
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: dark
                          ? SaldoBrandColors.darkSurface
                          : SaldoBrandColors.white,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: colors.error.withValues(alpha: .32),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        AnimatedBuilder(
                          animation: _pulseController,
                          builder: (context, _) => Container(
                            width: 9,
                            height: 9,
                            decoration: BoxDecoration(
                              color: colors.error.withValues(
                                alpha: 0.4 + (_pulseController.value * 0.6),
                              ),
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          _formatTimer(_recordSeconds),
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: colors.error,
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                        const SizedBox(width: 12),
                        _WaveDecoration(
                          active: true,
                          level: _voiceLevel,
                          mirror: false,
                        ),
                      ],
                    ),
                  ),
                )
              : const SizedBox.shrink(key: ValueKey('mobile-idle-pill')),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AnimatedOpacity(
              duration: const Duration(milliseconds: 180),
              opacity: _recording ? 0.0 : 1.0,
              child: const _WaveDecoration(active: false, mirror: true),
            ),
            const SizedBox(width: 16),
            Transform.translate(
              offset: Offset(_slideCancelOffset * 0.22, 0),
              child: RawGestureDetector(
                behavior: HitTestBehavior.opaque,
                gestures: <Type, GestureRecognizerFactory>{
                  TapGestureRecognizer:
                      GestureRecognizerFactoryWithHandlers<
                        TapGestureRecognizer
                      >(TapGestureRecognizer.new, (instance) {
                        instance.onTap = _busy ? null : _handleHoldModeQuickTap;
                      }),
                  LongPressGestureRecognizer:
                      GestureRecognizerFactoryWithHandlers<
                        LongPressGestureRecognizer
                      >(
                        () => LongPressGestureRecognizer(
                          duration: const Duration(milliseconds: 180),
                        ),
                        (instance) {
                          instance
                            ..onLongPressStart = _busy ? null : _handleHoldStart
                            ..onLongPressMoveUpdate = _busy
                                ? null
                                : _handleHoldMoveUpdate
                            ..onLongPressEnd = _busy ? null : _handleHoldEnd
                            ..onLongPressCancel = _handleHoldCancel;
                        },
                      ),
                },
                child: AnimatedBuilder(
                  animation: _pulseController,
                  builder: (context, child) {
                    final dynamicBoost = _recording
                        ? (_voiceLevel * 0.10)
                        : 0.0;
                    final scale = _recording
                        ? 1.18 + (_pulseController.value * 0.06) + dynamicBoost
                        : 1.0;
                    return AnimatedScale(
                      scale: _recording ? 1.04 : 1.0,
                      duration: const Duration(milliseconds: 140),
                      curve: Curves.easeOutCubic,
                      child: Transform.scale(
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
                      ),
                    );
                  },
                  child: Material(
                    key: const ValueKey('ai-quick-entry-mic-btn'),
                    color: _recording ? activeButtonColor : colors.primary,
                    shape: const CircleBorder(),
                    elevation: _recording ? 6 : 2,
                    child: SizedBox(
                      width: 68,
                      height: 68,
                      child: Icon(
                        showTrashOnMic
                            ? Icons.delete_outline_rounded
                            : _recording
                            ? Icons.mic_rounded
                            : Icons.mic_none_rounded,
                        size: _recording ? 32 : 30,
                        color: colors.onPrimary,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 16),
            AnimatedOpacity(
              duration: const Duration(milliseconds: 180),
              opacity: _recording ? 0.0 : 1.0,
              child: const _WaveDecoration(active: false, mirror: false),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (_recording) ...[
          Transform.translate(
            offset: Offset(_slideCancelOffset * 0.65, 0),
            child: AnimatedBuilder(
              animation: _pulseController,
              builder: (context, child) {
                final nudge =
                    (1 - cancelProgress) * (_pulseController.value * -5.0);
                return Transform.translate(
                  offset: Offset(nudge, 0),
                  child: child,
                );
              },
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.chevron_left_rounded,
                    size: 18,
                    color:
                        Color.lerp(
                          colors.onSurfaceVariant,
                          colors.error,
                          cancelProgress,
                        ) ??
                        colors.onSurfaceVariant,
                  ),
                  if (cancelProgress > 0.15) ...[
                    Icon(
                      Icons.delete_outline_rounded,
                      size: 17,
                      color:
                          Color.lerp(
                            colors.onSurfaceVariant,
                            colors.error,
                            cancelProgress,
                          ) ??
                          colors.error,
                    ),
                    const SizedBox(width: 4),
                  ],
                  Text(
                    showTrashOnMic
                        ? 'Solte para cancelar'
                        : 'Deslize para cancelar',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color:
                          Color.lerp(
                            colors.onSurfaceVariant,
                            colors.error,
                            cancelProgress,
                          ) ??
                          colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 4),
          AnimatedOpacity(
            duration: const Duration(milliseconds: 120),
            opacity: (1 - cancelProgress * 1.4).clamp(0.0, 1.0),
            child: Text(
              'Solte para enviar à IA',
              style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
            ),
          ),
        ] else ...[
          Text(
            'Segure para falar',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w600,
              color: colors.onSurface,
            ),
          ),
          const SizedBox(height: 10),
          _buildVoicePromptPill(
            context,
            text: _tapHint ?? '“Gastei 48,50 na padaria no cartão hoje”',
            highlighted: _tapHint != null,
          ),
        ],
      ],
    );
  }

  Widget _buildDesktopClickVoiceCenter(BuildContext context) {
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
              level: _voiceLevel,
              mirror: true,
            ),
            const SizedBox(width: 16),
            AnimatedBuilder(
              animation: _pulseController,
              builder: (context, child) {
                final dynamicBoost = _recording ? (_voiceLevel * 0.12) : 0.0;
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
                      _recording ? Icons.stop_rounded : Icons.mic_none_rounded,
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
              level: _voiceLevel,
              mirror: false,
            ),
          ],
        ),
        const SizedBox(height: 14),
        Text(
          _recording
              ? 'Ouvindo… ${_formatTimer(_recordSeconds)}'
              : 'Clique para falar',
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w600,
            color: _recording ? colors.error : colors.onSurface,
            fontFeatures: SaldoTextStyles.tabularFeatures,
          ),
        ),
        if (_recording) ...[
          const SizedBox(height: 4),
          Text(
            'Clique novamente para enviar à IA',
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 4),
          TextButton(onPressed: _cancelVoice, child: const Text('Cancelar')),
        ] else ...[
          const SizedBox(height: 10),
          _buildVoicePromptPill(
            context,
            text: '“Gastei 48,50 na padaria no cartão hoje”',
          ),
        ],
      ],
    );
  }

  Widget _buildVoicePromptPill(
    BuildContext context, {
    required String text,
    bool highlighted = false,
  }) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
      decoration: BoxDecoration(
        color: highlighted
            ? colors.primaryContainer.withValues(alpha: dark ? .5 : .85)
            : dark
            ? SaldoBrandColors.darkSurface
            : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: highlighted
              ? (dark
                    ? SaldoBrandColors.darkBorder
                    : SaldoBrandColors.sageBorder)
              : saldoHairlineBorder(context),
        ),
      ),
      child: Text(
        text,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontSize: 13.5,
          fontStyle: highlighted ? FontStyle.normal : FontStyle.italic,
          fontWeight: highlighted ? FontWeight.w600 : FontWeight.w400,
          color: highlighted
              ? colors.onPrimaryContainer
              : colors.onSurfaceVariant,
        ),
      ),
    );
  }
}

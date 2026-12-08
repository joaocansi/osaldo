part of 'ai_quick_entry_sheet.dart';

extension _AIQuickEntryCapture on _AIQuickEntrySheetState {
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
                    onPressed: () =>
                        Navigator.pop(context, const AIQuickEntryOpenManual()),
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
            style: TextStyle(fontSize: 14, color: colors.onSurfaceVariant),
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
                          _textController.selection = TextSelection.collapsed(
                            offset: example.length,
                          );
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

  Widget _buildNaturalTextComposer(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final multiline = !_voiceEnabled;
    return MouseRegion(
      onEnter: (_) => _update(() => _inputHovered = true),
      onExit: (_) => _update(() => _inputHovered = false),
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

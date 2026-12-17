part of '../assistant_page.dart';

extension _AssistantChatView on _AssistantPageState {
  Widget _buildChat() {
    final colors = Theme.of(context).colorScheme;
    final wide = MediaQuery.sizeOf(context).width >= 820;
    return Column(
      children: [
        if (wide)
          Container(
            padding: const EdgeInsets.fromLTRB(22, 12, 22, 10),
            decoration: BoxDecoration(
              border: Border(
                bottom: BorderSide(color: colors.outline.withValues(alpha: .2)),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Assistente financeiro',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        'Ferramentas locais · rascunhos exigem sua confirmação',
                        style: TextStyle(
                          fontSize: 11,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                if (widget.settings.hasAIKey &&
                    widget.settings.ai.model.isNotEmpty)
                  _ModelStatusPill(
                    model: widget.settings.ai.model,
                    onTap: widget.onOpenSettings,
                  ),
              ],
            ),
          ),
        if (!widget.settings.hasAIKey)
          MaterialBanner(
            content: const Text(
              'IA não configurada. Configure um modelo e uma API key para usar '
              'o Assistente.',
            ),
            actions: [
              TextButton(
                onPressed: widget.onOpenSettings,
                child: const Text('Configurar'),
              ),
            ],
          ),
        Expanded(
          child: _loadingHistory
              ? const Center(child: CircularProgressIndicator())
              : _history.isEmpty
              ? _AssistantEmptyState(
                  onSuggestion: (text) {
                    _input.text = text;
                    _input.selection = TextSelection.collapsed(
                      offset: text.length,
                    );
                  },
                )
              : Align(
                  alignment: Alignment.topCenter,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 780),
                    child: ListView.builder(
                      controller: _scrollController,
                      padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
                      itemCount: _history.length + (_sending ? 1 : 0),
                      itemBuilder: (_, index) {
                        if (index == _history.length) {
                          return _ProgressBubble(
                            events: _progress,
                            model: widget.settings.ai.model,
                          );
                        }
                        return _MessageBubble(
                          entry: _history[index],
                          onDraft: (draftIndex) =>
                              _reviewDraft(_history[index], draftIndex),
                          onAccountDraft: (draftIndex) =>
                              _reviewAccount(_history[index], draftIndex),
                          busy: _sending,
                        );
                      },
                    ),
                  ),
                ),
        ),
        SafeArea(
          top: false,
          child: Align(
            alignment: Alignment.center,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 780),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 14),
                child: _AssistantComposer(
                  controller: _input,
                  enabled: !_loadingHistory,
                  sending: _sending,
                  onSend: _send,
                  voiceEnabled: widget.settings.ai.voiceEnabled,
                  recording: _recording,
                  recordSeconds: _recordSeconds,
                  voiceLevel: _voiceLevel,
                  onStartVoice: _startVoiceRecording,
                  onStopVoice: _stopAndSendVoice,
                  onCancelVoice: _cancelVoiceRecording,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _ProgressBubble extends StatelessWidget {
  const _ProgressBubble({required this.events, required this.model});

  final List<AIProgressEvent> events;
  final String model;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.centerLeft,
    child: Container(
      constraints: const BoxConstraints(maxWidth: 680),
      margin: const EdgeInsets.only(bottom: 10),
      child: _ExecutionPanel(events: events, model: model, live: true),
    ),
  );
}

class _ExecutionPanel extends StatelessWidget {
  const _ExecutionPanel({
    required this.events,
    required this.model,
    required this.live,
  });

  final List<AIProgressEvent> events;
  final String model;
  final bool live;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final tools = <AIProgressEvent>[];
    for (final event in events.where((event) => event.isTool)) {
      final index = tools.indexWhere(
        (item) => item.toolCallId == event.toolCallId,
      );
      if (index == -1) {
        tools.add(event);
      } else {
        tools[index] = event;
      }
    }
    final planning = events.where(
      (event) => event.stage == AIProgressStage.planning,
    );
    final preparing = events.where(
      (event) => event.stage == AIProgressStage.preparingResponse,
    );
    final hasAdvancedPastPlanning = tools.isNotEmpty || preparing.isNotEmpty;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: live
            ? colors.surfaceContainerHigh
            : colors.surfaceContainer.withValues(alpha: 0.72),
        border: Border.all(color: colors.outlineVariant),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                live ? Icons.auto_awesome_rounded : Icons.fact_check_outlined,
                size: 17,
                color: colors.primary,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  live ? 'Processando com $model' : 'Processo da resposta',
                  style: Theme.of(context).textTheme.labelLarge
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              if (live)
                const SizedBox.square(
                  dimension: 15,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
            ],
          ),
          const SizedBox(height: 9),
          if (events.isEmpty)
            _ProgressRow(
              message: 'Enviando a pergunta para o modelo…',
              state: _ProgressRowState.running,
            )
          else ...[
            if (planning.isNotEmpty)
              _ProgressRow(
                message: planning.last.message,
                state: live && !hasAdvancedPastPlanning
                    ? _ProgressRowState.running
                    : _ProgressRowState.completed,
              ),
            if (tools.isNotEmpty) ...[
              const SizedBox(height: 5),
              Text(
                tools.length == 1
                    ? 'A IA solicitou 1 ferramenta para coletar dados.'
                    : 'A IA solicitou ${tools.length} ferramentas para coletar dados.',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: colors.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 5),
              for (final tool in tools)
                _ProgressRow(
                  message: tool.message,
                  state: switch (tool.stage) {
                    AIProgressStage.toolQueued => _ProgressRowState.queued,
                    AIProgressStage.toolRunning => _ProgressRowState.running,
                    AIProgressStage.toolFailed => _ProgressRowState.failed,
                    _ => _ProgressRowState.completed,
                  },
                ),
            ],
            if (preparing.isNotEmpty) ...[
              const SizedBox(height: 3),
              _ProgressRow(
                message: preparing.last.message,
                state: live
                    ? _ProgressRowState.running
                    : _ProgressRowState.completed,
              ),
            ],
          ],
        ],
      ),
    );
  }
}

enum _ProgressRowState { queued, running, completed, failed }

class _ProgressRow extends StatelessWidget {
  const _ProgressRow({required this.message, required this.state});

  final String message;
  final _ProgressRowState state;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final color = state == _ProgressRowState.failed
        ? colors.error
        : state == _ProgressRowState.queued
        ? colors.onSurfaceVariant
        : colors.primary;
    final icon = switch (state) {
      _ProgressRowState.queued => const Icon(Icons.schedule_rounded, size: 15),
      _ProgressRowState.running => const SizedBox.square(
        dimension: 13,
        child: CircularProgressIndicator(strokeWidth: 1.8),
      ),
      _ProgressRowState.completed => const Icon(
        Icons.check_circle_outline_rounded,
        size: 15,
      ),
      _ProgressRowState.failed => const Icon(Icons.error_outline, size: 15),
    };
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 1),
            child: IconTheme(
              data: IconThemeData(color: color),
              child: icon,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: state == _ProgressRowState.failed
                    ? colors.error
                    : colors.onSurfaceVariant,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatEntry {
  _ChatEntry(
    this.text, {
    this.messageId,
    this.user = false,
    this.drafts = const [],
    this.accountDrafts = const [],
    this.notice,
    this.usage,
    this.requestCount = 0,
    this.progress = const [],
    this.charts = const [],
    List<bool>? savedDraftState,
    List<FinanceAccount?>? savedAccountState,
  }) : savedDrafts = savedDraftState?.length == drafts.length
           ? List.of(savedDraftState!)
           : List.filled(drafts.length, false),
       savedAccounts = savedAccountState?.length == accountDrafts.length
           ? List.of(savedAccountState!)
           : List.filled(accountDrafts.length, null);

  factory _ChatEntry.fromStored(AIStoredMessage message) {
    final metadata = message.metadata;
    final usageJson = metadata['usage'];
    final storedNotice = metadata['notice'] as String?;
    final hadPendingDraft = metadata['had_pending_draft'] == true;
    final draftNotice = hadPendingDraft
        ? 'O rascunho original não é reaberto pelo histórico. Peça à IA para prepará-lo novamente.'
        : null;
    final progressJson = metadata['progress'];
    final chartsJson = metadata['charts'];
    final draftsJson = metadata['drafts'];
    final accountDraftsJson = metadata['account_drafts'];
    final drafts = draftsJson is List
        ? draftsJson
              .map(TransactionDraft.tryFromJson)
              .whereType<TransactionDraft>()
              .toList(growable: false)
        : const <TransactionDraft>[];
    final accountDrafts = accountDraftsJson is List
        ? accountDraftsJson
              .map(AccountDraft.tryFromJson)
              .whereType<AccountDraft>()
              .toList(growable: false)
        : const <AccountDraft>[];
    final savedDraftsJson = metadata['saved_drafts'];
    final savedAccountsJson = metadata['saved_accounts'];
    final notices = [
      if (storedNotice != null && storedNotice.isNotEmpty) storedNotice,
      ?draftNotice,
    ];
    return _ChatEntry(
      message.content,
      messageId: message.id,
      user: message.role == 'user',
      drafts: drafts,
      accountDrafts: accountDrafts,
      notice: notices.isEmpty ? null : notices.join(' '),
      usage: usageJson is Map
          ? AITokenUsage(
              inputTokens: (usageJson['input_tokens'] as num?)?.toInt() ?? 0,
              outputTokens: (usageJson['output_tokens'] as num?)?.toInt() ?? 0,
            )
          : null,
      requestCount: (metadata['request_count'] as num?)?.toInt() ?? 0,
      progress: progressJson is List
          ? progressJson
                .map(AIProgressEvent.tryFromJson)
                .whereType<AIProgressEvent>()
                .toList()
          : const [],
      charts: chartsJson is List
          ? chartsJson
                .map(AIChartSnapshot.tryFromJson)
                .whereType<AIChartSnapshot>()
                .toList(growable: false)
          : const [],
      savedDraftState: savedDraftsJson is List
          ? savedDraftsJson.map((value) => value == true).toList()
          : null,
      savedAccountState: savedAccountsJson is List
          ? savedAccountsJson
                .map(
                  (value) => value is Map
                      ? FinanceAccount.fromJson(
                          Map<String, dynamic>.from(value),
                        )
                      : null,
                )
                .toList()
          : null,
    );
  }

  final String text;
  final String? messageId;
  final bool user;
  final List<TransactionDraft> drafts;
  final List<AccountDraft> accountDrafts;
  final String? notice;
  final AITokenUsage? usage;
  final int requestCount;
  final List<AIProgressEvent> progress;
  final List<AIChartSnapshot> charts;
  final List<bool> savedDrafts;
  final Set<int> reviewingDrafts = {};
  final List<FinanceAccount?> savedAccounts;
  final Set<int> reviewingAccounts = {};

  Map<String, dynamic> get storageMetadata => {
    if (notice != null && notice!.isNotEmpty) 'notice': notice,
    if (usage case final value?)
      'usage': {
        'input_tokens': value.inputTokens,
        'output_tokens': value.outputTokens,
      },
    if (requestCount > 0) 'request_count': requestCount,
    if (progress.isNotEmpty)
      'progress': progress.map((event) => event.toJson()).toList(),
    if (charts.isNotEmpty)
      'charts': charts.map((chart) => chart.toJson()).toList(),
    if (drafts.isNotEmpty) ...{
      'drafts': drafts.map((draft) => draft.toJson()).toList(),
      'saved_drafts': savedDrafts,
    },
    if (accountDrafts.isNotEmpty) ...{
      'account_drafts': accountDrafts.map((draft) => draft.toJson()).toList(),
      'saved_accounts': savedAccounts
          .map((account) => account?.toJson())
          .toList(),
    },
    if (drafts.isNotEmpty || accountDrafts.isNotEmpty)
      'had_pending_draft':
          savedDrafts.any((saved) => !saved) ||
          savedAccounts.any((saved) => saved == null),
  };
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({
    required this.entry,
    required this.onDraft,
    required this.onAccountDraft,
    required this.busy,
  });
  final _ChatEntry entry;
  final ValueChanged<int> onDraft;
  final ValueChanged<int> onAccountDraft;
  final bool busy;

  @override
  Widget build(BuildContext context) => Align(
    alignment: entry.user ? Alignment.centerRight : Alignment.centerLeft,
    child: Container(
      constraints: const BoxConstraints(maxWidth: 680),
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: entry.user
            ? Theme.of(context).colorScheme.primaryContainer
            : Theme.of(context).colorScheme.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (!entry.user && entry.progress.isNotEmpty) ...[
            _ExecutionPanel(events: entry.progress, model: '', live: false),
            const SizedBox(height: 12),
          ],
          if (entry.notice case final notice?) ...[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.warning_amber_rounded,
                  size: 18,
                  color: Theme.of(context).colorScheme.tertiary,
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: Text(
                    notice,
                    style: TextStyle(
                      fontSize: 12,
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 9),
          ],
          if (entry.user)
            SelectableText(entry.text)
          else
            MarkdownBody(
              data: entry.text,
              selectable: true,
              softLineBreak: true,
              fitContent: false,
              styleSheet: _markdownStyle(context),
            ),
          if (!entry.user && entry.charts.isNotEmpty)
            for (final chart in entry.charts) AIChartCard(snapshot: chart),
          if (entry.drafts.isNotEmpty) ...[
            const SizedBox(height: 10),
            for (var index = 0; index < entry.drafts.length; index++)
              Padding(
                padding: EdgeInsets.only(
                  bottom: index < entry.drafts.length - 1 ? 7 : 0,
                ),
                child: FilledButton.tonalIcon(
                  style: _confirmedStyle(context, entry.savedDrafts[index]),
                  onPressed:
                      busy ||
                          entry.reviewingDrafts.contains(index) ||
                          entry.savedDrafts[index]
                      ? null
                      : () => onDraft(index),
                  icon: Icon(
                    entry.savedDrafts[index]
                        ? Icons.check_rounded
                        : Icons.edit_note_rounded,
                  ),
                  label: Text(
                    entry.savedDrafts[index]
                        ? entry.drafts.length == 1
                              ? 'Lançamento salvo'
                              : 'Lançamento ${index + 1} salvo'
                        : entry.drafts.length == 1
                        ? 'Revisar rascunho'
                        : 'Revisar ${index + 1}: ${entry.drafts[index].name}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
          ],
          if (entry.accountDrafts.isNotEmpty) ...[
            const SizedBox(height: 10),
            for (var index = 0; index < entry.accountDrafts.length; index++)
              Padding(
                padding: EdgeInsets.only(
                  bottom: index < entry.accountDrafts.length - 1 ? 7 : 0,
                ),
                child: FilledButton.tonalIcon(
                  style: _confirmedStyle(
                    context,
                    entry.savedAccounts[index] != null,
                  ),
                  onPressed:
                      busy ||
                          entry.reviewingAccounts.contains(index) ||
                          entry.savedAccounts[index] != null
                      ? null
                      : () => onAccountDraft(index),
                  icon: Icon(
                    entry.savedAccounts[index] != null
                        ? Icons.check_rounded
                        : Icons.credit_card_rounded,
                  ),
                  label: Text(
                    entry.savedAccounts[index] != null
                        ? entry.accountDrafts.length == 1
                              ? 'Cadastro salvo'
                              : 'Cadastro ${index + 1} salvo'
                        : entry.accountDrafts.length == 1
                        ? entry.accountDrafts[index].kind == 'card'
                              ? 'Revisar cartão'
                              : 'Revisar conta'
                        : 'Revisar ${index + 1}: ${entry.accountDrafts[index].name}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
          ],
          if (entry.usage case final usage?) ...[
            const SizedBox(height: 8),
            Text(
              '${usage.inputTokens} tokens de entrada · ${usage.outputTokens} de saída · ${entry.requestCount} chamada(s)',
              style: TextStyle(
                fontSize: 11,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ],
      ),
    ),
  );

  ButtonStyle? _confirmedStyle(BuildContext context, bool confirmed) {
    if (!confirmed) return null;
    final color =
        Theme.of(context).extension<FinanceColors>()?.income ??
        const Color(0xff1D6B47);
    final foreground =
        ThemeData.estimateBrightnessForColor(color) == Brightness.dark
        ? Colors.white
        : SaldoBrandColors.ink;
    return FilledButton.styleFrom(
      backgroundColor: color,
      foregroundColor: foreground,
      disabledBackgroundColor: color,
      disabledForegroundColor: foreground,
    );
  }

  MarkdownStyleSheet _markdownStyle(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final base = MarkdownStyleSheet.fromTheme(theme);
    return base.copyWith(
      p: theme.textTheme.bodyMedium?.copyWith(height: 1.45),
      h1: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
      h2: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
      h3: theme.textTheme.bodyLarge?.copyWith(fontWeight: FontWeight.w800),
      strong: const TextStyle(fontWeight: FontWeight.w800),
      blockSpacing: 10,
      tableColumnWidth: const IntrinsicColumnWidth(),
      tableScrollbarThumbVisibility: true,
      tableBorder: TableBorder.all(color: colors.outlineVariant),
      tableCellsPadding: const EdgeInsets.symmetric(
        horizontal: 12,
        vertical: 9,
      ),
      tableHeadCellsDecoration: BoxDecoration(
        color: colors.surfaceContainerHighest,
      ),
      codeblockPadding: const EdgeInsets.all(12),
      codeblockDecoration: BoxDecoration(
        color: colors.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(10),
      ),
      blockquotePadding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      blockquoteDecoration: BoxDecoration(
        color: colors.surfaceContainer,
        border: Border(left: BorderSide(color: colors.primary, width: 3)),
      ),
    );
  }
}

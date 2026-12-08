part of '../assistant_page.dart';

extension _AssistantHistoryView on _AssistantPageState {
  Widget _buildDesktopHistory() {
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 12, 16),
      child: Container(
        key: const Key('assistant-conversation-panel'),
        width: 256,
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: colors.surfaceContainerLow,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: colors.outline.withValues(alpha: .28)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 14, 14, 10),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      'Conversas',
                      style: Theme.of(context).textTheme.titleSmall
                          ?.copyWith(fontWeight: FontWeight.w800),
                    ),
                  ),
                  Text(
                    '${_conversations.length}',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 10.5),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: FilledButton.tonalIcon(
                onPressed: _sending ? null : _startNewConversation,
                icon: const Icon(Icons.add_comment_outlined, size: 17),
                label: const Text('Nova conversa'),
              ),
            ),
            const SizedBox(height: 10),
            Divider(height: 1, color: colors.outline.withValues(alpha: .22)),
            Expanded(child: _buildHistoryList()),
          ],
        ),
      ),
    );
  }

  Widget _buildMobileHeader() {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(color: colors.outline.withValues(alpha: .22)),
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              _activeConversation?.title ?? 'Nova conversa',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          if (widget.settings.hasAIKey && widget.settings.ai.model.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: _ModelStatusPill(
                model: widget.settings.ai.model,
                onTap: widget.onOpenSettings,
              ),
            ),
          IconButton(
            tooltip: 'Histórico de conversas',
            onPressed: _sending ? null : _openHistorySheet,
            icon: const Icon(Icons.history_rounded, size: 20),
          ),
          IconButton(
            tooltip: 'Nova conversa',
            onPressed: _sending ? null : _startNewConversation,
            icon: const Icon(Icons.add_comment_outlined, size: 20),
          ),
        ],
      ),
    );
  }

  Widget _buildHistoryList({BuildContext? sheetContext}) {
    if (_loadingHistory) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_conversations.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(22),
          child: Text(
            'Suas conversas aparecerão aqui.',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _conversations.length,
      itemBuilder: (context, index) {
        final conversation = _conversations[index];
        return _ConversationTile(
          conversation: conversation,
          selected: conversation.id == _activeConversationId,
          enabled: !_sending,
          onOpen: () {
            if (sheetContext != null) Navigator.pop(sheetContext);
            _openConversation(conversation);
          },
          onDelete: () {
            if (sheetContext != null) Navigator.pop(sheetContext);
            _deleteConversation(conversation);
          },
        );
      },
    );
  }

  Future<void> _openHistorySheet() async {
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      builder: (sheetContext) => FractionallySizedBox(
        heightFactor: 0.72,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 8, 8),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      'Histórico de conversas',
                      style: Theme.of(sheetContext).textTheme.titleLarge
                          ?.copyWith(fontWeight: FontWeight.w800),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Fechar',
                    onPressed: () => Navigator.pop(sheetContext),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: FilledButton.tonalIcon(
                onPressed: () {
                  Navigator.pop(sheetContext);
                  _startNewConversation();
                },
                icon: const Icon(Icons.add_comment_outlined),
                label: const Text('Nova conversa'),
              ),
            ),
            const SizedBox(height: 8),
            Expanded(child: _buildHistoryList(sheetContext: sheetContext)),
          ],
        ),
      ),
    );
  }

  AIConversation? get _activeConversation => _conversations
      .where((conversation) => conversation.id == _activeConversationId)
      .firstOrNull;
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({
    required this.conversation,
    required this.selected,
    required this.enabled,
    required this.onOpen,
    required this.onDelete,
  });

  final AIConversation conversation;
  final bool selected;
  final bool enabled;
  final VoidCallback onOpen;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 4),
    child: Material(
      type: MaterialType.transparency,
      child: ListTile(
        selected: selected,
        enabled: enabled,
        selectedTileColor: Theme.of(context).colorScheme.primaryContainer,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        leading: const Icon(Icons.chat_bubble_outline_rounded, size: 19),
        title: Text(
          conversation.title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
        ),
        subtitle: Text(
          _formatConversationDate(conversation.updatedAt),
          style: const TextStyle(fontSize: 11),
        ),
        trailing: IconButton(
          tooltip: 'Excluir conversa',
          onPressed: enabled ? onDelete : null,
          icon: const Icon(Icons.delete_outline_rounded, size: 18),
        ),
        onTap: enabled ? onOpen : null,
      ),
    ),
  );
}

String _formatConversationDate(DateTime date) {
  final local = date.toLocal();
  final now = DateTime.now();
  final time =
      '${local.hour.toString().padLeft(2, '0')}:'
      '${local.minute.toString().padLeft(2, '0')}';
  if (local.year == now.year &&
      local.month == now.month &&
      local.day == now.day) {
    return 'Hoje, $time';
  }
  return '${local.day.toString().padLeft(2, '0')}/'
      '${local.month.toString().padLeft(2, '0')}/${local.year} · $time';
}

class _ModelStatusPill extends StatelessWidget {
  const _ModelStatusPill({required this.model, required this.onTap});

  final String model;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final incomeColor =
        Theme.of(context).extension<FinanceColors>()?.income ??
        const Color(0xff4D755F);
    return Material(
      color: colors.surfaceContainerLow,
      borderRadius: BorderRadius.circular(99),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(99),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(99),
            border: Border.all(color: colors.outline.withValues(alpha: .32)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(
                  color: incomeColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 6),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 140),
                child: Text(
                  model,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SaldoTextStyles.monoMeta(
                    context,
                    fontSize: 10.5,
                    color: colors.onSurface,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AssistantEmptyState extends StatelessWidget {
  const _AssistantEmptyState({required this.onSuggestion});
  final ValueChanged<String> onSuggestion;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Center(
      child: SingleChildScrollView(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 580),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 58,
                  height: 58,
                  decoration: BoxDecoration(
                    color: colors.primaryContainer,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Icon(
                    Icons.auto_awesome_rounded,
                    size: 28,
                    color: colors.primary,
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'Assistente financeiro',
                  style: TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -.35,
                    color: Theme.of(context).brightness == Brightness.dark
                        ? SaldoBrandColors.sageDark
                        : SaldoBrandColors.ink,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Planeje quanto guardar, entenda seus gastos e acompanhe '
                  'faturas. Contas, cartões e lançamentos passam pela sua '
                  'confirmação.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14.5,
                    color: colors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 18),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  alignment: WrapAlignment.center,
                  children: [
                    for (final suggestion in const [
                      'Quanto posso gastar se guardar R\$ 500 neste mês?',
                      'Compare meus gastos dos últimos 3 meses.',
                      'Quais faturas ainda estão em aberto?',
                      'Quero cadastrar um cartão de crédito.',
                    ])
                      ActionChip(
                        label: Text(suggestion, softWrap: true),
                        onPressed: () => onSuggestion(suggestion),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

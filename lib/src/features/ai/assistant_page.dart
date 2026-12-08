import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:flutter_markdown_plus/flutter_markdown_plus.dart';
import 'package:flutter/services.dart';
import 'package:uuid/uuid.dart';
import 'package:core/core.dart';

import '../../ui/app_theme.dart';
import '../../ui/widgets/design_system.dart';
import '../../ui/widgets/saldo_inputs.dart';
import '../../ui/widgets/saldo_mark.dart';
import 'widgets/ai_chart_card.dart';

part 'widgets/assistant_composer.dart';
part 'widgets/assistant_history.dart';
part 'widgets/assistant_messages.dart';

class AssistantPage extends StatefulWidget {
  const AssistantPage({
    super.key,
    required this.service,
    required this.settings,
    required this.onDraft,
    required this.onAccountDraft,
    required this.onOpenSettings,
    required this.historyRepository,
  });

  final AssistantService service;
  final SettingsController settings;
  final Future<bool> Function(TransactionDraft) onDraft;
  final Future<FinanceAccount?> Function(AccountDraft) onAccountDraft;
  final VoidCallback onOpenSettings;
  final AIConversationRepository historyRepository;

  @override
  State<AssistantPage> createState() => _AssistantPageState();
}

class _AssistantPageState extends State<AssistantPage> {
  static const _uuid = Uuid();
  final _input = TextEditingController();
  final _scrollController = ScrollController();
  final List<_ChatEntry> _history = [];
  bool _sending = false;
  List<AIProgressEvent> _progress = [];
  List<AIConversation> _conversations = [];
  String? _activeConversationId;
  bool _loadingHistory = true;

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    try {
      final conversations = await widget.historyRepository.readConversations();
      final active = conversations.firstOrNull;
      final messages = active == null
          ? const <AIStoredMessage>[]
          : await widget.historyRepository.readMessages(active.id);
      if (!mounted) return;
      setState(() {
        _conversations = conversations;
        _activeConversationId = active?.id;
        _history
          ..clear()
          ..addAll(messages.map(_ChatEntry.fromStored));
        _loadingHistory = false;
      });
      _scrollToBottom();
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingHistory = false);
      _showHistoryError('Não foi possível carregar o histórico local.');
    }
  }

  Future<void> _openConversation(AIConversation conversation) async {
    if (_sending || conversation.id == _activeConversationId) return;
    setState(() => _loadingHistory = true);
    try {
      final messages = await widget.historyRepository.readMessages(
        conversation.id,
      );
      if (!mounted) return;
      setState(() {
        _activeConversationId = conversation.id;
        _history
          ..clear()
          ..addAll(messages.map(_ChatEntry.fromStored));
        _progress = [];
        _loadingHistory = false;
      });
      _scrollToBottom();
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingHistory = false);
      _showHistoryError('Não foi possível abrir esta conversa.');
    }
  }

  void _startNewConversation() {
    if (_sending) return;
    setState(() {
      _activeConversationId = null;
      _history.clear();
      _progress = [];
      _input.clear();
    });
  }

  Future<void> _deleteConversation(AIConversation conversation) async {
    if (_sending) return;
    final confirmed =
        await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Excluir conversa?'),
            content: Text(
              '“${conversation.title}” será removida somente deste dispositivo.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Cancelar'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Excluir'),
              ),
            ],
          ),
        ) ??
        false;
    if (!confirmed) return;
    try {
      await widget.historyRepository.deleteConversation(conversation.id);
      final conversations = await widget.historyRepository.readConversations();
      if (!mounted) return;
      if (_activeConversationId == conversation.id) {
        final next = conversations.firstOrNull;
        final messages = next == null
            ? const <AIStoredMessage>[]
            : await widget.historyRepository.readMessages(next.id);
        if (!mounted) return;
        setState(() {
          _conversations = conversations;
          _activeConversationId = next?.id;
          _history
            ..clear()
            ..addAll(messages.map(_ChatEntry.fromStored));
          _progress = [];
          _input.clear();
        });
      } else {
        setState(() => _conversations = conversations);
      }
    } catch (_) {
      _showHistoryError('Não foi possível excluir a conversa.');
    }
  }

  Future<String> _ensureConversation(String prompt) async {
    if (_activeConversationId case final id?) return id;
    final conversation = await widget.historyRepository.createConversation(
      _conversationTitle(prompt),
    );
    if (mounted) {
      setState(() {
        _activeConversationId = conversation.id;
        _conversations = [conversation, ..._conversations];
      });
    }
    return conversation.id;
  }

  Future<void> _refreshConversationList() async {
    final conversations = await widget.historyRepository.readConversations();
    if (mounted) setState(() => _conversations = conversations);
  }

  String _conversationTitle(String prompt) {
    final title = prompt.trim().replaceAll(RegExp(r'\s+'), ' ');
    return title.length <= 52 ? title : '${title.substring(0, 49)}…';
  }

  void _showHistoryError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }

  @override
  void dispose() {
    _input.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final prompt = _input.text.trim();
    if (prompt.isEmpty || _sending) return;
    final conversation = [
      for (final entry in _history)
        AIConversationMessage(
          role: entry.user ? 'user' : 'assistant',
          content: _conversationContent(entry),
        ),
    ];
    setState(() {
      _history.add(_ChatEntry(prompt, user: true));
      _input.clear();
      _sending = true;
      _progress = [];
    });
    _scrollToBottom();
    String? conversationId;
    AIGatewayResult? result;
    try {
      conversationId = await _ensureConversation(prompt);
      await widget.historyRepository.addMessage(
        AIStoredMessage(
          id: _uuid.v4(),
          conversationId: conversationId,
          role: 'user',
          content: prompt,
          createdAt: DateTime.now(),
        ),
      );
    } catch (_) {
      result = const AIGatewayResult(
        'Não foi possível salvar a conversa localmente. Tente novamente.',
      );
    }
    if (result == null) {
      try {
        result = await widget.service.ask(
          prompt: prompt,
          settings: widget.settings.ai,
          history: conversation,
          conversationContext: _conversationContext(),
          onProgress: (event) {
            if (!mounted) return;
            setState(() {
              final index = event.isTool
                  ? _progress.indexWhere(
                      (item) => item.toolCallId == event.toolCallId,
                    )
                  : -1;
              if (index == -1) {
                _progress = [..._progress, event];
              } else {
                _progress = [..._progress]..[index] = event;
              }
            });
            _scrollToBottom();
          },
        );
      } on AssistantUnavailableException catch (error) {
        result = AIGatewayResult(error.message, progress: List.of(_progress));
      } catch (_) {
        result = AIGatewayResult(
          'Não foi possível consultar a IA. Verifique a configuração e tente '
          'novamente. Nenhuma alteração foi feita.',
          progress: List.of(_progress),
        );
      }
    }
    if (!mounted) return;
    final assistantMessageId = _uuid.v4();
    final assistantEntry = _ChatEntry(
      result.message,
      messageId: assistantMessageId,
      drafts: result.drafts,
      accountDrafts: result.accountDrafts,
      notice: result.notice,
      usage: result.usage,
      requestCount: result.requestCount,
      progress: result.progress.isEmpty ? List.of(_progress) : result.progress,
      charts: result.charts,
    );
    var historyWriteFailed = false;
    if (conversationId != null) {
      try {
        await widget.historyRepository.addMessage(
          AIStoredMessage(
            id: assistantMessageId,
            conversationId: conversationId,
            role: 'assistant',
            content: result.message,
            createdAt: DateTime.now(),
            metadata: assistantEntry.storageMetadata,
          ),
        );
        await _refreshConversationList();
      } catch (_) {
        historyWriteFailed = true;
      }
    }
    if (!mounted) return;
    setState(() {
      _history.add(assistantEntry);
      _sending = false;
      _progress = [];
    });
    _scrollToBottom();
    if (historyWriteFailed) {
      _showHistoryError('A resposta não pôde ser adicionada ao histórico.');
    }
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scrollController.hasClients) return;
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOut,
      );
    });
  }

  String _conversationContent(_ChatEntry entry) {
    final text = entry.text.length > 1000
        ? '${entry.text.substring(0, 1000)}…'
        : entry.text;
    final details = <String>[];
    for (var index = 0; index < entry.accountDrafts.length; index++) {
      final account = entry.accountDrafts[index];
      final saved = entry.savedAccounts[index];
      details.add(
        'Cadastro ${index + 1} ${saved == null ? 'apenas preparado, ainda não salvo' : 'confirmado e salvo com os campos revisados'}: '
        '${jsonEncode(saved?.toJson() ?? account.toJson())}',
      );
    }
    for (var index = 0; index < entry.drafts.length; index++) {
      details.add(_draftConversationSummary(entry.drafts[index], index));
    }
    if (details.isEmpty) return text;
    return '$text\n${details.join('\n')}';
  }

  AIConversationContext _conversationContext() {
    final transactions = <AITransactionMemory>[];
    final accounts = <AIAccountMemory>[];
    for (final entry in _history.reversed) {
      for (var index = entry.drafts.length - 1; index >= 0; index--) {
        final draft = entry.drafts[index];
        transactions.add(
          AITransactionMemory(
            name: draft.name,
            amountCents: (draft.amount * 100).round(),
            category: draft.category,
            type: draft.type,
            accountId: draft.accountId,
            targetAccountId: draft.targetAccountId,
            purchaseDate: draft.date,
            confirmed: entry.savedDrafts[index],
          ),
        );
        if (transactions.length == 3) break;
      }
      for (var index = entry.accountDrafts.length - 1; index >= 0; index--) {
        final draft = entry.accountDrafts[index];
        final saved = entry.savedAccounts[index];
        accounts.add(
          AIAccountMemory(
            name: saved?.name ?? draft.name,
            kind: saved?.kind ?? draft.kind,
            confirmed: saved != null,
            accountId: saved?.id,
          ),
        );
        if (accounts.length == 3) break;
      }
      if (transactions.length >= 3 && accounts.length >= 3) break;
    }
    return AIConversationContext(
      recentTransactions: transactions.take(3).toList(growable: false),
      recentAccounts: accounts.take(3).toList(growable: false),
    );
  }

  String _draftConversationSummary(TransactionDraft draft, int index) {
    final date =
        '${draft.date.year.toString().padLeft(4, '0')}-'
        '${draft.date.month.toString().padLeft(2, '0')}-'
        '${draft.date.day.toString().padLeft(2, '0')}';
    return 'Rascunho ${index + 1}: name=${draft.name}; '
        'amount_cents=${(draft.amount * 100).round()}; '
        'category=${draft.category}; type=${draft.type}; '
        'account_id=${draft.accountId}; purchase_date=$date; '
        'status=${draft.status}; mode=${draft.mode}; '
        'installments=${draft.installmentCount}; '
        'initial_installment=${draft.initialInstallment}; '
        'recurrence=${draft.recurrence}.';
  }

  Future<void> _reviewDraft(_ChatEntry entry, int index) async {
    if (_sending ||
        entry.reviewingDrafts.contains(index) ||
        entry.savedDrafts[index]) {
      return;
    }
    setState(() => entry.reviewingDrafts.add(index));
    var saved = false;
    try {
      saved = await widget.onDraft(entry.drafts[index]);
    } catch (_) {
      _showHistoryError('Não foi possível salvar o lançamento.');
    } finally {
      if (mounted) {
        setState(() {
          entry.reviewingDrafts.remove(index);
          entry.savedDrafts[index] = saved;
        });
      }
    }
    if (saved) await _persistEntryState(entry);
  }

  Future<void> _reviewAccount(_ChatEntry entry, int index) async {
    if (_sending ||
        entry.reviewingAccounts.contains(index) ||
        entry.savedAccounts[index] != null) {
      return;
    }
    setState(() => entry.reviewingAccounts.add(index));
    FinanceAccount? saved;
    try {
      saved = await widget.onAccountDraft(entry.accountDrafts[index]);
    } finally {
      if (mounted) {
        setState(() {
          entry.reviewingAccounts.remove(index);
          entry.savedAccounts[index] = saved;
        });
      }
    }
    if (saved != null) await _persistEntryState(entry);
  }

  Future<void> _persistEntryState(_ChatEntry entry) async {
    if (entry.messageId case final messageId?) {
      try {
        await widget.historyRepository.updateMessageMetadata(
          messageId,
          entry.storageMetadata,
        );
      } catch (_) {
        _showHistoryError(
          'O item foi salvo, mas o contexto da conversa não pôde ser atualizado.',
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final chat = _buildChat();
      if (constraints.maxWidth >= 820) {
        return Row(
          children: [
            _buildDesktopHistory(),
            Expanded(child: chat),
          ],
        );
      }
      return Column(
        children: [
          _buildMobileHeader(),
          Expanded(child: chat),
        ],
      );
    },
  );
}

import 'dart:typed_data';

import '../../../core/format/formatters.dart';
import '../../finance/data/finance_repository.dart';
import '../../finance/domain/finance_models.dart';
import '../data/ai_settings_repository.dart';
import '../data/openrouter_ai_client.dart';
import '../domain/ai_models.dart';

class VoiceCommandOrchestrator {
  VoiceCommandOrchestrator({
    required FinanceRepository financeRepository,
    required AiSettingsRepository settingsRepository,
    required OpenRouterAiClient aiClient,
  })  : _finance = financeRepository,
        _settings = settingsRepository,
        _client = aiClient;

  final FinanceRepository _finance;
  final AiSettingsRepository _settings;
  final OpenRouterAiClient _client;

  Future<AiCommandResult> processCommand({
    Uint8List? audioBytes,
    String audioFormat = 'wav',
    String? textInput,
    bool? overrideAutoExecute,
  }) async {
    final config = await _settings.loadConfig();
    final apiKey = await _settings.loadApiKey();
    if (apiKey == null || apiKey.isEmpty) {
      throw AiClientException(
        'Configure sua API Key em Configurações → Inteligência Artificial antes de usar o assistente.',
      );
    }

    final accounts = await _finance.listAccounts();
    final cards = await _finance.listCards();

    final parsed = await _client.interpretCommand(
      config: config,
      apiKey: apiKey,
      accounts: accounts,
      cards: cards,
      audioBytes: audioBytes,
      audioFormat: audioFormat,
      textInput: textInput,
    );

    final shouldExecute = overrideAutoExecute ?? config.autoExecute;
    if (!shouldExecute || parsed.needsClarification) {
      return parsed;
    }

    return executePlannedResult(parsed);
  }

  Future<AiCommandResult> executePlannedResult(AiCommandResult planned) async {
    final executed = <ExecutedActionRecord>[];
    final accounts = await _finance.listAccounts();
    final cards = await _finance.listCards();

    for (final action in planned.plannedActions) {
      switch (action.type) {
        case AiActionType.createAccount:
          final acc = await _finance.createAccount(
            name: action.description ?? 'Nova Conta',
            institutionName: action.institutionName ?? 'Controle Pessoal',
            kind: action.accountKind ?? AccountKind.checking,
            initialBalanceCents: action.amountCents ?? 0,
          );
          accounts.add(acc);
          executed.add(
            ExecutedActionRecord(
              entityType: 'ACCOUNT',
              entityId: acc.id,
              summary: 'Conta "${acc.name}" criada (${formatCents(acc.balanceCents)})',
            ),
          );
          break;

        case AiActionType.createCard:
          final card = await _finance.createCard(
            name: action.description ?? 'Novo Cartão',
            institutionName: action.institutionName ?? 'Cartão Pessoal',
            brand: action.cardBrand ?? CardBrand.mastercard,
            lastFourDigits: action.lastFourDigits,
            creditLimitCents: action.creditLimitCents ?? 0,
            closingDay: action.closingDay,
            dueDay: action.dueDay,
          );
          cards.add(card);
          executed.add(
            ExecutedActionRecord(
              entityType: 'CARD',
              entityId: card.id,
              summary: 'Cartão "${card.name}" criado (limite ${formatCents(card.creditLimitCents)})',
            ),
          );
          break;

        case AiActionType.createTransaction:
          final resolved = _resolveTarget(
            action: action,
            accounts: accounts,
            cards: cards,
          );
          if (resolved == null) {
            throw AiClientException(
              'Você ainda não possui nenhuma conta ou cartão cadastrado para registrar "${action.description}". Diga por exemplo: "Cria uma carteira com saldo zero" ou crie na aba Contas.',
            );
          }

          final tx = await _finance.createTransaction(
            targetType: resolved.targetType,
            targetId: resolved.targetId,
            date: action.date ?? todayIsoDate(),
            description: action.description ?? 'Lançamento por voz',
            amountCents: action.amountCents ?? 0,
            direction: action.direction ?? TransactionDirection.expense,
            category: action.category ?? 'Outros',
            paymentMethod: action.paymentMethod,
            installmentNumber: action.installmentNumber,
            totalInstallments: action.totalInstallments,
            notes: action.notes,
            createdVia: 'VOICE_AI',
          );

          final sign = tx.direction == TransactionDirection.income ? '+' : '-';
          executed.add(
            ExecutedActionRecord(
              entityType: 'TRANSACTION',
              entityId: tx.id,
              summary:
                  '${tx.description} ($sign${formatCents(tx.amountCents)}) em ${tx.targetName}',
            ),
          );
          break;

        case AiActionType.clarify:
          break;
      }
    }

    return AiCommandResult(
      transcript: planned.transcript,
      summary: planned.summary,
      plannedActions: planned.plannedActions,
      executedRecords: executed,
      wasExecuted: executed.isNotEmpty,
    );
  }

  Future<void> undoExecutedAction(ExecutedActionRecord record) async {
    switch (record.entityType) {
      case 'TRANSACTION':
        await _finance.deleteTransaction(record.entityId);
        break;
      case 'ACCOUNT':
        await _finance.deleteAccount(record.entityId);
        break;
      case 'CARD':
        await _finance.deleteCard(record.entityId);
        break;
    }
  }

  ({TransactionTargetType targetType, String targetId})? _resolveTarget({
    required AiPlannedAction action,
    required List<Account> accounts,
    required List<CreditCard> cards,
  }) {
    final desiredType = action.targetType ?? TransactionTargetType.account;
    final hint = (action.targetNameHint ?? '').toLowerCase();

    if (desiredType == TransactionTargetType.card) {
      if (action.targetId != null && cards.any((c) => c.id == action.targetId)) {
        return (targetType: TransactionTargetType.card, targetId: action.targetId!);
      }
      if (hint.isNotEmpty) {
        for (final c in cards) {
          if (c.name.toLowerCase().contains(hint) ||
              c.institutionName.toLowerCase().contains(hint) ||
              hint.contains(c.name.toLowerCase())) {
            return (targetType: TransactionTargetType.card, targetId: c.id);
          }
        }
      }
      if (cards.isNotEmpty) {
        return (targetType: TransactionTargetType.card, targetId: cards.first.id);
      }
      if (accounts.isNotEmpty) {
        return (targetType: TransactionTargetType.account, targetId: accounts.first.id);
      }
      return null;
    }

    if (action.targetId != null && accounts.any((a) => a.id == action.targetId)) {
      return (targetType: TransactionTargetType.account, targetId: action.targetId!);
    }
    if (hint.isNotEmpty) {
      for (final a in accounts) {
        if (a.name.toLowerCase().contains(hint) ||
            a.institutionName.toLowerCase().contains(hint) ||
            hint.contains(a.name.toLowerCase())) {
          return (targetType: TransactionTargetType.account, targetId: a.id);
        }
      }
      // Se mencionou o nome de um cartão mesmo vindo como ACCOUNT
      for (final c in cards) {
        if (c.name.toLowerCase().contains(hint) || hint.contains(c.name.toLowerCase())) {
          return (targetType: TransactionTargetType.card, targetId: c.id);
        }
      }
    }
    if (accounts.isNotEmpty) {
      return (targetType: TransactionTargetType.account, targetId: accounts.first.id);
    }
    if (cards.isNotEmpty) {
      return (targetType: TransactionTargetType.card, targetId: cards.first.id);
    }
    return null;
  }
}

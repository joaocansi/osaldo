import '../../finance/domain/finance_models.dart';

enum AiProviderPreset {
  openRouter(
    code: 'openrouter',
    label: 'OpenRouter (Recomendado)',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    suggestedModels: <String>[
      'google/gemini-2.5-flash',
      'google/gemini-2.5-pro',
      'openai/gpt-4o-audio-preview',
      'google/gemini-2.0-flash-001',
    ],
  ),
  openAi(
    code: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini-audio-preview',
    suggestedModels: <String>[
      'gpt-4o-mini-audio-preview',
      'gpt-4o-audio-preview',
      'gpt-4o-mini',
    ],
  ),
  custom(
    code: 'custom',
    label: 'Personalizado (OpenAI-compatible)',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'google/gemini-2.5-flash',
    suggestedModels: <String>[
      'google/gemini-2.5-flash',
    ],
  );

  const AiProviderPreset({
    required this.code,
    required this.label,
    required this.defaultBaseUrl,
    required this.defaultModel,
    required this.suggestedModels,
  });

  final String code;
  final String label;
  final String defaultBaseUrl;
  final String defaultModel;
  final List<String> suggestedModels;

  static AiProviderPreset fromCode(String? code) {
    return AiProviderPreset.values.firstWhere(
      (e) => e.code == (code ?? '').toLowerCase(),
      orElse: () => AiProviderPreset.openRouter,
    );
  }
}

class AiConfig {
  const AiConfig({
    this.preset = AiProviderPreset.openRouter,
    this.baseUrl = 'https://openrouter.ai/api/v1',
    this.model = 'google/gemini-2.5-flash',
    this.autoExecute = true,
    this.hasApiKey = false,
  });

  final AiProviderPreset preset;
  final String baseUrl;
  final String model;
  final bool autoExecute;
  final bool hasApiKey;

  bool get isReady => hasApiKey && baseUrl.trim().isNotEmpty && model.trim().isNotEmpty;

  AiConfig copyWith({
    AiProviderPreset? preset,
    String? baseUrl,
    String? model,
    bool? autoExecute,
    bool? hasApiKey,
  }) {
    return AiConfig(
      preset: preset ?? this.preset,
      baseUrl: baseUrl ?? this.baseUrl,
      model: model ?? this.model,
      autoExecute: autoExecute ?? this.autoExecute,
      hasApiKey: hasApiKey ?? this.hasApiKey,
    );
  }
}

enum AiActionType {
  createTransaction,
  createAccount,
  createCard,
  clarify,
}

class AiPlannedAction {
  const AiPlannedAction({
    required this.type,
    required this.title,
    this.targetType,
    this.targetId,
    this.targetNameHint,
    this.date,
    this.description,
    this.amountCents,
    this.direction,
    this.category,
    this.paymentMethod,
    this.installmentNumber,
    this.totalInstallments,
    this.notes,
    this.accountKind,
    this.institutionName,
    this.cardBrand,
    this.lastFourDigits,
    this.creditLimitCents,
    this.closingDay,
    this.dueDay,
    this.clarificationQuestion,
  });

  final AiActionType type;
  final String title;

  // Transaction fields
  final TransactionTargetType? targetType;
  final String? targetId;
  final String? targetNameHint;
  final String? date;
  final String? description;
  final int? amountCents;
  final TransactionDirection? direction;
  final String? category;
  final String? paymentMethod;
  final int? installmentNumber;
  final int? totalInstallments;
  final String? notes;

  // Account fields
  final AccountKind? accountKind;
  final String? institutionName;

  // Card fields
  final CardBrand? cardBrand;
  final String? lastFourDigits;
  final int? creditLimitCents;
  final int? closingDay;
  final int? dueDay;

  // Clarification
  final String? clarificationQuestion;
}

class ExecutedActionRecord {
  const ExecutedActionRecord({
    required this.entityType,
    required this.entityId,
    required this.summary,
    this.undone = false,
  });

  /// 'TRANSACTION' | 'ACCOUNT' | 'CARD'
  final String entityType;
  final String entityId;
  final String summary;
  final bool undone;

  ExecutedActionRecord copyWith({bool? undone}) => ExecutedActionRecord(
        entityType: entityType,
        entityId: entityId,
        summary: summary,
        undone: undone ?? this.undone,
      );
}

class AiCommandResult {
  const AiCommandResult({
    required this.transcript,
    required this.summary,
    required this.plannedActions,
    this.executedRecords = const <ExecutedActionRecord>[],
    this.wasExecuted = false,
  });

  final String transcript;
  final String summary;
  final List<AiPlannedAction> plannedActions;
  final List<ExecutedActionRecord> executedRecords;
  final bool wasExecuted;

  bool get needsClarification =>
      plannedActions.isEmpty ||
      plannedActions.every((a) => a.type == AiActionType.clarify);
}

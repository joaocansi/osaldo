import 'package:flutter/foundation.dart';

import '../core/format/formatters.dart';
import '../features/ai/application/voice_command_orchestrator.dart';
import '../features/ai/data/ai_settings_repository.dart';
import '../features/ai/data/openrouter_ai_client.dart';
import '../features/ai/domain/ai_models.dart';
import '../features/finance/data/finance_repository.dart';
import '../features/finance/domain/finance_models.dart';
import '../features/sync/data/drive_sync_service.dart';

class AppController extends ChangeNotifier {
  AppController({
    required this.financeRepository,
    required this.aiSettingsRepository,
    required this.aiClient,
    required this.voiceOrchestrator,
    required this.driveSyncService,
  });

  final FinanceRepository financeRepository;
  final AiSettingsRepository aiSettingsRepository;
  final OpenRouterAiClient aiClient;
  final VoiceCommandOrchestrator voiceOrchestrator;
  final DriveSyncService driveSyncService;

  bool isLoading = true;
  String? errorMessage;

  String overviewMonth = currentMonthKey();
  String statementMonth = currentMonthKey();

  DashboardSummary? summary;
  List<Account> accounts = <Account>[];
  List<CreditCard> cards = <CreditCard>[];
  List<FinanceTransaction> allTransactions = <FinanceTransaction>[];
  List<String> availableMonths = <String>[];

  AiConfig aiConfig = const AiConfig();
  DriveSyncConfig driveConfig = const DriveSyncConfig();

  Future<void> initialize() async {
    isLoading = true;
    notifyListeners();
    await refreshAll();
  }

  Future<void> refreshAll() async {
    try {
      errorMessage = null;
      final results = await Future.wait<Object?>(<Future<Object?>>[
        financeRepository.getDashboardSummary(overviewMonth),
        financeRepository.listAccounts(),
        financeRepository.listCards(),
        financeRepository.listTransactions(),
        financeRepository.listAvailableMonths(),
        aiSettingsRepository.loadConfig(),
        driveSyncService.loadConfig(),
      ]);

      summary = results[0] as DashboardSummary;
      accounts = results[1] as List<Account>;
      cards = results[2] as List<CreditCard>;
      allTransactions = results[3] as List<FinanceTransaction>;
      availableMonths = results[4] as List<String>;
      aiConfig = results[5] as AiConfig;
      driveConfig = results[6] as DriveSyncConfig;
    } catch (e) {
      errorMessage = e.toString();
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> setOverviewMonth(String month) async {
    overviewMonth = month;
    summary = await financeRepository.getDashboardSummary(overviewMonth);
    notifyListeners();
  }

  void setStatementMonth(String month) {
    statementMonth = month;
    notifyListeners();
  }

  // ---- Finanças Locais ----

  Future<void> createAccount({
    required String name,
    required String institutionName,
    required AccountKind kind,
    required int initialBalanceCents,
  }) async {
    await financeRepository.createAccount(
      name: name,
      institutionName: institutionName,
      kind: kind,
      initialBalanceCents: initialBalanceCents,
    );
    await refreshAll();
  }

  Future<void> deleteAccount(String id) async {
    await financeRepository.deleteAccount(id);
    await refreshAll();
  }

  Future<void> createCard({
    required String name,
    required String institutionName,
    required CardBrand brand,
    String? lastFourDigits,
    required int creditLimitCents,
    int? closingDay,
    int? dueDay,
  }) async {
    await financeRepository.createCard(
      name: name,
      institutionName: institutionName,
      brand: brand,
      lastFourDigits: lastFourDigits,
      creditLimitCents: creditLimitCents,
      closingDay: closingDay,
      dueDay: dueDay,
    );
    await refreshAll();
  }

  Future<void> deleteCard(String id) async {
    await financeRepository.deleteCard(id);
    await refreshAll();
  }

  Future<void> createTransaction({
    required TransactionTargetType targetType,
    required String targetId,
    required String date,
    required String description,
    required int amountCents,
    required TransactionDirection direction,
    required String category,
    String? paymentMethod,
    int? installmentNumber,
    int? totalInstallments,
    String? notes,
  }) async {
    await financeRepository.createTransaction(
      targetType: targetType,
      targetId: targetId,
      date: date,
      description: description,
      amountCents: amountCents,
      direction: direction,
      category: category,
      paymentMethod: paymentMethod,
      installmentNumber: installmentNumber,
      totalInstallments: totalInstallments,
      notes: notes,
    );
    await refreshAll();
  }

  Future<void> deleteTransaction(String id) async {
    await financeRepository.deleteTransaction(id);
    await refreshAll();
  }

  Future<bool> seedDemoData() async {
    final created = await financeRepository.seedDemoDataIfEmpty();
    await refreshAll();
    return created;
  }

  // ---- IA por Voz (OpenRouter) ----

  Future<void> saveAiSettings({
    required AiProviderPreset preset,
    required String baseUrl,
    required String model,
    required bool autoExecute,
    String? apiKey,
    bool clearApiKey = false,
  }) async {
    aiConfig = await aiSettingsRepository.saveConfig(
      preset: preset,
      baseUrl: baseUrl,
      model: model,
      autoExecute: autoExecute,
      apiKey: apiKey,
      clearApiKey: clearApiKey,
    );
    notifyListeners();
  }

  Future<String> testAiConnection({
    required String baseUrl,
    required String model,
    String? apiKeyOverride,
  }) async {
    final key = (apiKeyOverride != null && apiKeyOverride.trim().isNotEmpty)
        ? apiKeyOverride.trim()
        : await aiSettingsRepository.loadApiKey();
    if (key == null || key.isEmpty) {
      throw AiClientException('Informe uma API Key antes de testar a conexão.');
    }
    return aiClient.testConnection(baseUrl: baseUrl, model: model, apiKey: key);
  }

  Future<AiCommandResult> runVoiceOrTextCommand({
    Uint8List? audioBytes,
    String? textInput,
    bool? overrideAutoExecute,
  }) async {
    final result = await voiceOrchestrator.processCommand(
      audioBytes: audioBytes,
      textInput: textInput,
      overrideAutoExecute: overrideAutoExecute,
    );
    if (result.wasExecuted) {
      await refreshAll();
    }
    return result;
  }

  Future<AiCommandResult> confirmPlannedCommand(AiCommandResult planned) async {
    final result = await voiceOrchestrator.executePlannedResult(planned);
    if (result.wasExecuted) {
      await refreshAll();
    }
    return result;
  }

  Future<void> undoAiAction(ExecutedActionRecord record) async {
    await voiceOrchestrator.undoExecutedAction(record);
    await refreshAll();
  }

  // ---- Google Drive Sync ----

  Future<void> saveDriveSettings({
    required String clientId,
    String? clientSecret,
    String? passphrase,
  }) async {
    driveConfig = await driveSyncService.saveSettings(
      clientId: clientId,
      clientSecret: clientSecret,
      passphrase: passphrase,
    );
    notifyListeners();
  }

  Future<void> connectGoogleDrive() async {
    driveConfig = await driveSyncService.connectGoogleAccount();
    notifyListeners();
  }

  Future<DriveSyncReport> syncGoogleDriveNow() async {
    final report = await driveSyncService.syncNow();
    await refreshAll();
    return report;
  }

  Future<void> disconnectGoogleDrive() async {
    await driveSyncService.disconnect();
    driveConfig = await driveSyncService.loadConfig();
    notifyListeners();
  }
}

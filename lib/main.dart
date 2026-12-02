import 'package:flutter/material.dart';

import 'src/app/app_controller.dart';
import 'src/app/app_theme.dart';
import 'src/app/osaldo_shell.dart';
import 'src/core/database/local_database.dart';
import 'src/core/security/secret_store.dart';
import 'src/features/ai/application/voice_command_orchestrator.dart';
import 'src/features/ai/data/ai_settings_repository.dart';
import 'src/features/ai/data/openrouter_ai_client.dart';
import 'src/features/finance/data/finance_repository.dart';
import 'src/features/sync/data/drive_sync_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final localDb = await LocalDatabase.open();
  final secretStore = SecureSecretStore();
  final financeRepository = FinanceRepository(localDb);
  final aiSettingsRepository = AiSettingsRepository(secretStore: secretStore);
  final aiClient = OpenRouterAiClient();
  final voiceOrchestrator = VoiceCommandOrchestrator(
    financeRepository: financeRepository,
    settingsRepository: aiSettingsRepository,
    aiClient: aiClient,
  );
  final driveSyncService = DriveSyncService(
    financeRepository: financeRepository,
    secretStore: secretStore,
  );

  final controller = AppController(
    financeRepository: financeRepository,
    aiSettingsRepository: aiSettingsRepository,
    aiClient: aiClient,
    voiceOrchestrator: voiceOrchestrator,
    driveSyncService: driveSyncService,
  );

  await controller.initialize();

  runApp(OsaldoApp(controller: controller));
}

class OsaldoApp extends StatelessWidget {
  const OsaldoApp({super.key, required this.controller});

  final AppController controller;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'O Saldo',
      debugShowCheckedModeBanner: false,
      theme: buildOsaldoTheme(),
      home: OsaldoShell(controller: controller),
    );
  }
}

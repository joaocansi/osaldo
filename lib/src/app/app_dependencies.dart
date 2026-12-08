import 'package:core/core.dart';
import 'package:flutter/foundation.dart';

import '../platform/flutter_database.dart';
import '../platform/google_drive_auth_service.dart';
import '../platform/legacy_finance_migrator.dart';
import '../platform/platform_secret_store.dart';

class AppDependencies {
  AppDependencies._({
    required this.database,
    required this.financeRepository,
    required this.settingsRepository,
    required this.secretStore,
    required this.aiProvider,
    required this.aiToolAudit,
    required this.aiConversationRepository,
    required this.driveAuth,
    required this.syncSnapshotStore,
    required this.syncCipher,
    required this.syncKeyManager,
    required this.factoryResetService,
  });

  final AppDatabase database;
  final FinanceRepository financeRepository;
  final SettingsRepository settingsRepository;
  final SecretStore secretStore;
  final AIProvider aiProvider;
  final AIToolAudit aiToolAudit;
  final AIConversationRepository aiConversationRepository;
  final DriveAuthService driveAuth;
  final SyncSnapshotStore syncSnapshotStore;
  final SyncCipher syncCipher;
  final SyncKeyManager syncKeyManager;
  final FactoryResetService factoryResetService;

  static Future<AppDependencies> create({
    AppDatabase? database,
    SecretStore? secretStore,
    DriveAuthService? driveAuth,
    AIProvider? aiProvider,
    bool migrateLegacyData = true,
  }) async {
    final db = database ?? openFlutterDatabase();
    final secrets = secretStore ?? PlatformSecretStore();
    final identity = DeviceIdentity(db);
    final finance = DriftFinanceRepository(db, identity);
    if (migrateLegacyData) {
      await LegacyFinanceMigrator(db, finance).run();
    }
    final cipher = SyncCipher();
    return AppDependencies._(
      database: db,
      financeRepository: finance,
      settingsRepository: DriftSettingsRepository(db, identity),
      secretStore: secrets,
      aiProvider: aiProvider ?? OpenAICompatibleProvider(),
      aiToolAudit: DriftAIToolAudit(db),
      aiConversationRepository: DriftAIConversationRepository(db),
      driveAuth: driveAuth ?? GoogleDriveAuthService(secrets),
      syncSnapshotStore: SyncSnapshotStore(db, identity),
      syncCipher: cipher,
      syncKeyManager: SyncKeyManager(secrets, cipher),
      factoryResetService: FactoryResetService(db, secrets),
    );
  }

  DriveSyncController createSyncController(
    FinanceController finance, {
    Future<void> Function()? onRemoteDataChanged,
  }) => DriveSyncController(
    driveAuth,
    settingsRepository,
    syncKeyManager,
    SyncEngine(syncSnapshotStore, syncCipher),
    syncSnapshotStore,
    onRemoteDataChanged: onRemoteDataChanged ?? finance.reload,
    log: kDebugMode ? debugPrint : null,
  );
}

// Database
export 'src/database/app_database.dart';
export 'src/database/device_identity.dart';

// Security
export 'src/security/secret_store.dart';

// Utils & Reactivity
export 'src/utils/core_notifier.dart';
export 'src/utils/finance_formatters.dart';

// Finance
export 'src/finance/application/account_draft.dart';
export 'src/finance/application/account_reference_resolver.dart';
export 'src/finance/application/cash_account_overview.dart';
export 'src/finance/application/credit_cards_overview.dart';
export 'src/finance/application/dashboard_summary.dart';
export 'src/finance/application/finance_controller.dart';
export 'src/finance/application/finance_intent_guards.dart';
export 'src/finance/application/financial_planning_service.dart';
export 'src/finance/application/recurrence_service.dart';
export 'src/finance/application/transaction_builder.dart';
export 'src/finance/application/transactions_summary.dart';
export 'src/finance/data/drift_finance_repository.dart';
export 'src/finance/domain/constants/finance_categories.dart';
export 'src/finance/domain/entities/card_invoice.dart';
export 'src/finance/domain/entities/cash_flow_projection.dart';
export 'src/finance/domain/entities/finance_account.dart';
export 'src/finance/domain/entities/finance_budget.dart';
export 'src/finance/domain/entities/finance_recurrence.dart';
export 'src/finance/domain/entities/finance_transaction.dart';
export 'src/finance/domain/models.dart';
export 'src/finance/domain/repositories/finance_repository.dart';

// AI
export 'src/ai/application/ai_gateway.dart';
export 'src/ai/application/assistant_service.dart';
export 'src/ai/application/finance_chart_snapshot_builder.dart';
export 'src/ai/application/finance_tool_definitions.dart';
export 'src/ai/application/finance_tool_registry.dart';
export 'src/ai/data/drift_ai_conversation_repository.dart';
export 'src/ai/data/drift_ai_tool_audit.dart';
export 'src/ai/data/openai_compatible_provider.dart';
export 'src/ai/data/voice_recorder.dart';
export 'src/ai/domain/ai_chart.dart';
export 'src/ai/domain/ai_conversation.dart';
export 'src/ai/domain/ai_conversation_context.dart';
export 'src/ai/domain/ai_provider.dart';
export 'src/ai/domain/ai_tool_audit.dart';

// Sync
export 'src/sync/application/drive_sync_controller.dart';
export 'src/sync/application/sync_engine.dart';
export 'src/sync/data/google_drive_remote_store.dart';
export 'src/sync/data/sync_snapshot_store.dart';
export 'src/sync/domain/sync_models.dart';
export 'src/sync/oauth/android_drive_token_store.dart';
export 'src/sync/oauth/desktop_oauth_error_mapper.dart';
export 'src/sync/oauth/drive_auth_service.dart';
export 'src/sync/oauth/google_oauth_client_id.dart';
export 'src/sync/security/sync_cipher.dart';
export 'src/sync/security/sync_key_manager.dart';
export 'src/sync/vector_clock.dart';

// Settings
export 'src/settings/application/factory_reset_service.dart';
export 'src/settings/application/settings_controller.dart';
export 'src/settings/data/drift_settings_repository.dart';
export 'src/settings/domain/app_settings.dart';
export 'src/settings/domain/settings_repository.dart';

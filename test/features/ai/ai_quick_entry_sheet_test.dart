import 'dart:typed_data';

import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saldo_sh/src/app/app_theme.dart';
import 'package:saldo_sh/src/core/database/app_database.dart';
import 'package:saldo_sh/src/core/database/device_identity.dart';
import 'package:saldo_sh/src/core/security/secret_store.dart';
import 'package:saldo_sh/src/features/ai/application/ai_gateway.dart';
import 'package:saldo_sh/src/features/ai/application/assistant_service.dart';
import 'package:saldo_sh/src/features/ai/application/finance_tool_registry.dart';
import 'package:saldo_sh/src/features/ai/data/voice_recorder.dart';
import 'package:saldo_sh/src/features/ai/domain/ai_provider.dart';
import 'package:saldo_sh/src/features/ai/presentation/widgets/ai_quick_entry_sheet.dart';
import 'package:saldo_sh/src/features/finance/application/finance_controller.dart';
import 'package:saldo_sh/src/features/finance/application/transaction_builder.dart';
import 'package:saldo_sh/src/features/finance/data/local/drift_finance_repository.dart';
import 'package:saldo_sh/src/features/finance/domain/models.dart';
import 'package:saldo_sh/src/features/finance/presentation/widgets/navigation.dart';
import 'package:saldo_sh/src/features/settings/application/settings_controller.dart';
import 'package:saldo_sh/src/features/settings/data/drift_settings_repository.dart';
import 'package:saldo_sh/src/features/settings/domain/app_settings.dart';

void main() {
  test('persists quickEntryMode and voiceEnabled preferences', () async {
    final db = AppDatabase.forTesting(NativeDatabase.memory());
    addTearDown(db.close);
    final repo = DriftSettingsRepository(db, DeviceIdentity(db));
    final secrets = _MemorySecretStore();
    final controller = SettingsController(repo, secrets, _StubAIProvider());
    await controller.initialize();

    expect(controller.ai.quickEntryMode, 'manual');
    expect(controller.ai.voiceEnabled, isTrue);
    expect(controller.ai.longPressSwitchesQuickEntry, isTrue);

    await controller.saveQuickEntryPreferences(
      quickEntryMode: 'ai',
      voiceEnabled: false,
      longPressSwitchesQuickEntry: false,
    );

    final reloaded = SettingsController(repo, secrets, _StubAIProvider());
    await reloaded.initialize();
    expect(reloaded.ai.isAIQuickEntry, isTrue);
    expect(reloaded.ai.voiceEnabled, isFalse);
    expect(reloaded.ai.longPressSwitchesQuickEntry, isFalse);
  });

  testWidgets(
    'voice mode records audio, sends input_audio, and confirms draft in one tap',
    (tester) async {
      final db = AppDatabase.forTesting(NativeDatabase.memory());
      addTearDown(db.close);
      final finance = FinanceController(
        DriftFinanceRepository(db, DeviceIdentity(db)),
      );
      await finance.initialize();
      final inter = FinanceAccount(
        id: 'card-inter',
        name: 'Cartão Inter',
        kind: 'card',
        openingBalance: 0,
        limit: 5000,
        closingDay: 5,
        dueDay: 12,
      );
      await finance.addAccount(inter);

      final provider = _DraftingAIProvider();
      final secrets = _MemorySecretStore()..values[SecretKeys.aiApiKey] = 'key';
      final service = AssistantService(
        AIGateway(provider, FinanceToolRegistry(finance)),
        secrets,
      );
      final recorder = _FakeVoiceRecorder();
      TransactionDraft? confirmedDraft;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Scaffold(
            body: AIQuickEntrySheet(
              service: service,
              settings: const AISettings(
                quickEntryMode: 'ai',
                voiceEnabled: true,
              ),
              hasAIKey: true,
              accounts: finance.accounts,
              recorder: recorder,
              onConfirmDraft: (draft) async {
                confirmedDraft = draft;
                return true;
              },
            ),
          ),
        ),
      );

      expect(find.byKey(const ValueKey('ai-quick-entry-mic-btn')), findsOneWidget);
      expect(find.byKey(const ValueKey('ai-quick-entry-manual-btn')), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('ai-quick-entry-mic-btn')));
      await tester.pump();
      expect(find.textContaining('Ouvindo'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('ai-quick-entry-mic-btn')));
      await tester.pumpAndSettle();

      expect(provider.sawAudioPart, isTrue);
      expect(find.text('Padaria'), findsOneWidget);
      expect(find.text('Confirmar'), findsOneWidget);
      expect(find.text('Editar manual'), findsOneWidget);

      await tester.tap(find.text('Confirmar'));
      await tester.pumpAndSettle();

      expect(confirmedDraft?.name, 'Padaria');
      expect(confirmedDraft?.amount, closeTo(48.50, 0.001));
    },
  );

  testWidgets(
    'voiceEnabled=false hides microphone and allows manual escape in one tap',
    (tester) async {
      final db = AppDatabase.forTesting(NativeDatabase.memory());
      addTearDown(db.close);
      final finance = FinanceController(
        DriftFinanceRepository(db, DeviceIdentity(db)),
      );
      await finance.initialize();
      final provider = _DraftingAIProvider();
      final secrets = _MemorySecretStore()..values[SecretKeys.aiApiKey] = 'key';
      final service = AssistantService(
        AIGateway(provider, FinanceToolRegistry(finance)),
        secrets,
      );
      AIQuickEntryAction? poppedAction;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Builder(
            builder: (context) => Scaffold(
              body: FilledButton(
                onPressed: () async {
                  poppedAction = await showModalBottomSheet<AIQuickEntryAction>(
                    context: context,
                    isScrollControlled: true,
                    builder: (_) => AIQuickEntrySheet(
                      service: service,
                      settings: const AISettings(
                        quickEntryMode: 'ai',
                        voiceEnabled: false,
                      ),
                      hasAIKey: true,
                      accounts: finance.accounts,
                      onConfirmDraft: (_) async => true,
                    ),
                  );
                },
                child: const Text('Abrir'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Abrir'));
      await tester.pumpAndSettle();

      expect(find.byKey(const ValueKey('ai-quick-entry-mic-btn')), findsNothing);
      expect(
        find.textContaining('voz desativada em Configurações'),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const ValueKey('ai-quick-entry-manual-btn')));
      await tester.pumpAndSettle();
      expect(poppedAction, isA<AIQuickEntryOpenManual>());
    },
  );

  testWidgets(
    'mobile bottom bar adapts central button icon and supports long press',
    (tester) async {
      var tapped = false;
      var longPressed = false;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Scaffold(
            bottomNavigationBar: SaldoMobileBottomBar(
              selectedPage: 0,
              onSelectPage: (_) {},
              onOpenMore: () {},
              onRegister: () => tapped = true,
              onRegisterLongPress: () => longPressed = true,
              aiQuickEntry: true,
              voiceEnabled: false,
            ),
          ),
        ),
      );

      expect(find.text('Lançar'), findsOneWidget);
      expect(find.byIcon(Icons.mic_none_rounded), findsNothing);

      final button = find.byKey(const ValueKey('mobile-quick-register-btn'));
      await tester.tap(button);
      await tester.longPress(button);
      expect(tapped, isTrue);
      expect(longPressed, isTrue);
    },
  );
}

class _FakeVoiceRecorder implements VoiceRecorder {
  @override
  Future<bool> isSupported() async => true;

  @override
  Future<void> start() async {}

  @override
  Future<RecordedAudio?> stop() async => RecordedAudio(
    bytes: Uint8List.fromList(List<int>.filled(64, 1)),
    format: 'wav',
    duration: const Duration(seconds: 2),
  );

  @override
  Future<void> cancel() async {}

  @override
  Future<void> dispose() async {}
}

class _DraftingAIProvider implements AIProvider {
  bool sawAudioPart = false;
  int _calls = 0;

  @override
  Future<AIProviderResponse> complete({
    required AISettings settings,
    required String apiKey,
    required List<Map<String, dynamic>> messages,
    required List<AIToolDefinition> tools,
  }) async {
    _calls++;
    for (final msg in messages) {
      final content = msg['content'];
      if (content is List &&
          content.any((part) => part is Map && part['type'] == 'input_audio')) {
        sawAudioPart = true;
      }
    }
    if (_calls == 1) {
      return const AIProviderResponse(
        content: '',
        toolCalls: [
          AIToolCall(
            id: 'call-1',
            name: 'prepare_transaction',
            arguments: {
              'name': 'Padaria',
              'amount_cents': 4850,
              'type': 'expense',
              'category': 'Alimentação',
              'account_ref': 'Cartão Inter',
              'status': 'paid',
            },
          ),
        ],
        assistantMessage: {
          'role': 'assistant',
          'content': '',
          'tool_calls': [
            {
              'id': 'call-1',
              'type': 'function',
              'function': {
                'name': 'prepare_transaction',
                'arguments':
                    '{"name":"Padaria","amount_cents":4850,"type":"expense","category":"Alimentação","account_ref":"Cartão Inter","status":"paid"}',
              },
            },
          ],
        },
      );
    }
    return const AIProviderResponse(
      content: 'Preparei o lançamento da Padaria para confirmação.',
      toolCalls: [],
      assistantMessage: {
        'role': 'assistant',
        'content': 'Preparei o lançamento da Padaria para confirmação.',
      },
    );
  }

  @override
  Future<List<String>> listModels(AISettings settings, String apiKey) async =>
      const [];
}

class _StubAIProvider implements AIProvider {
  @override
  Future<AIProviderResponse> complete({
    required AISettings settings,
    required String apiKey,
    required List<Map<String, dynamic>> messages,
    required List<AIToolDefinition> tools,
  }) async => const AIProviderResponse(
    content: 'OK',
    toolCalls: [],
    assistantMessage: {'role': 'assistant', 'content': 'OK'},
  );

  @override
  Future<List<String>> listModels(AISettings settings, String apiKey) async =>
      const [];
}

class _MemorySecretStore implements SecretStore {
  final values = <String, String>{};

  @override
  Future<void> delete(String key) async => values.remove(key);

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String value) async => values[key] = value;
}

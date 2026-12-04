import 'dart:async';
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
  test(
    'persists quickEntryMode, voiceEnabled, and long-press preferences',
    () async {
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
    },
  );

  test('HighPassPcmFilter strips DC offset and low-frequency rumble', () {
    const sampleCount = 1600; // 100ms at 16kHz
    final dcAndHum = Uint8List(sampleCount * 2);
    final data = ByteData.sublistView(dcAndHum);
    for (var i = 0; i < sampleCount; i++) {
      data.setInt16(i * 2, (0.25 * 32767).round(), Endian.little);
    }
    final filter = HighPassPcmFilter(cutoffHz: 150, sampleRate: 16000);
    // Warm up filter on first frame, measure second frame.
    filter.processLevel(dcAndHum);
    final filteredLevel = filter.processLevel(dcAndHum);
    expect(filteredLevel, lessThan(0.05));

    final cleaned = HighPassPcmFilter.filterBuffer(dcAndHum);
    final cleanedData = ByteData.sublistView(cleaned);
    final tailSample = cleanedData.getInt16(
      (sampleCount - 1) * 2,
      Endian.little,
    );
    expect(tailSample.abs(), lessThan(400));
  });

  test('encodePcm16MonoToWav builds a valid RIFF WAVE header', () {
    final pcm = Uint8List.fromList(List<int>.filled(320, 0));
    final wav = encodePcm16MonoToWav(pcm, sampleRate: 16000);
    expect(wav.length, 44 + 320);
    expect(String.fromCharCodes(wav.sublist(0, 4)), 'RIFF');
    expect(String.fromCharCodes(wav.sublist(8, 12)), 'WAVE');
    expect(String.fromCharCodes(wav.sublist(36, 40)), 'data');
  });

  testWidgets(
    'desktop mode clicks to start and clicks again to stop, send audio, and confirm draft',
    (tester) async {
      final db = AppDatabase.forTesting(NativeDatabase.memory());
      addTearDown(db.close);
      final finance = FinanceController(
        DriftFinanceRepository(db, DeviceIdentity(db)),
      );
      await finance.initialize();
      await finance.addAccount(
        FinanceAccount(
          id: 'card-inter',
          name: 'Cartão Inter',
          kind: 'card',
          openingBalance: 0,
          limit: 5000,
          closingDay: 5,
          dueDay: 12,
        ),
      );

      final provider = _DraftingAIProvider();
      final secrets = _MemorySecretStore()..values[SecretKeys.aiApiKey] = 'key';
      final service = AssistantService(
        AIGateway(provider, FinanceToolRegistry(finance)),
        secrets,
      );
      final recorder = _FakeVoiceRecorder();
      addTearDown(recorder.dispose);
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
              holdToRecord: false,
              onConfirmDraft: (draft) async {
                confirmedDraft = draft;
                return true;
              },
            ),
          ),
        ),
      );

      expect(find.text('Clique para falar'), findsOneWidget);
      final micBtn = find.byKey(const ValueKey('ai-quick-entry-mic-btn'));
      expect(micBtn, findsOneWidget);

      // Click once to start recording.
      await tester.tap(micBtn);
      await tester.pump();
      expect(find.textContaining('Ouvindo'), findsOneWidget);
      expect(find.text('Cancelar'), findsOneWidget);

      // Audio levels and silence never auto-stop recording.
      recorder.emitLevel(0.6);
      await tester.pump(const Duration(seconds: 2));
      recorder.emitLevel(0.0);
      await tester.pump(const Duration(seconds: 3));
      expect(provider.calls, 0);
      expect(find.textContaining('Ouvindo'), findsOneWidget);

      // Click again to stop and send to AI.
      await tester.tap(micBtn);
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
    'mobile hold-to-record shows hint on quick tap, records while held, and sends on release',
    (tester) async {
      final db = AppDatabase.forTesting(NativeDatabase.memory());
      addTearDown(db.close);
      final finance = FinanceController(
        DriftFinanceRepository(db, DeviceIdentity(db)),
      );
      await finance.initialize();
      await finance.addAccount(
        FinanceAccount(
          id: 'card-inter',
          name: 'Cartão Inter',
          kind: 'card',
          openingBalance: 0,
          limit: 5000,
          closingDay: 5,
          dueDay: 12,
        ),
      );

      final provider = _DraftingAIProvider();
      final secrets = _MemorySecretStore()..values[SecretKeys.aiApiKey] = 'key';
      final service = AssistantService(
        AIGateway(provider, FinanceToolRegistry(finance)),
        secrets,
      );
      final recorder = _FakeVoiceRecorder();
      addTearDown(recorder.dispose);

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
              holdToRecord: true,
              onConfirmDraft: (_) async => true,
            ),
          ),
        ),
      );

      expect(find.text('Segure para falar'), findsOneWidget);
      final micBtn = find.byKey(const ValueKey('ai-quick-entry-mic-btn'));

      // Quick tap displays gentle hint instead of starting recording.
      await tester.tap(micBtn);
      await tester.pump();
      expect(
        find.text('Segure o botão para falar e solte para enviar.'),
        findsOneWidget,
      );
      expect(recorder.startCalls, 0);

      // Hold mic button -> recording starts with WhatsApp-style UI.
      final gesture = await tester.startGesture(tester.getCenter(micBtn));
      await tester.pump(const Duration(milliseconds: 240));
      await tester.pump();
      expect(recorder.startCalls, 1);
      expect(find.text('Deslize para cancelar'), findsOneWidget);
      expect(find.text('Solte para enviar à IA'), findsOneWidget);

      // Release -> stops and sends audio to AI.
      await gesture.up();
      await tester.pumpAndSettle();

      expect(recorder.stopCalls, 1);
      expect(provider.sawAudioPart, isTrue);
      expect(find.text('Padaria'), findsOneWidget);
    },
  );

  testWidgets(
    'mobile hold-to-record cancels cleanly without calling AI when slid left',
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
      final recorder = _FakeVoiceRecorder();
      addTearDown(recorder.dispose);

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
              holdToRecord: true,
              onConfirmDraft: (_) async => true,
            ),
          ),
        ),
      );

      final micBtn = find.byKey(const ValueKey('ai-quick-entry-mic-btn'));
      final gesture = await tester.startGesture(tester.getCenter(micBtn));
      await tester.pump(const Duration(milliseconds: 240));
      await tester.pump();
      expect(find.text('Deslize para cancelar'), findsOneWidget);

      // Slide left past cancel threshold -> cancels immediately.
      await gesture.moveBy(const Offset(-120, 0));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();

      expect(recorder.cancelCalls, 1);
      expect(recorder.stopCalls, 0);
      expect(provider.calls, 0);
      expect(provider.sawAudioPart, isFalse);
      expect(find.text('Segure para falar'), findsOneWidget);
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

      expect(find.byIcon(Icons.auto_awesome_rounded), findsOneWidget);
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
  final _controller = StreamController<double>.broadcast();
  int startCalls = 0;
  int stopCalls = 0;
  int cancelCalls = 0;

  void emitLevel(double level) => _controller.add(level);

  @override
  Stream<double> get levelStream => _controller.stream;

  @override
  Future<bool> isSupported() async => true;

  @override
  Future<void> start() async {
    startCalls++;
  }

  @override
  Future<RecordedAudio?> stop() async {
    stopCalls++;
    return RecordedAudio(
      bytes: encodePcm16MonoToWav(Uint8List.fromList(List<int>.filled(64, 1))),
      format: 'wav',
      duration: const Duration(seconds: 2),
    );
  }

  @override
  Future<void> cancel() async {
    cancelCalls++;
  }

  @override
  Future<void> dispose() => _controller.close();
}

class _DraftingAIProvider implements AIProvider {
  bool sawAudioPart = false;
  int calls = 0;

  @override
  Future<AIProviderResponse> complete({
    required AISettings settings,
    required String apiKey,
    required List<Map<String, dynamic>> messages,
    required List<AIToolDefinition> tools,
  }) async {
    calls++;
    for (final msg in messages) {
      final content = msg['content'];
      if (content is List &&
          content.any((part) => part is Map && part['type'] == 'input_audio')) {
        sawAudioPart = true;
      }
    }
    if (calls == 1) {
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

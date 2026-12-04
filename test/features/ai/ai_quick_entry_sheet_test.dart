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
  test('persists quickEntryMode, voiceEnabled, and silence delay preferences', () async {
    final db = AppDatabase.forTesting(NativeDatabase.memory());
    addTearDown(db.close);
    final repo = DriftSettingsRepository(db, DeviceIdentity(db));
    final secrets = _MemorySecretStore();
    final controller = SettingsController(repo, secrets, _StubAIProvider());
    await controller.initialize();

    expect(controller.ai.quickEntryMode, 'manual');
    expect(controller.ai.voiceEnabled, isTrue);
    expect(controller.ai.autoStopVoiceOnSilence, isTrue);
    expect(controller.ai.voiceSilenceDelayMs, 1800);
    expect(controller.ai.longPressSwitchesQuickEntry, isTrue);

    await controller.saveQuickEntryPreferences(
      quickEntryMode: 'ai',
      voiceEnabled: false,
      longPressSwitchesQuickEntry: false,
      autoStopVoiceOnSilence: false,
      voiceSilenceDelayMs: 2500,
    );

    final reloaded = SettingsController(repo, secrets, _StubAIProvider());
    await reloaded.initialize();
    expect(reloaded.ai.isAIQuickEntry, isTrue);
    expect(reloaded.ai.voiceEnabled, isFalse);
    expect(reloaded.ai.autoStopVoiceOnSilence, isFalse);
    expect(reloaded.ai.voiceSilenceDelayMs, 2500);
    expect(reloaded.ai.longPressSwitchesQuickEntry, isFalse);
  });

  test('VoiceActivityTracker resets silence delay when speech resumes and auto-stops after full delay', () {
    final tracker = VoiceActivityTracker(
      silenceDelay: const Duration(milliseconds: 1800),
      minSpeechDuration: const Duration(milliseconds: 200),
      calibrationWindow: const Duration(milliseconds: 300),
    );
    const frame = Duration(milliseconds: 100);

    // 300ms quiet background noise calibration
    for (var i = 0; i < 3; i++) {
      final state = tracker.addFrame(rms: 0.006, frameDuration: frame);
      expect(state.speechDetected, isFalse);
      expect(state.shouldAutoStop, isFalse);
    }

    // 300ms real speech
    late VoiceRecordingState state;
    for (var i = 0; i < 3; i++) {
      state = tracker.addFrame(rms: 0.14, frameDuration: frame);
    }
    expect(state.speechDetected, isTrue);
    expect(state.silenceProgress, 0);

    // 1000ms mid-sentence pause (< 1800ms delay) -> must NOT stop
    for (var i = 0; i < 10; i++) {
      state = tracker.addFrame(rms: 0.005, frameDuration: frame);
    }
    expect(state.isCountingSilence, isTrue);
    expect(state.shouldAutoStop, isFalse);

    // User resumes speaking -> resets silence progress back to 0!
    state = tracker.addFrame(rms: 0.14, frameDuration: frame);
    expect(state.silenceProgress, 0);
    expect(state.shouldAutoStop, isFalse);

    // 1700ms silence -> still waiting
    for (var i = 0; i < 17; i++) {
      state = tracker.addFrame(rms: 0.005, frameDuration: frame);
    }
    expect(state.shouldAutoStop, isFalse);

    // 1800ms silence -> auto-stops!
    state = tracker.addFrame(rms: 0.005, frameDuration: frame);
    expect(state.shouldAutoStop, isTrue);
  });

  test('VoiceActivityTracker ignores loud constant room/fan noise and still auto-stops', () {
    final tracker = VoiceActivityTracker(
      silenceDelay: const Duration(milliseconds: 1200),
      minSpeechDuration: const Duration(milliseconds: 200),
      calibrationWindow: const Duration(milliseconds: 400),
    );
    const frame = Duration(milliseconds: 100);

    // Loud constant fan noise (0.07 RMS) during calibration + 1s waiting
    late VoiceRecordingState state;
    for (var i = 0; i < 14; i++) {
      state = tracker.addFrame(rms: 0.07, frameDuration: frame);
      expect(state.speechDetected, isFalse);
      expect(state.level, 0.0);
    }

    // User speaks clearly above the fan noise (0.24 RMS for 300ms)
    for (var i = 0; i < 3; i++) {
      state = tracker.addFrame(rms: 0.24, frameDuration: frame);
    }
    expect(state.speechDetected, isTrue);
    expect(state.level, greaterThan(0.5));

    // Returns to fan noise (0.07 RMS) for 1200ms -> detects silence and auto-stops!
    for (var i = 0; i < 12; i++) {
      state = tracker.addFrame(rms: 0.07, frameDuration: frame);
    }
    expect(state.shouldAutoStop, isTrue);
  });

  test('HighPassPcmFilter strips DC offset and low-frequency rumble', () {
    final sampleCount = 1600; // 100ms at 16kHz
    final dcAndHum = Uint8List(sampleCount * 2);
    final data = ByteData.sublistView(dcAndHum);
    for (var i = 0; i < sampleCount; i++) {
      // Constant DC offset (0.25) that would otherwise look like loud speech
      data.setInt16(i * 2, (0.25 * 32767).round(), Endian.little);
    }
    final rawRms = computePcm16Rms(dcAndHum);
    final filter = HighPassPcmFilter(cutoffHz: 180, sampleRate: 16000);
    // Warm up filter on first frame, measure second frame
    filter.processRms(dcAndHum);
    final filteredRms = filter.processRms(dcAndHum);

    expect(rawRms, greaterThan(0.20));
    expect(filteredRms, lessThan(0.01));
  });

  test('VoiceActivityTracker times out gracefully when no speech is detected', () {
    final tracker = VoiceActivityTracker(
      noSpeechTimeout: const Duration(seconds: 2),
    );
    VoiceRecordingState state = const VoiceRecordingState();
    for (var i = 0; i < 20; i++) {
      state = tracker.addFrame(
        rms: 0.004,
        frameDuration: const Duration(milliseconds: 100),
      );
    }
    expect(state.speechDetected, isFalse);
    expect(state.noSpeechTimedOut, isTrue);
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
    'voice mode auto-stops on silence delay, trims tail, and confirms draft in one tap',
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
                autoStopVoiceOnSilence: true,
                voiceSilenceDelayMs: 1800,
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
      expect(find.textContaining('Pode falar'), findsOneWidget);

      // Simulate speech detected, then trailing silence countdown
      recorder.emit(const VoiceRecordingState(level: 0.7, speechDetected: true));
      await tester.pump();
      expect(find.textContaining('Ouvindo'), findsOneWidget);

      recorder.emit(
        const VoiceRecordingState(
          level: 0.05,
          speechDetected: true,
          silenceProgress: 0.5,
        ),
      );
      await tester.pump();
      expect(find.textContaining('Pausa detectada'), findsOneWidget);

      // Simulate end of silence delay -> automatic stop + send!
      recorder.emit(
        const VoiceRecordingState(
          level: 0.02,
          speechDetected: true,
          silenceProgress: 1.0,
          shouldAutoStop: true,
        ),
      );
      await tester.pumpAndSettle();

      expect(recorder.lastTrimTrailingSilence, const Duration(milliseconds: 1550));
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
  final _controller = StreamController<VoiceRecordingState>.broadcast();
  Duration? lastTrimTrailingSilence;

  void emit(VoiceRecordingState state) => _controller.add(state);

  @override
  Stream<VoiceRecordingState> get stateStream => _controller.stream;

  @override
  Future<bool> isSupported() async => true;

  @override
  Future<void> start({
    bool autoStopOnSilence = true,
    Duration silenceDelay = const Duration(milliseconds: 1800),
  }) async {}

  @override
  Future<RecordedAudio?> stop({
    Duration trimTrailingSilence = Duration.zero,
  }) async {
    lastTrimTrailingSilence = trimTrailingSilence;
    return RecordedAudio(
      bytes: encodePcm16MonoToWav(Uint8List.fromList(List<int>.filled(64, 1))),
      format: 'wav',
      duration: const Duration(seconds: 2),
    );
  }

  @override
  Future<void> cancel() async {}

  @override
  Future<void> dispose() => _controller.close();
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

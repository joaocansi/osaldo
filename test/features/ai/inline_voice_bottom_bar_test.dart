import 'dart:async';
import 'dart:typed_data';

import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/src/features/ai/inline_voice_capture.dart';
import 'package:osaldo/src/features/finance/widgets/finance_widgets.dart';
import 'package:osaldo/src/features/finance/widgets/navigation.dart';
import 'package:osaldo/src/ui/app_theme.dart';

void main() {
  testWidgets(
    'Option 1 bottom bar: mobile hold listens, release shows in-circle loading',
    (tester) async {
      final recorder = _FakeRecorder();
      final controller = InlineVoiceCaptureController(recorder: recorder);
      final aiCompleter = Completer<AIGatewayResult>();
      AIGatewayResult? received;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: AnimatedBuilder(
            animation: controller,
            builder: (_, _) => Scaffold(
              bottomNavigationBar: SaldoMobileBottomBar(
                selectedPage: 0,
                onSelectPage: (_) {},
                onOpenMore: () {},
                onRegister: () {},
                aiQuickEntry: true,
                voiceEnabled: true,
                holdToRecord: true,
                voiceState: controller.snapshot,
                onVoiceHoldStart: () => controller.startListening(
                  canStart: () => true,
                  onMessage: (_, {openSettings = false}) {},
                  holdGesture: true,
                ),
                onVoiceHoldEnd: () => controller.stopAndProcess(
                  processAudio: (_) => aiCompleter.future,
                  onResult: (result) async => received = result,
                  onMessage: (_, {openSettings = false}) {},
                ),
                onVoiceCancel: controller.cancelListening,
              ),
            ),
          ),
        ),
      );

      // Option 1 renders all 4 tabs around the centered mic circle.
      expect(find.text('Início'), findsOneWidget);
      expect(find.text('Extrato'), findsOneWidget);
      expect(find.text('Agenda'), findsOneWidget);
      expect(find.text('Mais'), findsOneWidget);
      expect(find.byIcon(Icons.mic_none_rounded), findsOneWidget);

      // Hold the center mic button to start listening.
      final center = tester.getCenter(
        find.byKey(const ValueKey('mobile-quick-register-btn')),
      );
      final gesture = await tester.startGesture(center);
      await tester.pump(const Duration(milliseconds: 240));

      expect(recorder.starts, 1);
      expect(controller.isListening, isTrue);
      expect(find.textContaining('Solte para enviar'), findsOneWidget);

      // Release to stop listening and enter processing with in-circle loading.
      await gesture.up();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));

      expect(recorder.stops, 1);
      expect(controller.isProcessing, isTrue);
      expect(
        find.byKey(const ValueKey('mobile-voice-loading')),
        findsOneWidget,
      );

      // Complete AI response and confirm controller returns to idle.
      aiCompleter.complete(const AIGatewayResult('Rascunho pronto.'));
      await tester.pumpAndSettle();

      expect(controller.isIdle, isTrue);
      expect(received?.message, 'Rascunho pronto.');
      expect(find.byKey(const ValueKey('mobile-voice-loading')), findsNothing);

      controller.dispose();
    },
  );

  testWidgets(
    'Option 1 bottom bar on PC: first click listens, second click processes',
    (tester) async {
      final recorder = _FakeRecorder();
      final controller = InlineVoiceCaptureController(recorder: recorder);
      final aiCompleter = Completer<AIGatewayResult>();

      void toggle() {
        if (controller.isListening) {
          controller.stopAndProcess(
            processAudio: (_) => aiCompleter.future,
            onResult: (_) async {},
            onMessage: (_, {openSettings = false}) {},
          );
        } else {
          controller.startListening(
            canStart: () => true,
            onMessage: (_, {openSettings = false}) {},
            holdGesture: false,
          );
        }
      }

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: AnimatedBuilder(
            animation: controller,
            builder: (_, _) => Scaffold(
              bottomNavigationBar: SaldoMobileBottomBar(
                selectedPage: 0,
                onSelectPage: (_) {},
                onOpenMore: () {},
                onRegister: () {},
                aiQuickEntry: true,
                voiceEnabled: true,
                holdToRecord: false,
                voiceState: controller.snapshot,
                onVoiceToggle: toggle,
                onVoiceCancel: controller.cancelListening,
              ),
            ),
          ),
        ),
      );

      final btn = find.byKey(const ValueKey('mobile-quick-register-btn'));

      // First click starts listening.
      await tester.tap(btn);
      await tester.pump(const Duration(milliseconds: 60));
      expect(controller.isListening, isTrue);
      expect(
        find.textContaining('clique novamente para enviar'),
        findsOneWidget,
      );

      // Second click stops listening and shows loading spinner in the circle.
      await tester.tap(btn);
      await tester.pump(const Duration(milliseconds: 60));
      expect(controller.isProcessing, isTrue);
      expect(
        find.byKey(const ValueKey('mobile-voice-loading')),
        findsOneWidget,
      );

      aiCompleter.complete(const AIGatewayResult('Ok'));
      await tester.pumpAndSettle();
      expect(controller.isIdle, isTrue);

      controller.dispose();
    },
  );

  testWidgets(
    'Desktop QuickRegisterSplitButton toggles voice on click and shows loading',
    (tester) async {
      final recorder = _FakeRecorder();
      final controller = InlineVoiceCaptureController(recorder: recorder);
      final aiCompleter = Completer<AIGatewayResult>();

      void toggle() {
        if (controller.isListening) {
          controller.stopAndProcess(
            processAudio: (_) => aiCompleter.future,
            onResult: (_) async {},
            onMessage: (_, {openSettings = false}) {},
          );
        } else {
          controller.startListening(
            canStart: () => true,
            onMessage: (_, {openSettings = false}) {},
            holdGesture: false,
          );
        }
      }

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: AnimatedBuilder(
            animation: controller,
            builder: (_, _) => Scaffold(
              body: Center(
                child: QuickRegisterSplitButton(
                  aiPrimary: true,
                  voiceEnabled: true,
                  onPrimary: () {},
                  onAlternative: () {},
                  voiceState: controller.snapshot,
                  onVoiceToggle: toggle,
                  onVoiceCancel: controller.cancelListening,
                ),
              ),
            ),
          ),
        ),
      );

      final btn = find.byKey(const ValueKey('desktop-quick-register-btn'));
      expect(find.text('Lançar com IA'), findsOneWidget);

      // First click starts listening.
      await tester.tap(btn);
      await tester.pump(const Duration(milliseconds: 60));
      expect(controller.isListening, isTrue);
      expect(find.textContaining('Ouvindo'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('desktop-voice-cancel-btn')),
        findsOneWidget,
      );

      // Second click stops and enters processing with circular loader.
      await tester.tap(btn);
      await tester.pump(const Duration(milliseconds: 60));
      expect(controller.isProcessing, isTrue);
      expect(
        find.byKey(const ValueKey('desktop-voice-loading')),
        findsOneWidget,
      );

      aiCompleter.complete(const AIGatewayResult('Pronto'));
      await tester.pumpAndSettle();
      expect(controller.isIdle, isTrue);

      controller.dispose();
    },
  );
}

class _FakeRecorder implements VoiceRecorder {
  final _levels = StreamController<double>.broadcast();
  int starts = 0;
  int stops = 0;
  int cancels = 0;

  @override
  Stream<double> get levelStream => _levels.stream;

  @override
  Future<bool> isSupported() async => true;

  @override
  Future<void> start() async {
    starts++;
    _levels.add(0.6);
  }

  @override
  Future<RecordedAudio?> stop() async {
    stops++;
    return RecordedAudio(
      bytes: encodePcm16MonoToWav(Uint8List(8000)),
      format: 'wav',
      duration: const Duration(seconds: 2),
    );
  }

  @override
  Future<void> cancel() async {
    cancels++;
  }

  @override
  Future<void> dispose() => _levels.close();
}

import 'package:core/core.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/src/platform/platform_voice_recorder.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const methodChannel = MethodChannel('com.joaocansi.osaldo/voice_recorder');
  const levelChannel = EventChannel(
    'com.joaocansi.osaldo/voice_recorder_levels',
  );

  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(methodChannel, null);
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockStreamHandler(levelChannel, null);
  });

  test('AndroidVoiceRecorder encodes captured PCM into a valid WAV', () async {
    final calls = <String>[];
    final pcmSamples = Uint8List(16000); // 0.5s at 16kHz 16-bit mono
    for (var i = 0; i < pcmSamples.length; i += 2) {
      pcmSamples[i] = 0x20;
      pcmSamples[i + 1] = 0x05;
    }

    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(methodChannel, (call) async {
          calls.add(call.method);
          return switch (call.method) {
            'isSupported' => true,
            'start' => null,
            'stop' => pcmSamples,
            'cancel' => null,
            _ => null,
          };
        });
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockStreamHandler(
          levelChannel,
          MockStreamHandler.inline(
            onListen: (_, sink) {
              sink.success(0.42);
            },
          ),
        );

    final recorder = AndroidVoiceRecorder(
      methodChannel: methodChannel,
      levelChannel: levelChannel,
    );
    expect(await recorder.isSupported(), isTrue);

    final levels = <double>[];
    final sub = recorder.levelStream.listen(levels.add);
    await recorder.start();
    await Future<void>.delayed(Duration.zero);
    final audio = await recorder.stop();
    await sub.cancel();
    await recorder.dispose();

    expect(calls, containsAllInOrder(['isSupported', 'start', 'stop']));
    expect(levels, contains(closeTo(0.42, 0.001)));
    expect(audio, isNotNull);
    expect(audio!.format, 'wav');
    expect(String.fromCharCodes(audio.bytes.sublist(0, 4)), 'RIFF');
    expect(String.fromCharCodes(audio.bytes.sublist(8, 12)), 'WAVE');
    expect(audio.bytes.length, 44 + pcmSamples.length);
  });

  test(
    'AndroidVoiceRecorder maps permission retry and denial cleanly',
    () async {
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockStreamHandler(
            levelChannel,
            MockStreamHandler.inline(onListen: (_, _) {}),
          );

      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(methodChannel, (call) async {
            if (call.method == 'start') {
              throw PlatformException(
                code: 'PERMISSION_GRANTED_RETRY',
                message: 'Microfone liberado! Segure novamente para falar.',
              );
            }
            return null;
          });

      final recorder = AndroidVoiceRecorder(
        methodChannel: methodChannel,
        levelChannel: levelChannel,
      );
      await expectLater(
        recorder.start(),
        throwsA(isA<VoicePermissionJustGrantedException>()),
      );

      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(methodChannel, (call) async {
            if (call.method == 'start') {
              throw PlatformException(
                code: 'PERMISSION_DENIED',
                message: 'Permita o acesso ao microfone.',
              );
            }
            return null;
          });

      await expectLater(
        recorder.start(),
        throwsA(
          isA<VoiceRecorderException>().having(
            (e) => e.message,
            'message',
            contains('microfone'),
          ),
        ),
      );
      await recorder.dispose();
    },
  );

  test('AndroidVoiceRecorder rejects recordings shorter than 0.25s', () async {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockStreamHandler(
          levelChannel,
          MockStreamHandler.inline(onListen: (_, _) {}),
        );
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(methodChannel, (call) async {
          if (call.method == 'stop') return Uint8List(1000);
          return null;
        });

    final recorder = AndroidVoiceRecorder(
      methodChannel: methodChannel,
      levelChannel: levelChannel,
    );
    await recorder.start();
    await expectLater(
      recorder.stop(),
      throwsA(
        isA<VoiceRecorderException>().having(
          (e) => e.message,
          'message',
          contains('muito curta'),
        ),
      ),
    );
    await recorder.dispose();
  });
}

import 'dart:async';

import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../data/voice_recorder_service.dart';
import '../domain/ai_models.dart';

Future<void> showVoiceAssistantDialog({
  required BuildContext context,
  required AppController controller,
  required VoidCallback onOpenAiSettings,
}) async {
  await showDialog<void>(
    context: context,
    barrierDismissible: true,
    builder: (ctx) => Dialog(
      backgroundColor: OsaldoColors.beige50,
      insetPadding: const EdgeInsets.all(20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640, maxHeight: 740),
        child: _VoiceAssistantBody(
          controller: controller,
          onOpenAiSettings: () {
            Navigator.of(ctx).pop();
            onOpenAiSettings();
          },
        ),
      ),
    ),
  );
}

class _VoiceAssistantBody extends StatefulWidget {
  const _VoiceAssistantBody({
    required this.controller,
    required this.onOpenAiSettings,
  });

  final AppController controller;
  final VoidCallback onOpenAiSettings;

  @override
  State<_VoiceAssistantBody> createState() => _VoiceAssistantBodyState();
}

class _VoiceAssistantBodyState extends State<_VoiceAssistantBody> {
  final VoiceRecorderService _recorder = VoiceRecorderService();
  final TextEditingController _textCtrl = TextEditingController();

  bool _recording = false;
  bool _processing = false;
  int _elapsedSeconds = 0;
  Timer? _timer;

  String? _error;
  AiCommandResult? _lastResult;
  final List<ExecutedActionRecord> _executedHistory = <ExecutedActionRecord>[];

  @override
  void dispose() {
    _timer?.cancel();
    _recorder.dispose();
    _textCtrl.dispose();
    super.dispose();
  }

  String _formatElapsed(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  Future<void> _toggleRecording() async {
    if (_processing) return;

    if (!_recording) {
      setState(() {
        _error = null;
      });
      try {
        await _recorder.startRecording();
        setState(() {
          _recording = true;
          _elapsedSeconds = 0;
        });
        _timer?.cancel();
        _timer = Timer.periodic(const Duration(seconds: 1), (_) {
          if (mounted) {
            setState(() => _elapsedSeconds += 1);
          }
        });
      } catch (e) {
        setState(() => _error = e.toString());
      }
      return;
    }

    _timer?.cancel();
    setState(() {
      _recording = false;
      _processing = true;
      _error = null;
    });

    try {
      final recorded = await _recorder.stopRecording();
      final result = await widget.controller.runVoiceOrTextCommand(
        audioBytes: recorded.bytes,
      );
      if (mounted) {
        setState(() {
          _lastResult = result;
          _executedHistory.insertAll(0, result.executedRecords);
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString());
      }
    } finally {
      if (mounted) {
        setState(() => _processing = false);
      }
    }
  }

  Future<void> _sendTextCommand([String? presetText]) async {
    final text = (presetText ?? _textCtrl.text).trim();
    if (text.isEmpty || _processing) return;

    setState(() {
      _processing = true;
      _error = null;
    });
    try {
      final result = await widget.controller.runVoiceOrTextCommand(textInput: text);
      if (mounted) {
        _textCtrl.clear();
        setState(() {
          _lastResult = result;
          _executedHistory.insertAll(0, result.executedRecords);
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString());
      }
    } finally {
      if (mounted) {
        setState(() => _processing = false);
      }
    }
  }

  Future<void> _confirmDraft() async {
    final draft = _lastResult;
    if (draft == null || draft.wasExecuted || _processing) return;
    setState(() {
      _processing = true;
      _error = null;
    });
    try {
      final executed = await widget.controller.confirmPlannedCommand(draft);
      if (mounted) {
        setState(() {
          _lastResult = executed;
          _executedHistory.insertAll(0, executed.executedRecords);
        });
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _processing = false);
    }
  }

  Future<void> _undoRecord(int index) async {
    final rec = _executedHistory[index];
    if (rec.undone) return;
    try {
      await widget.controller.undoAiAction(rec);
      if (mounted) {
        setState(() {
          _executedHistory[index] = rec.copyWith(undone: true);
        });
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    final aiConfig = widget.controller.aiConfig;

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            children: <Widget>[
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: OsaldoColors.green800,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.mic, color: OsaldoColors.white),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Assistente de Voz com IA',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    Text(
                      aiConfig.isReady
                          ? '${aiConfig.preset.label} · ${aiConfig.model}'
                          : 'Configure sua API Key para ativar a IA',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close),
                tooltip: 'Fechar',
              ),
            ],
          ),
          const SizedBox(height: 16),
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  if (!aiConfig.isReady)
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: OsaldoColors.warningBg,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE6CD9E)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          const Text(
                            'API Key do OpenRouter ainda não configurada',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: OsaldoColors.warning,
                              fontSize: 16,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Você tem liberdade total para usar sua própria chave do OpenRouter (ou OpenAI / endpoint compatível) e escolher o modelo que preferir.',
                          ),
                          const SizedBox(height: 12),
                          FilledButton.icon(
                            onPressed: widget.onOpenAiSettings,
                            icon: const Icon(Icons.settings),
                            label: const Text('Configurar IA agora'),
                          ),
                        ],
                      ),
                    )
                  else ...<Widget>[
                    // Botão Principal de Microfone
                    Card(
                      color: _recording ? OsaldoColors.expenseBg : OsaldoColors.white,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
                        child: Column(
                          children: <Widget>[
                            InkWell(
                              onTap: _processing ? null : _toggleRecording,
                              borderRadius: BorderRadius.circular(48),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 200),
                                width: 88,
                                height: 88,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: _recording
                                      ? OsaldoColors.expense
                                      : OsaldoColors.green800,
                                  boxShadow: <BoxShadow>[
                                    BoxShadow(
                                      color: (_recording
                                              ? OsaldoColors.expense
                                              : OsaldoColors.green800)
                                          .withValues(alpha: 0.25),
                                      blurRadius: _recording ? 22 : 12,
                                      spreadRadius: _recording ? 4 : 0,
                                    ),
                                  ],
                                ),
                                child: _processing
                                    ? const Padding(
                                        padding: EdgeInsets.all(24),
                                        child: CircularProgressIndicator(
                                          color: OsaldoColors.white,
                                          strokeWidth: 3.5,
                                        ),
                                      )
                                    : Icon(
                                        _recording ? Icons.stop_rounded : Icons.mic_rounded,
                                        size: 42,
                                        color: OsaldoColors.white,
                                      ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            Text(
                              _processing
                                  ? 'Ouvindo e executando sua instrução...'
                                  : _recording
                                      ? 'Gravando (${_formatElapsed(_elapsedSeconds)}) — toque para parar e executar'
                                      : 'Toque no microfone e fale naturalmente',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: _recording
                                    ? OsaldoColors.expense
                                    : OsaldoColors.green900,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              aiConfig.autoExecute
                                  ? 'Execução automática ligada (com opção de desfazer)'
                                  : 'Modo revisão: você confirma antes de salvar',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Alternativa por Texto
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: TextField(
                            controller: _textCtrl,
                            enabled: !_processing && !_recording,
                            decoration: const InputDecoration(
                              hintText: 'Ou digite: "Gastei 45 reais no almoço no cartão"',
                            ),
                            onSubmitted: (_) => _sendTextCommand(),
                          ),
                        ),
                        const SizedBox(width: 10),
                        FilledButton.icon(
                          onPressed: (_processing || _recording) ? null : () => _sendTextCommand(),
                          icon: const Icon(Icons.send_rounded, size: 18),
                          label: const Text('Enviar'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),

                    // Chips de exemplos rápidos
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: <String>[
                        'Gastei 48,50 no almoço hoje',
                        'Recebi 1200 de PIX na conta',
                        'Crie um cartão Nubank limite 5000',
                      ]
                          .map(
                            (example) => ActionChip(
                              backgroundColor: OsaldoColors.beige100,
                              label: Text(example, style: const TextStyle(fontSize: 13.5)),
                              onPressed: (_processing || _recording)
                                  ? null
                                  : () => _sendTextCommand(example),
                            ),
                          )
                          .toList(),
                    ),
                  ],

                  if (_error != null) ...<Widget>[
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: OsaldoColors.expenseBg,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _error!,
                        style: const TextStyle(color: OsaldoColors.expense, fontSize: 15),
                      ),
                    ),
                  ],

                  if (_lastResult != null) ...<Widget>[
                    const SizedBox(height: 16),
                    Card(
                      color: OsaldoColors.green50,
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            if (_lastResult!.transcript.isNotEmpty) ...<Widget>[
                              const Text(
                                'O que a IA entendeu:',
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: OsaldoColors.green900,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '"${_lastResult!.transcript}"',
                                style: const TextStyle(fontStyle: FontStyle.italic, fontSize: 15),
                              ),
                              const SizedBox(height: 10),
                            ],
                            Text(
                              _lastResult!.summary,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                color: OsaldoColors.ink,
                              ),
                            ),
                            ..._lastResult!.plannedActions
                                .where((a) => a.type == AiActionType.clarify)
                                .map(
                                  (a) => Padding(
                                    padding: const EdgeInsets.only(top: 8),
                                    child: Text(
                                      a.clarificationQuestion ?? '',
                                      style: const TextStyle(
                                        color: OsaldoColors.warning,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ),
                            if (!_lastResult!.wasExecuted &&
                                !_lastResult!.needsClarification) ...<Widget>[
                              const SizedBox(height: 12),
                              ..._lastResult!.plannedActions.map(
                                (a) => Padding(
                                  padding: const EdgeInsets.only(bottom: 4),
                                  child: Text('• ${a.title}'),
                                ),
                              ),
                              const SizedBox(height: 10),
                              FilledButton.icon(
                                onPressed: _processing ? null : _confirmDraft,
                                icon: const Icon(Icons.check),
                                label: const Text('Confirmar e executar'),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],

                  if (_executedHistory.isNotEmpty) ...<Widget>[
                    const SizedBox(height: 16),
                    const Text(
                      'Executado nesta sessão',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: OsaldoColors.green900,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 8),
                    ...List<Widget>.generate(_executedHistory.length, (i) {
                      final rec = _executedHistory[i];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          leading: Icon(
                            rec.undone ? Icons.undo : Icons.check_circle,
                            color: rec.undone ? OsaldoColors.muted : OsaldoColors.income,
                          ),
                          title: Text(
                            rec.summary,
                            style: TextStyle(
                              decoration: rec.undone ? TextDecoration.lineThrough : null,
                              color: rec.undone ? OsaldoColors.muted : OsaldoColors.ink,
                            ),
                          ),
                          trailing: rec.undone
                              ? const Text('Desfeito', style: TextStyle(color: OsaldoColors.muted))
                              : TextButton.icon(
                                  onPressed: () => _undoRecord(i),
                                  icon: const Icon(Icons.undo, size: 18),
                                  label: const Text('Desfazer'),
                                ),
                        ),
                      );
                    }),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

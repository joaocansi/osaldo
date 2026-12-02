import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../../../core/format/formatters.dart';
import '../../ai/domain/ai_models.dart';

class SettingsPage extends StatefulWidget {
  const SettingsPage({super.key, required this.controller});

  final AppController controller;

  @override
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> {
  // IA
  late AiProviderPreset _preset;
  late TextEditingController _baseUrlCtrl;
  late TextEditingController _modelCtrl;
  final TextEditingController _apiKeyCtrl = TextEditingController();
  late bool _autoExecute;
  bool _savingAi = false;
  bool _testingAi = false;

  // Drive
  late TextEditingController _driveClientIdCtrl;
  final TextEditingController _driveClientSecretCtrl = TextEditingController();
  final TextEditingController _drivePassphraseCtrl = TextEditingController();
  bool _savingDrive = false;
  bool _connectingDrive = false;
  bool _syncingDrive = false;

  @override
  void initState() {
    super.initState();
    final ai = widget.controller.aiConfig;
    _preset = ai.preset;
    _baseUrlCtrl = TextEditingController(text: ai.baseUrl);
    _modelCtrl = TextEditingController(text: ai.model);
    _autoExecute = ai.autoExecute;

    final drive = widget.controller.driveConfig;
    _driveClientIdCtrl = TextEditingController(text: drive.clientId);
  }

  @override
  void dispose() {
    _baseUrlCtrl.dispose();
    _modelCtrl.dispose();
    _apiKeyCtrl.dispose();
    _driveClientIdCtrl.dispose();
    _driveClientSecretCtrl.dispose();
    _drivePassphraseCtrl.dispose();
    super.dispose();
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: isError ? OsaldoColors.expense : OsaldoColors.green900,
        content: Text(message),
      ),
    );
  }

  Future<void> _saveAi() async {
    setState(() => _savingAi = true);
    try {
      await widget.controller.saveAiSettings(
        preset: _preset,
        baseUrl: _baseUrlCtrl.text,
        model: _modelCtrl.text,
        autoExecute: _autoExecute,
        apiKey: _apiKeyCtrl.text.trim().isEmpty ? null : _apiKeyCtrl.text,
      );
      _apiKeyCtrl.clear();
      _showSnack('Configurações de Inteligência Artificial salvas com segurança.');
    } catch (e) {
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _savingAi = false);
    }
  }

  Future<void> _testAi() async {
    setState(() => _testingAi = true);
    try {
      final msg = await widget.controller.testAiConnection(
        baseUrl: _baseUrlCtrl.text,
        model: _modelCtrl.text,
        apiKeyOverride: _apiKeyCtrl.text,
      );
      _showSnack(msg);
    } catch (e) {
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _testingAi = false);
    }
  }

  Future<void> _saveDrive() async {
    setState(() => _savingDrive = true);
    try {
      await widget.controller.saveDriveSettings(
        clientId: _driveClientIdCtrl.text,
        clientSecret: _driveClientSecretCtrl.text,
        passphrase: _drivePassphraseCtrl.text,
      );
      _driveClientSecretCtrl.clear();
      _drivePassphraseCtrl.clear();
      _showSnack('Configurações do Google Drive salvas com segurança.');
    } catch (e) {
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _savingDrive = false);
    }
  }

  Future<void> _connectDrive() async {
    setState(() => _connectingDrive = true);
    try {
      if (_driveClientIdCtrl.text.trim().isNotEmpty) {
        await widget.controller.saveDriveSettings(
          clientId: _driveClientIdCtrl.text,
          clientSecret: _driveClientSecretCtrl.text,
          passphrase: _drivePassphraseCtrl.text,
        );
        _driveClientSecretCtrl.clear();
        _drivePassphraseCtrl.clear();
      }
      await widget.controller.connectGoogleDrive();
      _showSnack('Conta do Google Drive conectada com sucesso!');
    } catch (e) {
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _connectingDrive = false);
    }
  }

  Future<void> _syncDrive() async {
    setState(() => _syncingDrive = true);
    try {
      final report = await widget.controller.syncGoogleDriveNow();
      _showSnack(
        report.downloadedRemote
            ? 'Sincronizado! Mesclados: ${report.accountsMerged} conta(s), ${report.cardsMerged} cartão(ões), ${report.transactionsMerged} transação(ões).'
            : 'Primeiro backup criptografado enviado para o Google Drive!',
      );
    } catch (e) {
      _showSnack(e.toString(), isError: true);
    } finally {
      if (mounted) setState(() => _syncingDrive = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final ai = widget.controller.aiConfig;
    final drive = widget.controller.driveConfig;

    return ListView(
      padding: const EdgeInsets.all(24),
      children: <Widget>[
        // ==================== SEÇÃO 1: INTELIGÊNCIA ARTIFICIAL ====================
        Card(
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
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
                      child: const Icon(Icons.mic_rounded, color: OsaldoColors.white),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            'Inteligência Artificial (Voz e Comandos)',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const Text(
                            'Use OpenRouter, OpenAI ou qualquer endpoint OpenAI-compatible com sua própria API Key.',
                            style: TextStyle(color: OsaldoColors.muted, fontSize: 14),
                          ),
                        ],
                      ),
                    ),
                    Chip(
                      backgroundColor:
                          ai.isReady ? OsaldoColors.incomeBg : OsaldoColors.warningBg,
                      label: Text(
                        ai.isReady ? 'Pronta' : 'Sem API Key',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: ai.isReady ? OsaldoColors.income : OsaldoColors.warning,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                DropdownButtonFormField<AiProviderPreset>(
                  initialValue: _preset,
                  decoration: const InputDecoration(labelText: 'Provedor de IA'),
                  items: AiProviderPreset.values
                      .map((p) => DropdownMenuItem(value: p, child: Text(p.label)))
                      .toList(),
                  onChanged: (next) {
                    if (next == null) return;
                    setState(() {
                      _preset = next;
                      _baseUrlCtrl.text = next.defaultBaseUrl;
                      _modelCtrl.text = next.defaultModel;
                    });
                  },
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _baseUrlCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Base URL da API',
                    hintText: 'https://openrouter.ai/api/v1',
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _modelCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Modelo (recomendado modelo multimodal com suporte a áudio)',
                    hintText: 'google/gemini-2.5-flash',
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: _preset.suggestedModels
                      .map(
                        (m) => ActionChip(
                          backgroundColor: OsaldoColors.beige100,
                          label: Text(m, style: const TextStyle(fontSize: 13.5)),
                          onPressed: () => setState(() => _modelCtrl.text = m),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _apiKeyCtrl,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: ai.hasApiKey
                        ? 'API Key (já salva com segurança — digite apenas para trocar)'
                        : 'Sua API Key (salva no armazenamento seguro do sistema)',
                    hintText: 'sk-or-v1-...',
                  ),
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  value: _autoExecute,
                  activeThumbColor: OsaldoColors.green800,
                  title: const Text(
                    'Executar comandos de voz automaticamente',
                    style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5),
                  ),
                  subtitle: const Text(
                    'Ligado: a IA ouve, registra imediatamente e mostra botão "Desfazer". Desligado: mostra prévia para você confirmar.',
                  ),
                  onChanged: (v) => setState(() => _autoExecute = v),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 12,
                  runSpacing: 10,
                  children: <Widget>[
                    FilledButton.icon(
                      onPressed: _savingAi ? null : _saveAi,
                      icon: const Icon(Icons.save_outlined),
                      label: Text(_savingAi ? 'Salvando...' : 'Salvar configurações de IA'),
                    ),
                    OutlinedButton.icon(
                      onPressed: _testingAi ? null : _testAi,
                      icon: const Icon(Icons.bolt),
                      label: Text(_testingAi ? 'Testando...' : 'Testar conexão'),
                    ),
                    if (ai.hasApiKey)
                      TextButton.icon(
                        onPressed: () async {
                          await widget.controller.saveAiSettings(
                            preset: _preset,
                            baseUrl: _baseUrlCtrl.text,
                            model: _modelCtrl.text,
                            autoExecute: _autoExecute,
                            clearApiKey: true,
                          );
                          _showSnack('API Key removida.');
                        },
                        icon: const Icon(Icons.delete_outline, color: OsaldoColors.expense),
                        label: const Text(
                          'Remover chave',
                          style: TextStyle(color: OsaldoColors.expense),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 22),

        // ==================== SEÇÃO 2: GOOGLE DRIVE SYNC ====================
        Card(
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: OsaldoColors.beige100,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: OsaldoColors.beige300),
                      ),
                      child: const Icon(Icons.cloud_sync_outlined, color: OsaldoColors.green800),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            'Sincronização Criptografada (Google Drive)',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const Text(
                            'Opcional · Salva na pasta privada appDataFolder com criptografia AES-256-GCM.',
                            style: TextStyle(color: OsaldoColors.muted, fontSize: 14),
                          ),
                        ],
                      ),
                    ),
                    Chip(
                      backgroundColor:
                          drive.isConnected ? OsaldoColors.incomeBg : OsaldoColors.gray100,
                      label: Text(
                        drive.isConnected ? 'Conectado' : 'Desconectado',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: drive.isConnected ? OsaldoColors.income : OsaldoColors.muted,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                if (drive.isConnected)
                  Container(
                    padding: const EdgeInsets.all(14),
                    margin: const EdgeInsets.only(bottom: 14),
                    decoration: BoxDecoration(
                      color: OsaldoColors.green50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: OsaldoColors.green200),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          'Conta conectada: ${drive.accountEmail ?? 'Google Drive autorizado'}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            color: OsaldoColors.green900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Última sincronização: ${formatDateTimeShort(drive.lastSyncedAt)}',
                          style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                        ),
                      ],
                    ),
                  ),
                TextField(
                  controller: _driveClientIdCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Google OAuth Client ID (tipo Aplicativo para computador)',
                    hintText: '1234567890-xxxx.apps.googleusercontent.com',
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _driveClientSecretCtrl,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: drive.hasClientSecret
                        ? 'Google OAuth Client Secret (já salvo — digite para substituir)'
                        : 'Google OAuth Client Secret (se exigido pela credencial Desktop)',
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _drivePassphraseCtrl,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: drive.hasPassphrase
                        ? 'Senha de criptografia (já configurada — digite para alterar)'
                        : 'Senha de criptografia (mín. 8 caracteres — use a mesma em outros dispositivos)',
                  ),
                ),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 12,
                  runSpacing: 10,
                  children: <Widget>[
                    OutlinedButton.icon(
                      onPressed: _savingDrive ? null : _saveDrive,
                      icon: const Icon(Icons.save_outlined),
                      label: Text(_savingDrive ? 'Salvando...' : 'Salvar configurações'),
                    ),
                    if (!drive.isConnected)
                      FilledButton.icon(
                        onPressed: _connectingDrive ? null : _connectDrive,
                        icon: const Icon(Icons.login),
                        label: Text(
                          _connectingDrive ? 'Aguardando navegador...' : 'Conectar Google Drive',
                        ),
                      )
                    else ...<Widget>[
                      FilledButton.icon(
                        onPressed: _syncingDrive ? null : _syncDrive,
                        icon: const Icon(Icons.sync),
                        label: Text(_syncingDrive ? 'Sincronizando...' : 'Sincronizar agora'),
                      ),
                      TextButton.icon(
                        onPressed: () async {
                          await widget.controller.disconnectGoogleDrive();
                          _showSnack('Google Drive desconectado.');
                        },
                        icon: const Icon(Icons.link_off, color: OsaldoColors.expense),
                        label: const Text(
                          'Desconectar',
                          style: TextStyle(color: OsaldoColors.expense),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: OsaldoColors.beige100,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text(
                    'Como configurar seu próprio Google Drive:\n'
                    '1. Ative a "Google Drive API" em console.cloud.google.com.\n'
                    '2. Crie uma credencial OAuth 2.0 do tipo "Aplicativo para computador" (Desktop).\n'
                    '3. Cole o Client ID (e Client Secret, se houver) acima, defina sua senha de criptografia e clique em "Conectar Google Drive".\n'
                    '4. Nos seus outros dispositivos (Linux, Windows ou Android), use a mesma conta Google e a mesma senha de criptografia para sincronizar.',
                    style: TextStyle(color: OsaldoColors.muted, fontSize: 14, height: 1.5),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

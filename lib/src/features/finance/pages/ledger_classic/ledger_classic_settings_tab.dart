import 'package:core/core.dart';
import 'package:flutter/material.dart';

import 'classic_palette.dart';
import 'ledger_classic_dialogs.dart';

/// Ledger Classic replacement for SettingsPage (Configurações).
class LedgerClassicSettingsTab extends StatefulWidget {
  const LedgerClassicSettingsTab({
    super.key,
    required this.controller,
    required this.sync,
    required this.dark,
    required this.onTheme,
    required this.onFactoryReset,
  });

  final SettingsController controller;
  final DriveSyncController sync;
  final bool dark;
  final VoidCallback onTheme;
  final Future<void> Function() onFactoryReset;

  @override
  State<LedgerClassicSettingsTab> createState() =>
      _LedgerClassicSettingsTabState();
}

class _LedgerClassicSettingsTabState extends State<LedgerClassicSettingsTab> {
  late final TextEditingController _name;
  late final TextEditingController _endpoint;
  late final TextEditingController _model;
  final _apiKey = TextEditingController();
  late String _provider;
  bool _busyDrive = false;
  bool _busyReset = false;

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: widget.controller.displayName ?? '');
    _provider = widget.controller.ai.provider;
    _endpoint = TextEditingController(text: widget.controller.ai.endpoint);
    _model = TextEditingController(text: widget.controller.ai.model);
  }

  @override
  void dispose() {
    _name.dispose();
    _endpoint.dispose();
    _model.dispose();
    _apiKey.dispose();
    super.dispose();
  }

  void _toast(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(msg), behavior: SnackBarBehavior.floating));
  }

  Future<void> _saveName() async {
    try {
      await widget.controller.saveDisplayName(_name.text);
      _toast('Nome atualizado.');
    } on FormatException catch (e) {
      _toast(e.message);
    }
  }

  Future<void> _saveAI({bool test = false}) async {
    try {
      await widget.controller.saveAI(
        widget.controller.ai.copyWith(
          provider: _provider,
          endpoint: _endpoint.text.trim(),
          model: _model.text.trim(),
        ),
        apiKey: _apiKey.text,
      );
      widget.sync.markLocalChange();
      _apiKey.clear();
      if (test) await widget.controller.testAIConnection();
      if (mounted) setState(() {});
      _toast(widget.controller.aiStatus ?? 'Configuração de IA salva.');
    } on FormatException catch (e) {
      _toast(e.message);
    }
  }

  Future<void> _connectDrive() async {
    if (_busyDrive) return;
    final pass = await showLedgerPromptDialog(
      context,
      title: 'Senha da sincronização (Google Drive)',
      hint: 'Mínimo 8 caracteres para criptografia ponta a ponta',
      obscure: true,
    );
    if (pass == null || pass.trim().length < 8 || !mounted) return;
    setState(() => _busyDrive = true);
    try {
      try {
        await widget.sync.connect(pass.trim());
      } on AccountChangeConfirmationRequired catch (change) {
        if (!mounted) return;
        final ok = await showLedgerConfirmDialog(
          context,
          title: 'Trocar conta do Google Drive?',
          message:
              'A conta conectada mudará de ${change.previous} para ${change.next}. Deseja continuar?',
          confirmLabel: 'Trocar conta',
        );
        if (ok && mounted) {
          await widget.sync.connect(pass.trim(), allowAccountChange: true);
        }
      }
      _toast('Google Drive conectado.');
    } catch (_) {
      _toast(widget.sync.errorMessage ?? 'Não foi possível conectar ao Drive.');
    } finally {
      if (mounted) setState(() => _busyDrive = false);
    }
  }

  Future<void> _confirmReset() async {
    final ok = await showLedgerConfirmDialog(
      context,
      title: 'Apagar todos os dados locais?',
      message:
          'Todas as contas, lançamentos, orçamentos e chaves serão removidos deste dispositivo. Esta ação não pode ser desfeita.',
      confirmLabel: 'Apagar tudo',
      danger: true,
    );
    if (!ok || !mounted) return;
    setState(() => _busyReset = true);
    try {
      await widget.onFactoryReset();
    } finally {
      if (mounted) setState(() => _busyReset = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final app = widget.controller.appearance;
    final ai = widget.controller.ai;
    final sync = widget.sync;

    return Container(
      color: c.bg,
      child: Column(
        children: [
          LedgerBar(
            children: [
              Text(
                'CONFIGURAÇÕES DO SISTEMA',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: c.ink),
              ),
              const Spacer(),
              Text(
                'Armazenamento local SQLite · Privacidade total',
                style: TextStyle(fontSize: 11, color: c.muted),
              ),
            ],
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(12),
              child: Column(
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Left column: Profile + Appearance
                      Expanded(
                        child: Column(
                          children: [
                            LedgerPanel(
                              title: 'APARÊNCIA & INTERFACE',
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    _rowSetting(
                                      c,
                                      'Tema de cores',
                                      'Alterna entre esquema Claro e Escuro.',
                                      LedgerButton(
                                        label: widget.dark ? 'Escuro → Claro' : 'Claro → Escuro',
                                        onTap: widget.onTheme,
                                      ),
                                    ),
                                    Divider(color: c.grid, height: 18),
                                    _rowSetting(
                                      c,
                                      'Interface Desktop',
                                      'Ledger Classic (tabelas contábeis) ou Moderna.',
                                      Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          LedgerButton(
                                            label: 'Classic',
                                            primary: app.isDesktopClassic,
                                            onTap: () => widget.controller.saveAppearance(
                                              desktopUiStyle: 'classic',
                                            ),
                                          ),
                                          const SizedBox(width: 4),
                                          LedgerButton(
                                            label: 'Moderna',
                                            primary: !app.isDesktopClassic,
                                            onTap: () => widget.controller.saveAppearance(
                                              desktopUiStyle: 'modern',
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Divider(color: c.grid, height: 18),
                                    _rowSetting(
                                      c,
                                      'Interface Mobile',
                                      'Permite escolher Classic ou Moderna no celular.',
                                      Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          LedgerButton(
                                            label: 'Classic',
                                            primary: app.isMobileClassic,
                                            onTap: () => widget.controller.saveAppearance(
                                              mobileUiStyle: 'classic',
                                            ),
                                          ),
                                          const SizedBox(width: 4),
                                          LedgerButton(
                                            label: 'Moderna',
                                            primary: !app.isMobileClassic,
                                            onTap: () => widget.controller.saveAppearance(
                                              mobileUiStyle: 'modern',
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            LedgerPanel(
                              title: 'PERFIL LOCAL',
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: TextField(
                                        controller: _name,
                                        style: TextStyle(fontSize: 12.5, color: c.ink),
                                        decoration: const InputDecoration(
                                          labelText: 'Nome de exibição',
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    LedgerButton(
                                      label: 'Salvar',
                                      primary: true,
                                      onTap: _saveName,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            LedgerPanel(
                              title: 'SINCRONIZAÇÃO CRIPTOGRAFADA (GOOGLE DRIVE)',
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      sync.settings.enabled
                                          ? 'Conectado: ${sync.settings.accountEmail ?? 'Google Drive'} · Status: ${sync.status.name}'
                                          : 'Desconectado — dados permanecem apenas neste dispositivo.',
                                      style: TextStyle(fontSize: 12, color: c.ink),
                                    ),
                                    if (sync.errorMessage != null) ...[
                                      const SizedBox(height: 4),
                                      Text(
                                        sync.errorMessage!,
                                        style: TextStyle(fontSize: 11.5, color: c.red),
                                      ),
                                    ],
                                    const SizedBox(height: 10),
                                    Wrap(
                                      spacing: 6,
                                      runSpacing: 6,
                                      children: [
                                        if (!sync.settings.enabled)
                                          LedgerButton(
                                            label: _busyDrive ? 'Conectando...' : 'Conectar Drive',
                                            primary: true,
                                            onTap: _busyDrive ? null : _connectDrive,
                                          )
                                        else ...[
                                          LedgerButton(
                                            label: 'Sincronizar agora',
                                            primary: true,
                                            onTap: () => sync.syncNow(),
                                          ),
                                          LedgerButton(
                                            label: 'Desconectar',
                                            onTap: () => sync.disconnect(),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 10),
                      // Right column: AI + Danger Zone
                      Expanded(
                        child: Column(
                          children: [
                            LedgerPanel(
                              title: 'PROVEDOR DE CONSULTAS / IA',
                              trailing: Text(
                                widget.controller.hasAIKey
                                    ? 'Chave configurada'
                                    : 'Sem chave',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: widget.controller.hasAIKey ? c.green : c.muted,
                                ),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        for (final p in const [
                                          ('openai', 'OpenAI'),
                                          ('openrouter', 'OpenRouter'),
                                          ('custom', 'Custom'),
                                        ])
                                          Padding(
                                            padding: const EdgeInsets.only(right: 4),
                                            child: LedgerButton(
                                              label: p.$2,
                                              primary: _provider == p.$1,
                                              onTap: () {
                                                setState(() {
                                                  _provider = p.$1;
                                                  if (p.$1 == 'openai') {
                                                    _endpoint.text = 'https://api.openai.com/v1';
                                                    _model.text = 'gpt-4.1-mini';
                                                  } else if (p.$1 == 'openrouter') {
                                                    _endpoint.text = 'https://openrouter.ai/api/v1';
                                                  }
                                                });
                                              },
                                            ),
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 10),
                                    TextField(
                                      controller: _endpoint,
                                      style: TextStyle(fontSize: 12.5, color: c.ink),
                                      decoration: const InputDecoration(labelText: 'Endpoint'),
                                    ),
                                    const SizedBox(height: 8),
                                    TextField(
                                      controller: _model,
                                      style: TextStyle(fontSize: 12.5, color: c.ink),
                                      decoration: const InputDecoration(labelText: 'Modelo'),
                                    ),
                                    const SizedBox(height: 8),
                                    TextField(
                                      controller: _apiKey,
                                      obscureText: true,
                                      style: TextStyle(fontSize: 12.5, color: c.ink),
                                      decoration: InputDecoration(
                                        labelText: widget.controller.hasAIKey
                                            ? 'Nova API Key (deixe em branco para manter)'
                                            : 'API Key',
                                      ),
                                    ),
                                    const SizedBox(height: 10),
                                    Wrap(
                                      spacing: 6,
                                      runSpacing: 6,
                                      children: [
                                        LedgerButton(
                                          label: 'Salvar',
                                          primary: true,
                                          onTap: () => _saveAI(),
                                        ),
                                        LedgerButton(
                                          label: 'Testar conexão',
                                          onTap: () => _saveAI(test: true),
                                        ),
                                        if (widget.controller.hasAIKey)
                                          LedgerButton(
                                            label: 'Remover chave',
                                            danger: true,
                                            onTap: () async {
                                              await widget.controller.removeAIKey();
                                              if (mounted) setState(() {});
                                            },
                                          ),
                                      ],
                                    ),
                                    if (widget.controller.aiStatus != null) ...[
                                      const SizedBox(height: 6),
                                      Text(
                                        widget.controller.aiStatus!,
                                        style: TextStyle(fontSize: 11.5, color: c.blue),
                                      ),
                                    ],
                                    Divider(color: c.grid, height: 20),
                                    _rowSetting(
                                      c,
                                      'Captura por voz',
                                      'Habilita entrada de áudio no celular e desktop.',
                                      LedgerButton(
                                        label: ai.voiceEnabled ? 'Ativada' : 'Desativada',
                                        primary: ai.voiceEnabled,
                                        onTap: () => widget.controller
                                            .saveQuickEntryPreferences(
                                              voiceEnabled: !ai.voiceEnabled,
                                            ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            LedgerPanel(
                              title: 'ZONA DE PERIGO',
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: _rowSetting(
                                  c,
                                  'Reset de fábrica',
                                  'Remove permanentemente todos os dados deste dispositivo.',
                                  LedgerButton(
                                    label: _busyReset ? 'Apagando...' : 'Resetar app',
                                    danger: true,
                                    onTap: _busyReset ? null : _confirmReset,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _rowSetting(
    LedgerPalette c,
    String title,
    String subtitle,
    Widget action,
  ) => Row(
    children: [
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: c.ink)),
            Text(subtitle, style: TextStyle(fontSize: 11, color: c.muted)),
          ],
        ),
      ),
      const SizedBox(width: 8),
      action,
    ],
  );
}

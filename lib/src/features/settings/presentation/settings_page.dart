import 'dart:convert';

import 'package:flutter/material.dart';

import '../../../app/app_theme.dart';
import '../../../core/database/app_database.dart';
import '../../../core/presentation/widgets/app_select_field.dart';
import '../../../core/presentation/widgets/design_system.dart';
import '../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../core/presentation/widgets/saldo_mark.dart';
import '../../finance/presentation/widgets/finance_widgets.dart';
import '../../sync/application/drive_sync_controller.dart';
import '../../sync/domain/sync_models.dart';
import '../application/settings_controller.dart';

class SettingsPage extends StatefulWidget {
  const SettingsPage({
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
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> {
  late final TextEditingController _endpoint;
  late final TextEditingController _model;
  final _apiKey = TextEditingController();
  late String _provider;
  bool _connectingDrive = false;
  bool _resettingApp = false;

  @override
  void initState() {
    super.initState();
    _provider = widget.controller.ai.provider;
    _endpoint = TextEditingController(text: widget.controller.ai.endpoint);
    _model = TextEditingController(text: widget.controller.ai.model);
  }

  @override
  void dispose() {
    _endpoint.dispose();
    _model.dispose();
    _apiKey.dispose();
    super.dispose();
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
    } on FormatException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  Future<void> _updateQuickEntry({
    String? mode,
    bool? longPress,
    bool? voiceEnabled,
  }) async {
    await widget.controller.saveQuickEntryPreferences(
      quickEntryMode: mode,
      longPressSwitchesQuickEntry: longPress,
      voiceEnabled: voiceEnabled,
    );
    widget.sync.markLocalChange();
    if (mounted) setState(() {});
  }

  Future<void> _connectDrive() async {
    if (_connectingDrive) return;
    final password = await _askSyncPassword();
    if (password == null || !mounted) return;
    setState(() => _connectingDrive = true);
    try {
      try {
        await widget.sync.connect(password);
      } on AccountChangeConfirmationRequired catch (change) {
        if (!mounted) return;
        final confirmed = await _confirmAccountChange(change);
        if (confirmed && mounted) {
          await widget.sync.connect(password, allowAccountChange: true);
        }
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.sync.errorMessage ?? 'Não foi possível conectar ao Drive.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _connectingDrive = false);
    }
  }

  Future<void> _reconnectDrive() async {
    if (_connectingDrive) return;
    setState(() => _connectingDrive = true);
    try {
      await widget.sync.reconnect();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.sync.errorMessage ??
                'Não foi possível reconectar ao Google Drive.',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _connectingDrive = false);
    }
  }

  Future<String?> _askSyncPassword() async {
    final route = DialogRoute<String>(
      context: context,
      builder: (_) => const _SyncPasswordDialog(),
    );
    final value = await Navigator.of(
      context,
      rootNavigator: true,
    ).push<String>(route);
    await route.completed;
    return value;
  }

  Future<bool> _confirmAccountChange(
    AccountChangeConfirmationRequired change,
  ) async {
    final route = DialogRoute<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Trocar conta Google?'),
        content: Text(
          'A conta ${change.previous} será trocada por ${change.next}. '
          'Confirme antes de mesclar dados de outro Drive.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Trocar e mesclar'),
          ),
        ],
      ),
    );
    final confirmed = await Navigator.of(
      context,
      rootNavigator: true,
    ).push<bool>(route);
    await route.completed;
    return confirmed ?? false;
  }

  Future<void> _resetApp() async {
    if (_resettingApp) return;
    final route = DialogRoute<bool>(
      context: context,
      builder: (_) => const _FactoryResetDialog(),
    );
    final confirmed = await Navigator.of(
      context,
      rootNavigator: true,
    ).push<bool>(route);
    await route.completed;
    if (confirmed != true || !mounted) return;
    setState(() => _resettingApp = true);
    try {
      await widget.onFactoryReset();
    } catch (_) {
      if (!mounted) return;
      setState(() => _resettingApp = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.sync.errorMessage ?? 'Não foi possível concluir o reset. Seus dados foram preservados.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = Theme.of(context).extension<FinanceColors>();
    final incomeColor = financeColors?.income ?? const Color(0xff4D755F);
    final warningColor = financeColors?.warning ?? const Color(0xff9B6518);
    final syncStatusColor = switch (widget.sync.status) {
      SyncStatus.synced => incomeColor,
      SyncStatus.error || SyncStatus.conflict => colors.error,
      SyncStatus.pending || SyncStatus.syncing => warningColor,
      _ => colors.onSurfaceVariant,
    };

    return AbsorbPointer(
      absorbing: _resettingApp || widget.sync.status == SyncStatus.resetting,
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          ResponsivePageBody(
            maxWidth: 960,
            child: LayoutBuilder(
              builder: (context, box) {
                final wide = box.maxWidth >= 680;
                final providerField = AppSelectField<String>(
                  value: _provider,
                  label: 'Provedor',
                  options: const [
                    AppSelectOption(value: 'openai', label: 'OpenAI'),
                    AppSelectOption(value: 'openrouter', label: 'OpenRouter'),
                    AppSelectOption(
                      value: 'custom',
                      label: 'Compatível personalizado',
                    ),
                  ],
                  onChanged: (value) {
                    setState(() {
                      _provider = value;
                      if (value == 'openai') {
                        _endpoint.text = 'https://api.openai.com/v1';
                      } else if (value == 'openrouter') {
                        _endpoint.text = 'https://openrouter.ai/api/v1';
                      }
                    });
                  },
                );
                final modelField = SaldoTextField(
                  label: 'Modelo',
                  controller: _model,
                  hintText: 'Ex.: google/gemini-2.5-flash',
                );

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const PageHeading(
                      'Configurações',
                      'Aparência, provedor de IA, sincronização criptografada e segurança local.',
                    ),
                    const SizedBox(height: 16),
                    _Section(
                      title: 'Geral',
                      subtitle: 'Preferências visuais do aplicativo',
                      icon: Icons.tune_rounded,
                      children: [
                        SwitchListTile(
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          value: widget.dark,
                          onChanged: (_) => widget.onTheme(),
                          title: const Text(
                            'Tema escuro',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          subtitle: const Text(
                            'Esta preferência também pode ser sincronizada.',
                            style: TextStyle(fontSize: 13.5),
                          ),
                        ),
                      ],
                    ),
                    _Section(
                      title: 'Botão central de lançamento',
                      subtitle:
                          'Escolha o que abre ao tocar no botão principal (o outro modo continua a 1 clique)',
                      icon: Icons.bolt_rounded,
                      trailing: StatusPill(
                        widget.controller.ai.isAIQuickEntry
                            ? 'IA'
                            : 'Manual',
                        widget.controller.ai.isAIQuickEntry
                            ? colors.primary
                            : colors.onSurfaceVariant,
                      ),
                      children: [
                        if (wide)
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: _QuickEntryOptionCard(
                                  key: const ValueKey(
                                    'quick-entry-option-ai',
                                  ),
                                  icon: widget.controller.ai.voiceEnabled
                                      ? Icons.mic_none_rounded
                                      : Icons.auto_awesome_rounded,
                                  title: 'Lançar com IA',
                                  subtitle: widget.controller.ai.voiceEnabled
                                      ? 'Fale ou digite naturalmente. Atalho manual sempre disponível.'
                                      : 'Digite naturalmente no chat rápido. Atalho manual sempre disponível.',
                                  selected:
                                      widget.controller.ai.isAIQuickEntry,
                                  onTap: () => _updateQuickEntry(mode: 'ai'),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _QuickEntryOptionCard(
                                  key: const ValueKey(
                                    'quick-entry-option-manual',
                                  ),
                                  icon: Icons.add_rounded,
                                  title: 'Lançamento manual',
                                  subtitle:
                                      'Abre o formulário completo diretamente.',
                                  selected:
                                      !widget.controller.ai.isAIQuickEntry,
                                  onTap: () =>
                                      _updateQuickEntry(mode: 'manual'),
                                ),
                              ),
                            ],
                          )
                        else ...[
                          _QuickEntryOptionCard(
                            key: const ValueKey('quick-entry-option-ai'),
                            icon: widget.controller.ai.voiceEnabled
                                ? Icons.mic_none_rounded
                                : Icons.auto_awesome_rounded,
                            title: 'Lançar com IA',
                            subtitle: widget.controller.ai.voiceEnabled
                                ? 'Fale ou digite naturalmente. Atalho manual sempre disponível.'
                                : 'Digite naturalmente no chat rápido. Atalho manual sempre disponível.',
                            selected: widget.controller.ai.isAIQuickEntry,
                            onTap: () => _updateQuickEntry(mode: 'ai'),
                          ),
                          const SizedBox(height: 10),
                          _QuickEntryOptionCard(
                            key: const ValueKey('quick-entry-option-manual'),
                            icon: Icons.add_rounded,
                            title: 'Lançamento manual',
                            subtitle:
                                'Abre o formulário completo diretamente.',
                            selected: !widget.controller.ai.isAIQuickEntry,
                            onTap: () => _updateQuickEntry(mode: 'manual'),
                          ),
                        ],
                        if (widget.controller.ai.isAIQuickEntry &&
                            !widget.controller.hasAIKey) ...[
                          const SizedBox(height: 10),
                          SurfacePanel(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 9,
                            ),
                            radius: 10,
                            child: Row(
                              children: [
                                Icon(
                                  Icons.info_outline_rounded,
                                  size: 17,
                                  color: warningColor,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    'Configure uma API key na seção Inteligência Artificial abaixo para ativar o lançamento por IA.',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      color: colors.onSurfaceVariant,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(height: 10),
                        SwitchListTile(
                          key: const ValueKey('quick-entry-voice-switch'),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          value: widget.controller.ai.voiceEnabled,
                          onChanged: (value) =>
                              _updateQuickEntry(voiceEnabled: value),
                          title: const Text(
                            'Usar entrada por voz',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          subtitle: const Text(
                            'Desative para usar a IA apenas digitando no chat.',
                            style: TextStyle(fontSize: 13.5),
                          ),
                        ),
                        const SizedBox(height: 2),
                        SwitchListTile(
                          key: const ValueKey('quick-entry-longpress-switch'),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          value:
                              widget.controller.ai.longPressSwitchesQuickEntry,
                          onChanged: (value) =>
                              _updateQuickEntry(longPress: value),
                          title: const Text(
                            'Segurar botão alterna o modo',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          subtitle: const Text(
                            'No celular, segure o botão central para abrir o modo alternativo direto.',
                            style: TextStyle(fontSize: 13.5),
                          ),
                        ),
                      ],
                    ),
                    _Section(
                      title: 'Inteligência Artificial',
                      subtitle:
                          'Provedor OpenAI-compatible com sua própria API key',
                      icon: Icons.auto_awesome_rounded,
                      trailing: StatusPill(
                        widget.controller.hasAIKey ? 'Configurada' : 'Opcional',
                        widget.controller.hasAIKey
                            ? incomeColor
                            : colors.onSurfaceVariant,
                      ),
                      children: [
                        if (wide)
                          Row(
                            children: [
                              Expanded(child: providerField),
                              const SizedBox(width: 10),
                              Expanded(child: modelField),
                            ],
                          )
                        else ...[
                          providerField,
                          const SizedBox(height: 10),
                          modelField,
                        ],
                        const SizedBox(height: 12),
                        SaldoTextField(
                          label: 'Endpoint HTTPS',
                          controller: _endpoint,
                          hintText: 'https://openrouter.ai/api/v1',
                        ),
                        const SizedBox(height: 12),
                        SaldoTextField(
                          label: widget.controller.hasAIKey
                              ? 'API key (já configurada)'
                              : 'API key',
                          controller: _apiKey,
                          obscureText: true,
                          hintText: widget.controller.hasAIKey
                              ? '••••••••••••'
                              : 'sk-…',
                        ),
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            FilledButton(
                              onPressed: _saveAI,
                              child: const Text('Salvar'),
                            ),
                            OutlinedButton.icon(
                              onPressed: () => _saveAI(test: true),
                              icon: const Icon(
                                Icons.wifi_tethering_rounded,
                                size: 17,
                              ),
                              label: const Text('Testar conexão'),
                            ),
                            if (widget.controller.hasAIKey)
                              TextButton(
                                onPressed: widget.controller.removeAIKey,
                                child: const Text('Remover chave'),
                              ),
                          ],
                        ),
                        if (widget.controller.aiStatus case final status?) ...[
                          const SizedBox(height: 10),
                          SurfacePanel(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                            radius: 10,
                            child: Text(
                              status,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    _Section(
                      title: 'Sincronização',
                      subtitle: 'Backup criptografado na pasta privada do Google Drive',
                      icon: Icons.cloud_sync_rounded,
                      trailing: StatusPill(
                        _syncStatus(widget.sync.status),
                        syncStatusColor,
                      ),
                      children: [
                        ListTile(
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          title: Text(
                            _syncStatus(widget.sync.status),
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          subtitle: Text(
                            (widget.sync.status == SyncStatus.error
                                    ? widget.sync.errorMessage
                                    : null) ??
                                widget.sync.settings.accountEmail ??
                                widget.sync.errorMessage ??
                                'Google Drive · pasta privada do aplicativo',
                            style: const TextStyle(fontSize: 13.5),
                          ),
                          trailing: _SyncStatusIcon(status: widget.sync.status),
                        ),
                        if (widget.sync.settings.enabled)
                          SwitchListTile(
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 4,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            value: widget.sync.settings.autoSync,
                            onChanged: widget.sync.setAutoSync,
                            title: const Text(
                              'Sincronizar automaticamente',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            if (!widget.sync.settings.enabled)
                              FilledButton.icon(
                                onPressed: _connectingDrive
                                    ? null
                                    : _connectDrive,
                                icon: _connectingDrive
                                    ? const SizedBox.square(
                                        dimension: 18,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                        ),
                                      )
                                    : const Icon(
                                        Icons.add_to_drive_rounded,
                                        size: 18,
                                      ),
                                label: Text(
                                  _connectingDrive
                                      ? 'Conectando…'
                                      : 'Conectar Google Drive',
                                ),
                              )
                            else ...[
                              FilledButton.icon(
                                onPressed:
                                    widget.sync.status == SyncStatus.syncing ||
                                        widget.sync.status ==
                                            SyncStatus.resetting ||
                                        _connectingDrive
                                    ? null
                                    : widget.sync.needsGoogleReconnect
                                    ? _reconnectDrive
                                    : widget.sync.syncNow,
                                icon: _connectingDrive
                                    ? const SizedBox.square(
                                        dimension: 18,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                        ),
                                      )
                                    : Icon(
                                        widget.sync.needsGoogleReconnect
                                            ? Icons.login_rounded
                                            : Icons.sync_rounded,
                                        size: 18,
                                      ),
                                label: Text(
                                  widget.sync.needsGoogleReconnect
                                      ? _connectingDrive
                                            ? 'Reconectando…'
                                            : 'Reconectar Google'
                                      : 'Sincronizar agora',
                                ),
                              ),
                              TextButton(
                                onPressed: widget.sync.disconnect,
                                child: const Text('Desconectar'),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                    _ConflictsSection(sync: widget.sync),
                    _Section(
                      title: 'Segurança',
                      subtitle: 'Arquitetura local-first transparente',
                      icon: Icons.security_rounded,
                      children: [
                        if (wide)
                          const Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: _SecurityInfoTile(
                                  icon: Icons.lock_outline_rounded,
                                  title: 'Segredos protegidos pelo sistema',
                                  subtitle: 'API key, tokens OAuth e chave de sincronização não entram no SQLite, logs, exportações ou Google Drive.',
                                ),
                              ),
                              SizedBox(width: 10),
                              Expanded(
                                child: _SecurityInfoTile(
                                  icon: Icons.cloud_done_outlined,
                                  title: 'Drive criptografado',
                                  subtitle: 'Argon2id + AES-256-GCM, com nonce novo a cada envio.',
                                ),
                              ),
                            ],
                          )
                        else ...const [
                          _SecurityInfoTile(
                            icon: Icons.lock_outline_rounded,
                            title: 'Segredos protegidos pelo sistema',
                            subtitle: 'API key, tokens OAuth e chave de sincronização não entram no SQLite, logs, exportações ou Google Drive.',
                          ),
                          SizedBox(height: 10),
                          _SecurityInfoTile(
                            icon: Icons.cloud_done_outlined,
                            title: 'Drive criptografado',
                            subtitle: 'Argon2id + AES-256-GCM, com nonce novo a cada envio.',
                          ),
                        ],
                        const SizedBox(height: 14),
                        SurfacePanel(
                          borderColor: colors.error.withValues(alpha: .42),
                          color: colors.error.withValues(alpha: .05),
                          padding: const EdgeInsets.all(16),
                          child: wide
                              ? Row(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    Icon(
                                      Icons.delete_forever_outlined,
                                      color: colors.error,
                                    ),
                                    const SizedBox(width: 14),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'Resetar aplicativo',
                                            style: TextStyle(
                                              color: colors.error,
                                              fontSize: 15,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                          const SizedBox(height: 3),
                                          Text(
                                            'Apaga todos os dados, configurações e conexões. Se o Drive '
                                            'estiver ligado, o arquivo remoto será resetado primeiro.',
                                            style: TextStyle(
                                              fontSize: 13,
                                              color: colors.onSurfaceVariant,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 14),
                                    _resettingApp
                                        ? const SizedBox.square(
                                            dimension: 22,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                            ),
                                          )
                                        : OutlinedButton(
                                            onPressed: _resetApp,
                                            style: OutlinedButton.styleFrom(
                                              foregroundColor: colors.error,
                                              side: BorderSide(
                                                color: colors.error.withValues(
                                                  alpha: .55,
                                                ),
                                              ),
                                            ),
                                            child: const Text('Resetar'),
                                          ),
                                  ],
                                )
                              : Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    Row(
                                      children: [
                                        Icon(
                                          Icons.delete_forever_outlined,
                                          size: 20,
                                          color: colors.error,
                                        ),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            'Resetar aplicativo',
                                            style: TextStyle(
                                              color: colors.error,
                                              fontSize: 15,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      'Apaga todos os dados, configurações e conexões. Se o Drive '
                                      'estiver ligado, o arquivo remoto será resetado primeiro.',
                                      style: TextStyle(
                                        fontSize: 13,
                                        height: 1.45,
                                        color: colors.onSurfaceVariant,
                                      ),
                                    ),
                                    const SizedBox(height: 14),
                                    _resettingApp
                                        ? const Center(
                                            child: SizedBox.square(
                                              dimension: 22,
                                              child: CircularProgressIndicator(
                                                strokeWidth: 2,
                                              ),
                                            ),
                                          )
                                        : OutlinedButton.icon(
                                            onPressed: _resetApp,
                                            style: OutlinedButton.styleFrom(
                                              foregroundColor: colors.error,
                                              side: BorderSide(
                                                color: colors.error.withValues(
                                                  alpha: .55,
                                                ),
                                              ),
                                            ),
                                            icon: const Icon(
                                              Icons.restart_alt_rounded,
                                              size: 18,
                                            ),
                                            label: const Text('Resetar'),
                                          ),
                                  ],
                                ),
                        ),
                      ],
                    ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  String _syncStatus(SyncStatus status) => switch (status) {
    SyncStatus.disconnected => 'Desconectado',
    SyncStatus.syncing => 'Sincronizando…',
    SyncStatus.synced => 'Sincronizado',
    SyncStatus.pending => 'Alterações pendentes',
    SyncStatus.conflict => 'Conflito precisa de revisão',
    SyncStatus.error => 'Erro de sincronização',
    SyncStatus.resetting => 'Resetando Drive…',
  };
}

class _FactoryResetDialog extends StatefulWidget {
  const _FactoryResetDialog();

  @override
  State<_FactoryResetDialog> createState() => _FactoryResetDialogState();
}

class _FactoryResetDialogState extends State<_FactoryResetDialog> {
  final _controller = TextEditingController();
  bool get _confirmed => _controller.text.trim() == 'RESETAR';

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    icon: Icon(
      Icons.warning_amber_rounded,
      color: Theme.of(context).colorScheme.error,
    ),
    title: const Text('Resetar todo o aplicativo?'),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Essa ação apaga finanças, nome, tema, IA e conexão Google. '
          'Ela não pode ser desfeita.',
        ),
        const SizedBox(height: 14),
        const Text('Digite RESETAR para confirmar.'),
        const SizedBox(height: 8),
        SaldoTextField(
          key: const ValueKey('factory-reset-confirmation'),
          label: 'Confirmação',
          controller: _controller,
          hintText: 'RESETAR',
          onChanged: (_) => setState(() {}),
        ),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context, false),
        child: const Text('Cancelar'),
      ),
      FilledButton(
        onPressed: _confirmed ? () => Navigator.pop(context, true) : null,
        style: FilledButton.styleFrom(
          backgroundColor: Theme.of(context).colorScheme.error,
          foregroundColor: Theme.of(context).colorScheme.onError,
        ),
        child: const Text('Apagar tudo'),
      ),
    ],
  );
}

class _SyncPasswordDialog extends StatefulWidget {
  const _SyncPasswordDialog();

  @override
  State<_SyncPasswordDialog> createState() => _SyncPasswordDialogState();
}

class _SyncPasswordDialogState extends State<_SyncPasswordDialog> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Senha de sincronização'),
    content: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text(
          'Use a mesma senha nos dispositivos. Ela deve ter ao menos 12 '
          'caracteres e não pode ser recuperada pelo Google.',
        ),
        const SizedBox(height: 12),
        SaldoTextField(
          label: 'Senha',
          controller: _controller,
          obscureText: true,
          hintText: 'Mínimo de 12 caracteres',
          onSubmitted: (value) => Navigator.pop(context, value),
        ),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancelar'),
      ),
      FilledButton(
        onPressed: () => Navigator.pop(context, _controller.text),
        child: const Text('Continuar'),
      ),
    ],
  );
}

class _Section extends StatelessWidget {
  const _Section({
    required this.title,
    required this.icon,
    required this.children,
    this.subtitle,
    this.trailing,
  });

  final String title;
  final String? subtitle;
  final IconData icon;
  final Widget? trailing;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: colors.primaryContainer.withValues(alpha: .75),
                      borderRadius: BorderRadius.circular(11),
                    ),
                    child: Icon(
                      icon,
                      size: 19,
                      color: colors.onPrimaryContainer,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        if (subtitle != null)
                          Text(
                            subtitle!,
                            style: TextStyle(
                              fontSize: 13,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                  ?trailing,
                ],
              ),
              const SizedBox(height: 16),
              ...children,
            ],
          ),
        ),
      ),
    );
  }
}

class _SecurityInfoTile extends StatelessWidget {
  const _SecurityInfoTile({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SurfacePanel(
      padding: const EdgeInsets.all(13),
      radius: 12,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 11.5,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ConflictsSection extends StatefulWidget {
  const _ConflictsSection({required this.sync});
  final DriveSyncController sync;

  @override
  State<_ConflictsSection> createState() => _ConflictsSectionState();
}

class _ConflictsSectionState extends State<_ConflictsSection> {
  @override
  Widget build(BuildContext context) => _Section(
    title: 'Conflitos',
    icon: Icons.compare_arrows_rounded,
    children: [
      FutureBuilder<List<SyncConflictRecord>>(
        future: widget.sync.readConflicts(),
        builder: (context, snapshot) {
          final conflicts = snapshot.data ?? const [];
          if (conflicts.isEmpty) {
            return const Text('Nenhum conflito pendente.');
          }
          return Column(
            children: [
              for (final conflict in conflicts)
                _ConflictCard(
                  conflict: conflict,
                  onResolved: () => setState(() {}),
                  sync: widget.sync,
                ),
            ],
          );
        },
      ),
    ],
  );
}

class _ConflictCard extends StatelessWidget {
  const _ConflictCard({
    required this.conflict,
    required this.sync,
    required this.onResolved,
  });
  final SyncConflictRecord conflict;
  final DriveSyncController sync;
  final VoidCallback onResolved;

  @override
  Widget build(BuildContext context) {
    final local = Map<String, dynamic>.from(
      jsonDecode(conflict.localJson) as Map,
    );
    final remote = Map<String, dynamic>.from(
      jsonDecode(conflict.remoteJson) as Map,
    );
    final differences = local.keys
        .where(
          (key) =>
              !{'updatedAt', 'originDeviceId', 'vectorClock'}.contains(key) &&
              local[key] != remote[key],
        )
        .take(6)
        .map((key) => '$key: ${local[key]} → ${remote[key]}')
        .join('\n');
    return Card.outlined(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${conflict.entityType} · ${conflict.entityId}',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(differences),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              children: [
                OutlinedButton(
                  onPressed: () async {
                    await sync.resolveConflict(conflict, useRemote: false);
                    onResolved();
                  },
                  child: const Text('Manter deste dispositivo'),
                ),
                FilledButton.tonal(
                  onPressed: () async {
                    await sync.resolveConflict(conflict, useRemote: true);
                    onResolved();
                  },
                  child: const Text('Usar versão do Drive'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SyncStatusIcon extends StatelessWidget {
  const _SyncStatusIcon({required this.status});
  final SyncStatus status;

  @override
  Widget build(BuildContext context) {
    if (status == SyncStatus.syncing) {
      return const SizedBox.square(
        dimension: 22,
        child: CircularProgressIndicator(strokeWidth: 2),
      );
    }
    return Icon(switch (status) {
      SyncStatus.synced => Icons.cloud_done_rounded,
      SyncStatus.pending => Icons.cloud_upload_outlined,
      SyncStatus.conflict => Icons.warning_amber_rounded,
      SyncStatus.error => Icons.cloud_off_rounded,
      SyncStatus.resetting => Icons.delete_sweep_outlined,
      SyncStatus.disconnected => Icons.cloud_off_outlined,
      SyncStatus.syncing => Icons.sync_rounded,
    });
  }
}

class _QuickEntryOptionCard extends StatelessWidget {
  const _QuickEntryOptionCard({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final bg = selected
        ? (dark
              ? SaldoBrandColors.sageDarkContainer
              : SaldoBrandColors.sageSoft)
        : (dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white);
    final borderColor = selected
        ? colors.primary
        : (dark ? SaldoBrandColors.darkBorder : SaldoBrandColors.beige200);

    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: borderColor,
              width: selected ? 1.5 : 1,
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: selected
                      ? colors.primary.withValues(alpha: dark ? .24 : .12)
                      : (dark
                            ? SaldoBrandColors.darkSurfaceHigh
                            : SaldoBrandColors.beige100),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  icon,
                  size: 19,
                  color: selected ? colors.primary : colors.onSurfaceVariant,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            title,
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                              color: colors.onSurface,
                            ),
                          ),
                        ),
                        if (selected)
                          Icon(
                            Icons.check_circle_rounded,
                            size: 19,
                            color: colors.primary,
                          ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 12.5,
                        height: 1.35,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../app/ui_variant.dart';
import '../../ui/app_theme.dart';
import '../../ui/widgets/app_select_field.dart';
import '../../ui/widgets/design_system.dart';
import '../../ui/widgets/saldo_inputs.dart';
import '../../ui/widgets/saldo_mark.dart';
import '../finance/widgets/finance_widgets.dart';

part 'settings_sections.dart';
part 'settings_widgets.dart';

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

  void _update(VoidCallback fn) => setState(fn);

  @override
  Widget build(BuildContext context) => _buildSettingsBody(context);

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

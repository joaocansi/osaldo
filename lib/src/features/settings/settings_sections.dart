part of 'settings_page.dart';

extension _SettingsSections on _SettingsPageState {
  Widget _buildSettingsBody(BuildContext context) {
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
                    _update(() {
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
                        if (kAllowsUiStyleSwitch) ...[
                          const Divider(height: 1),
                          ListTile(
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 4,
                            ),
                            title: const Text(
                              'Estilo da interface (Desktop)',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            subtitle: const Text(
                              'Ledger Classic (tabelas contábeis) ou Moderna.',
                              style: TextStyle(fontSize: 13.5),
                            ),
                            trailing: SegmentedButton<String>(
                              segments: const [
                                ButtonSegment(
                                  value: 'classic',
                                  label: Text('Classic'),
                                ),
                                ButtonSegment(
                                  value: 'modern',
                                  label: Text('Moderna'),
                                ),
                              ],
                              selected: {
                                widget.controller.appearance.desktopUiStyle,
                              },
                              onSelectionChanged: (v) => widget.controller
                                  .saveAppearance(desktopUiStyle: v.first),
                            ),
                          ),
                          const Divider(height: 1),
                          ListTile(
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 4,
                            ),
                            title: const Text(
                              'Estilo da interface (Mobile)',
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            subtitle: const Text(
                              'Escolha entre Ledger Classic ou Moderna no celular.',
                              style: TextStyle(fontSize: 13.5),
                            ),
                            trailing: SegmentedButton<String>(
                              segments: const [
                                ButtonSegment(
                                  value: 'classic',
                                  label: Text('Classic'),
                                ),
                                ButtonSegment(
                                  value: 'modern',
                                  label: Text('Moderna'),
                                ),
                              ],
                              selected: {
                                widget.controller.appearance.mobileUiStyle,
                              },
                              onSelectionChanged: (v) => widget.controller
                                  .saveAppearance(mobileUiStyle: v.first),
                            ),
                          ),
                        ],
                      ],
                    ),
                    _Section(
                      title: 'Botão central de lançamento',
                      subtitle: 'Escolha o que abre ao tocar no botão principal (o outro modo continua a 1 clique)',
                      icon: Icons.bolt_rounded,
                      trailing: StatusPill(
                        widget.controller.ai.isAIQuickEntry ? 'IA' : 'Manual',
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
                            subtitle: 'Abre o formulário completo diretamente.',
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
}

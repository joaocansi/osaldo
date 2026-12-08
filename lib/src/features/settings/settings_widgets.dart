part of 'settings_page.dart';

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
            border: Border.all(color: borderColor, width: selected ? 1.5 : 1),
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

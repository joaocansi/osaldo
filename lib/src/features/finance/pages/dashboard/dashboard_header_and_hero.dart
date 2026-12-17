part of '../dashboard_page.dart';

class _UpcomingBillsCard extends StatelessWidget {
  const _UpcomingBillsCard({
    required this.summary,
    required this.onOpenAll,
    this.onMarkPaid,
  });

  final DashboardSummary summary;
  final ValueChanged<FinanceTransaction>? onMarkPaid;
  final VoidCallback onOpenAll;

  @override
  Widget build(BuildContext context) {
    return SaldoMatteCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          SaldoSectionHeader(
            title: 'Próximos vencimentos',
            fontSize: 15,
            actionLabel: 'Ver agenda →',
            onAction: onOpenAll,
          ),
          SaldoDividedList(
            children: [
              for (final item in summary.upcomingPreview)
                _UpcomingBillRow(
                  item: item,
                  accountLabel: summary.accountLabelFor(item),
                  onMarkPaid: onMarkPaid == null
                      ? null
                      : () => onMarkPaid!(item),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _UpcomingBillRow extends StatelessWidget {
  const _UpcomingBillRow({
    required this.item,
    required this.accountLabel,
    this.onMarkPaid,
  });

  final FinanceTransaction item;
  final String accountLabel;
  final VoidCallback? onMarkPaid;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final row = Row(
      spacing: 10,
      children: [
        SaldoDayBadge(day: item.dueDate.day),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                item.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                '$accountLabel · ${statusLabel(item.status)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
        Text(
          money(item.amount),
          style: SaldoTextStyles.money(
            context,
            fontSize: 14,
            fontWeight: FontWeight.w700,
          ),
        ),
        if (onMarkPaid != null)
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 32),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            ),
            onPressed: onMarkPaid,
            child: const Text('Pagar', style: TextStyle(fontSize: 12)),
          ),
      ],
    );

    if (onMarkPaid == null) return row;

    return Dismissible(
      key: ValueKey('dash-pay-${item.id}'),
      direction: DismissDirection.startToEnd,
      confirmDismiss: (_) async {
        onMarkPaid!();
        return false;
      },
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 14),
        decoration: BoxDecoration(
          color: context.accentGreen.withValues(alpha: .15),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          'Pagar agora',
          style: TextStyle(
            color: context.accentGreen,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      child: row,
    );
  }
}

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({
    required this.firstName,
    required this.month,
    required this.onMonth,
    required this.onNewTransaction,
    required this.onAlternativeNewTransaction,
    required this.aiQuickEntry,
    required this.voiceEnabled,
    required this.voiceState,
    required this.onVoiceToggle,
    required this.onVoiceCancel,
    required this.wide,
  });

  final String firstName;
  final DateTime month;
  final ValueChanged<DateTime> onMonth;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final InlineVoiceSnapshot voiceState;
  final VoidCallback? onVoiceToggle;
  final VoidCallback? onVoiceCancel;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final greeting = Expanded(
      child: Text(
        'Olá, $firstName',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontSize: 13.5,
          fontWeight: wide ? FontWeight.w500 : FontWeight.w600,
          color: colors.onSurfaceVariant,
        ),
      ),
    );

    if (!wide) {
      return Row(
        children: [
          greeting,
          _CompactMonthArrow(
            tooltip: 'Mês anterior',
            icon: Icons.chevron_left_rounded,
            onPressed: () => onMonth(addMonths(month, -1)),
          ),
          _CompactMonthArrow(
            tooltip: 'Próximo mês',
            icon: Icons.chevron_right_rounded,
            onPressed: () => onMonth(addMonths(month, 1)),
          ),
        ],
      );
    }

    return Row(
      spacing: 14,
      children: [
        MonthSelector(month: month, onChanged: onMonth, compact: true),
        greeting,
        if (onNewTransaction != null)
          QuickRegisterSplitButton(
            aiPrimary: aiQuickEntry,
            voiceEnabled: voiceEnabled,
            onPrimary: onNewTransaction!,
            onAlternative: onAlternativeNewTransaction,
            voiceState: voiceState,
            onVoiceToggle: onVoiceToggle,
            onVoiceCancel: onVoiceCancel,
          ),
      ],
    );
  }
}

class _CompactMonthArrow extends StatelessWidget {
  const _CompactMonthArrow({
    required this.tooltip,
    required this.icon,
    required this.onPressed,
  });

  final String tooltip;
  final IconData icon;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => IconButton(
    visualDensity: VisualDensity.compact,
    constraints: const BoxConstraints.tightFor(width: 30, height: 30),
    padding: EdgeInsets.zero,
    tooltip: tooltip,
    onPressed: onPressed,
    icon: Icon(
      icon,
      size: 18,
      color: Theme.of(context).colorScheme.onSurfaceVariant,
    ),
  );
}

class _MobileHeroBalanceCard extends StatelessWidget {
  const _MobileHeroBalanceCard({required this.summary});

  final DashboardSummary summary;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDarkMode;
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: dark ? const Color(0xff141821) : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: dark
              ? Colors.white.withValues(alpha: .09)
              : SaldoBrandColors.beige300,
        ),
        boxShadow: dark
            ? null
            : [
                BoxShadow(
                  color: const Color(0xff0F172A).withValues(alpha: .04),
                  blurRadius: 10,
                  offset: const Offset(0, 2),
                ),
              ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 6,
        children: [
          Row(
            spacing: 8,
            children: [
              Expanded(
                child: Text(
                  'Livre para gastar hoje',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: dark
                        ? Colors.white.withValues(alpha: .72)
                        : colors.onSurfaceVariant,
                  ),
                ),
              ),
              Flexible(
                child: Text(
                  'Contas ${compactMoney(summary.cashBalance)}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.right,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: dark
                        ? Colors.white.withValues(alpha: .58)
                        : colors.onSurfaceVariant,
                    fontFeatures: SaldoTextStyles.tabularFeatures,
                  ),
                ),
              ),
            ],
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              money(summary.freeToSpend),
              style: SaldoTextStyles.money(
                context,
                fontSize: 30,
                fontWeight: FontWeight.w800,
                color: dark ? SaldoBrandColors.white : SaldoBrandColors.ink,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            spacing: 10,
            children: [
              Expanded(
                child: _HeroStatTile(
                  label: 'Entradas',
                  value: money(summary.income),
                  labelColor: financeColors.income,
                ),
              ),
              Expanded(
                child: _HeroStatTile(
                  label: 'Saídas',
                  value: money(summary.expense),
                  labelColor: financeColors.expense,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _HeroStatTile extends StatelessWidget {
  const _HeroStatTile({
    required this.label,
    required this.value,
    required this.labelColor,
  });

  final String label;
  final String value;
  final Color labelColor;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDarkMode;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
      decoration: BoxDecoration(
        color: dark
            ? Colors.white.withValues(alpha: .08)
            : SaldoBrandColors.offWhite,
        borderRadius: BorderRadius.circular(11),
        border: dark ? null : Border.all(color: SaldoBrandColors.beige200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 3,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: labelColor,
            ),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: SaldoTextStyles.money(
                context,
                fontSize: 15.5,
                fontWeight: FontWeight.w700,
                color: dark ? SaldoBrandColors.white : SaldoBrandColors.ink,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

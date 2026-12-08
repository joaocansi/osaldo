part of '../dashboard_page.dart';

class _UpcomingBillsCard extends StatelessWidget {
  const _UpcomingBillsCard({
    required this.items,
    required this.accounts,
    required this.onOpenAll,
    this.onMarkPaid,
  });

  final List<FinanceTransaction> items;
  final List<FinanceAccount> accounts;
  final ValueChanged<FinanceTransaction>? onMarkPaid;
  final VoidCallback onOpenAll;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final accountsById = {for (final a in accounts) a.id: a};
    return SaldoMatteCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Próximos vencimentos',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
              ),
              TextButton(
                style: TextButton.styleFrom(
                  minimumSize: Size.zero,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                onPressed: onOpenAll,
                child: const Text('Ver agenda →'),
              ),
            ],
          ),
          const SizedBox(height: 8),
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0) Divider(height: 12, color: saldoHairlineBorder(context)),
            Builder(
              builder: (context) {
                final item = items[i];
                final acc = accountsById[item.accountId];
                final row = Row(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: colors.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(9),
                        border: Border.all(color: saldoHairlineBorder(context)),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        item.dueDate.day.toString().padLeft(2, '0'),
                        style: SaldoTextStyles.money(
                          context,
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 11),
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
                            '${acc?.name ?? item.category} · ${statusLabel(item.status)}',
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
                    const SizedBox(width: 8),
                    Text(
                      money(item.amount),
                      style: SaldoTextStyles.money(
                        context,
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (onMarkPaid != null) ...[
                      const SizedBox(width: 8),
                      OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(0, 32),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                        ),
                        onPressed: () => onMarkPaid!(item),
                        child: const Text(
                          'Pagar',
                          style: TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ],
                );
                if (onMarkPaid == null) return row;
                return Dismissible(
                  key: ValueKey('dash-pay-${item.id}'),
                  direction: DismissDirection.startToEnd,
                  confirmDismiss: (_) async {
                    onMarkPaid!(item);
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
              },
            ),
          ],
        ],
      ),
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
    required this.wide,
  });

  final String firstName;
  final DateTime month;
  final ValueChanged<DateTime> onMonth;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    if (!wide) {
      return Row(
        children: [
          Expanded(
            child: Text(
              'Olá, $firstName',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: colors.onSurfaceVariant,
              ),
            ),
          ),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 30, height: 30),
            padding: EdgeInsets.zero,
            tooltip: 'Mês anterior',
            onPressed: () => onMonth(addMonths(month, -1)),
            icon: Icon(
              Icons.chevron_left_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 30, height: 30),
            padding: EdgeInsets.zero,
            tooltip: 'Próximo mês',
            onPressed: () => onMonth(addMonths(month, 1)),
            icon: Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
      );
    }

    return Row(
      children: [
        MonthSelector(month: month, onChanged: onMonth, compact: true),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            'Olá, $firstName',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w500,
              color: colors.onSurfaceVariant,
            ),
          ),
        ),
        if (onNewTransaction != null)
          QuickRegisterSplitButton(
            aiPrimary: aiQuickEntry,
            voiceEnabled: voiceEnabled,
            onPrimary: onNewTransaction!,
            onAlternative: onAlternativeNewTransaction,
          ),
      ],
    );
  }
}

class _MobileHeroBalanceCard extends StatelessWidget {
  const _MobileHeroBalanceCard({
    required this.freeToSpend,
    required this.cashBalance,
    required this.income,
    required this.expense,
    required this.pendingTotal,
  });

  final double freeToSpend, cashBalance, income, expense, pendingTotal;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;

    return Container(
      decoration: BoxDecoration(
        color: dark ? const Color(0xff141821) : SaldoBrandColors.ink,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: dark
              ? Colors.white.withValues(alpha: .09)
              : SaldoBrandColors.ink,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Livre para gastar hoje',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: Colors.white.withValues(alpha: .72),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Flexible(
                  child: Text(
                    'Contas ${compactMoney(cashBalance)}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.right,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: Colors.white.withValues(alpha: .58),
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                money(freeToSpend),
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 30,
                  fontWeight: FontWeight.w800,
                  color: SaldoBrandColors.white,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: _HeroStatTile(
                    label: 'Entradas',
                    value: money(income),
                    background: Colors.white.withValues(alpha: .08),
                    labelColor: SaldoBrandColors.accentGreenDark,
                    valueColor: SaldoBrandColors.white,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _HeroStatTile(
                    label: 'Saídas',
                    value: money(expense),
                    background: Colors.white.withValues(alpha: .08),
                    labelColor: SaldoBrandColors.accentRedDark,
                    valueColor: SaldoBrandColors.white,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _HeroStatTile extends StatelessWidget {
  const _HeroStatTile({
    required this.label,
    required this.value,
    required this.background,
    required this.labelColor,
    required this.valueColor,
  });

  final String label, value;
  final Color background, labelColor, valueColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
    decoration: BoxDecoration(
      color: background,
      borderRadius: BorderRadius.circular(11),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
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
        const SizedBox(height: 3),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 15.5,
              fontWeight: FontWeight.w700,
              color: valueColor,
            ),
          ),
        ),
      ],
    ),
  );
}

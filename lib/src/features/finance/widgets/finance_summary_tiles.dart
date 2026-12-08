part of 'finance_widgets.dart';

class AccountMiniCard extends StatelessWidget {
  const AccountMiniCard({
    super.key,
    required this.account,
    required this.value,
    required this.available,
    required this.onTap,
    this.detail,
  });

  final FinanceAccount account;
  final double value, available;
  final VoidCallback onTap;
  final String? detail;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);
    final usedRatio = account.isCard && account.limit > 0
        ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
        : 0.45;
    final cardTheme = account.isCard
        ? resolveCardVisualTheme(
            name: account.name,
            cardStyle: account.cardStyle,
          )
        : null;

    return SizedBox(
      width: 188,
      child: Card(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    if (cardTheme != null)
                      Container(
                        width: 22,
                        height: 22,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: cardTheme.gradientColors,
                          ),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          Icons.credit_card_rounded,
                          color: cardTheme.foregroundColor,
                          size: 13,
                        ),
                      )
                    else
                      Icon(
                        Icons.account_balance_wallet_outlined,
                        color: colors.onSurfaceVariant,
                        size: 16,
                      ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        account.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                Text(
                  money(value),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: account.isCard
                        ? usedRatio
                        : (value > 0 ? 0.65 : 0.15),
                    minHeight: 5,
                    backgroundColor: dark
                        ? Colors.white.withValues(alpha: .08)
                        : SaldoBrandColors.beige200,
                    color: account.isCard && usedRatio > .85
                        ? financeColors.expense
                        : colors.primary,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class CategorySummary extends StatelessWidget {
  const CategorySummary({super.key, required this.transactions});

  final List<FinanceTransaction> transactions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final totals = <String, double>{};
    var grandTotal = 0.0;
    for (final item in transactions.where((item) => item.isExpense)) {
      totals[item.category] = (totals[item.category] ?? 0) + item.amount;
      grandTotal += item.amount;
    }
    final sorted = totals.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    final maxValue = sorted.isEmpty ? 1.0 : sorted.first.value;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Gastos por categoria',
                    style: TextStyle(
                      fontSize: 17.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (grandTotal > 0)
                  Text(
                    money(grandTotal),
                    style: SaldoTextStyles.monoMeta(context, fontSize: 13),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            if (sorted.isEmpty)
              Text(
                'Nenhuma despesa neste mês.',
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 14),
              )
            else
              ...sorted.take(5).map((entry) {
                final share = grandTotal <= 0
                    ? 0
                    : (entry.value / grandTotal * 100).round();
                return Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              entry.key,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          Text(
                            '$share% · ',
                            style: SaldoTextStyles.monoMeta(
                              context,
                              fontSize: 12.5,
                            ),
                          ),
                          Text(
                            money(entry.value),
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 7),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(99),
                        child: LinearProgressIndicator(
                          value: entry.value / maxValue,
                          minHeight: 7,
                          backgroundColor: dark
                              ? Colors.white.withValues(alpha: .08)
                              : SaldoBrandColors.beige200,
                          color: colors.primary,
                        ),
                      ),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

class TransactionTile extends StatelessWidget {
  const TransactionTile({
    super.key,
    required this.item,
    this.account,
    this.onTap,
    this.onActions,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final VoidCallback? onTap;
  final VoidCallback? onActions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final amountColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? colors.onSurface
        : financeColors.expense;
    final iconColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? financeColors.transfer
        : financeColors.expense;

    return InkWell(
      onTap: onTap ?? onActions,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: iconColor.withValues(alpha: .14),
                shape: BoxShape.circle,
              ),
              child: Icon(item.icon, color: iconColor, size: 20),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Wrap(
                    spacing: 6,
                    runSpacing: 4,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      if (item.isInstallment)
                        StatusPill(
                          '${item.installmentNumber}/${item.installmentCount}',
                          colors.onSurfaceVariant,
                          compact: true,
                        ),
                      StatusPill(
                        statusLabel(item.status),
                        statusColor(context, item.status),
                        compact: true,
                      ),
                      if (account != null)
                        Text(
                          account!.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      if (item.isRecurring)
                        Icon(
                          Icons.repeat_rounded,
                          size: 14,
                          color: colors.onSurfaceVariant,
                        ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Text(
              '${item.isIncome
                  ? '+'
                  : item.isTransfer
                  ? ''
                  : '-'}${money(item.amount)}',
              style: SaldoTextStyles.money(
                context,
                color: amountColor,
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (onActions != null) ...[
              const SizedBox(width: 2),
              IconButton(
                visualDensity: VisualDensity.compact,
                constraints: const BoxConstraints.tightFor(
                  width: 28,
                  height: 28,
                ),
                padding: EdgeInsets.zero,
                tooltip: 'Ações da transação',
                onPressed: onActions,
                icon: Icon(
                  Icons.more_vert_rounded,
                  size: 17,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

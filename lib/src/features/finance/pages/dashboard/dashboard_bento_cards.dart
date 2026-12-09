part of '../dashboard_page.dart';

class _AccountsBentoCard extends StatelessWidget {
  const _AccountsBentoCard({required this.snapshots, required this.onAccount});

  final List<DashboardAccountSnapshot> snapshots;
  final ValueChanged<FinanceAccount> onAccount;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          const SaldoSectionHeader(title: 'Contas e cartões', fontSize: 16),
          if (snapshots.isEmpty)
            Text(
              'Nenhuma conta ou cartão de crédito registrado.',
              style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13.5),
            )
          else
            SaldoDividedList(
              dividerHeight: 10,
              children: [
                for (final snapshot in snapshots)
                  _AccountBentoRow(
                    snapshot: snapshot,
                    onTap: () => onAccount(snapshot.account),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

class _AccountBentoRow extends StatelessWidget {
  const _AccountBentoRow({required this.snapshot, required this.onTap});

  final DashboardAccountSnapshot snapshot;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final account = snapshot.account;
    final cardTheme = account.isCard
        ? resolveCardVisualTheme(
            name: account.name,
            cardStyle: account.cardStyle,
          )
        : null;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 7),
        child: Column(
          spacing: 7,
          children: [
            Row(
              spacing: 11,
              children: [
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    gradient: cardTheme != null
                        ? LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: cardTheme.gradientColors,
                          )
                        : null,
                    color: cardTheme != null
                        ? null
                        : colors.surfaceContainerLow,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    account.isCard
                        ? Icons.credit_card_rounded
                        : Icons.account_balance_wallet_outlined,
                    color: cardTheme != null
                        ? cardTheme.foregroundColor
                        : colors.onSurfaceVariant,
                    size: 17,
                  ),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        account.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (account.isCard && snapshot.cardMeta.isNotEmpty)
                        Text(
                          snapshot.cardMeta,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            color: colors.onSurfaceVariant,
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                    ],
                  ),
                ),
                Text(
                  money(snapshot.value),
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            if (snapshot.showLimitProgress)
              Padding(
                padding: const EdgeInsets.only(left: 45),
                child: SaldoProgressBar(
                  value: snapshot.usedRatio,
                  color: snapshot.isLimitCritical
                      ? financeColors.expense
                      : context.accentBlue,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _CompactRecentTransactionsCard extends StatelessWidget {
  const _CompactRecentTransactionsCard({
    required this.items,
    required this.onTransactions,
  });

  final List<FinanceTransaction> items;
  final VoidCallback onTransactions;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 10,
        children: [
          SaldoSectionHeader(
            title: 'Transações recentes',
            actionLabel: 'Ver todas',
            onAction: onTransactions,
          ),
          if (items.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(
                'Nenhum lançamento registrado neste mês.',
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
              ),
            )
          else
            SaldoDividedList(
              dividerHeight: 14,
              children: [
                for (final item in items)
                  _RecentTransactionRow(item: item, onTap: onTransactions),
              ],
            ),
        ],
      ),
    );
  }
}

class _RecentTransactionRow extends StatelessWidget {
  const _RecentTransactionRow({required this.item, required this.onTap});

  final FinanceTransaction item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final dotColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? financeColors.transfer
        : financeColors.expense;
    final sign = item.isIncome
        ? '+ '
        : item.isTransfer
        ? ''
        : '- ';
    final displayDate = item.isCardPayment ? item.date : item.dueDate;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(
          spacing: 10,
          children: [
            SaldoColorDot(color: dotColor),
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
                    '${item.category} · ${shortDayMonth(displayDate)}',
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
              '$sign${money(item.amount)}',
              style: SaldoTextStyles.money(
                context,
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: item.isIncome ? financeColors.income : colors.onSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

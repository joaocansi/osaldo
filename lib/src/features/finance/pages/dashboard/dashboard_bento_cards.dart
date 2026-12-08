part of '../dashboard_page.dart';

class _AccountsBentoCard extends StatelessWidget {
  const _AccountsBentoCard({
    required this.accounts,
    required this.month,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onAccount,
  });

  final List<FinanceAccount> accounts;
  final DateTime month;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onAccount;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Contas e cartões',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 12),
          if (accounts.isEmpty)
            Text(
              'Nenhuma conta ou cartão de crédito registrado.',
              style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13.5),
            )
          else
            for (var i = 0; i < accounts.length; i++) ...[
              if (i > 0)
                Divider(height: 10, color: saldoHairlineBorder(context)),
              Builder(
                builder: (context) {
                  final account = accounts[i];
                  final invoice = account.isCard
                      ? invoiceSummaryFor(account, month)
                      : null;
                  final value = invoice?.remaining ?? balanceFor(account);
                  final available = account.isCard
                      ? availableFor(account)
                      : value;
                  final usedRatio = account.isCard && account.limit > 0
                      ? ((account.limit - available) / account.limit).clamp(
                          0.0,
                          1.0,
                        )
                      : 0.0;
                  final cardTheme = account.isCard
                      ? resolveCardVisualTheme(
                          name: account.name,
                          cardStyle: account.cardStyle,
                        )
                      : null;
                  final cardMeta = [
                    if (account.cardBrandDisplay.isNotEmpty)
                      account.cardBrandDisplay,
                    if (account.lastFourDigits != null)
                      '•••• ${account.lastFourDigits!}',
                  ].join(' · ');

                  return InkWell(
                    onTap: () => onAccount(account),
                    borderRadius: BorderRadius.circular(10),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 7,
                      ),
                      child: Column(
                        children: [
                          Row(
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
                              const SizedBox(width: 11),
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
                                    if (account.isCard && cardMeta.isNotEmpty)
                                      Text(
                                        cardMeta,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 12,
                                          color: colors.onSurfaceVariant,
                                          fontFeatures:
                                              SaldoTextStyles.tabularFeatures,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 10),
                              Text(
                                money(value),
                                style: SaldoTextStyles.money(
                                  context,
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                          if (account.isCard && account.limit > 0) ...[
                            const SizedBox(height: 7),
                            Padding(
                              padding: const EdgeInsets.only(left: 45),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(99),
                                child: LinearProgressIndicator(
                                  value: usedRatio,
                                  minHeight: 5,
                                  backgroundColor: dark
                                      ? Colors.white.withValues(alpha: .08)
                                      : SaldoBrandColors.beige200,
                                  color: usedRatio > .85
                                      ? financeColors.expense
                                      : context.accentBlue,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
        ],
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

  static const _shortMonths = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ];

  String _dayMonth(DateTime date) =>
      '${date.day.toString().padLeft(2, '0')} ${_shortMonths[date.month - 1]}';

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final recent = items.take(5).toList();

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Transações recentes',
                  style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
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
                onPressed: onTransactions,
                child: const Text('Ver todas'),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (recent.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(
                'Nenhum lançamento registrado neste mês.',
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
              ),
            )
          else
            for (var i = 0; i < recent.length; i++) ...[
              if (i > 0)
                Divider(height: 14, color: saldoHairlineBorder(context)),
              Builder(
                builder: (context) {
                  final item = recent[i];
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

                  return InkWell(
                    onTap: onTransactions,
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: Row(
                        children: [
                          Container(
                            width: 7,
                            height: 7,
                            decoration: BoxDecoration(
                              color: dotColor,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 10),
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
                                  '${item.category} · ${_dayMonth(item.isCardPayment ? item.date : item.dueDate)}',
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
                          const SizedBox(width: 10),
                          Text(
                            '$sign${money(item.amount)}',
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: item.isIncome
                                  ? financeColors.income
                                  : colors.onSurface,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
        ],
      ),
    );
  }
}

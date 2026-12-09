part of '../transactions_page.dart';

class _TabularTransactionsLedger extends StatelessWidget {
  const _TabularTransactionsLedger({
    required this.summary,
    required this.compact,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
  });

  final TransactionsSummary summary;
  final bool compact;
  final ValueChanged<FinanceTransaction> onEdit;
  final ValueChanged<FinanceTransaction> onPaid;
  final ValueChanged<FinanceTransaction> onActions;

  @override
  Widget build(BuildContext context) {
    final headerStyle = SaldoTextStyles.monoMeta(context, fontSize: 11.5);

    return SaldoMatteCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 11, 14, 9),
            child: Row(
              children: [
                SizedBox(
                  width: compact ? 48 : 62,
                  child: Text('DATA', style: headerStyle),
                ),
                Expanded(flex: 4, child: Text('DESCRIÇÃO', style: headerStyle)),
                if (!compact) ...[
                  Expanded(
                    flex: 2,
                    child: Text('CATEGORIA', style: headerStyle),
                  ),
                  Expanded(flex: 2, child: Text('CONTA', style: headerStyle)),
                  SizedBox(
                    width: 88,
                    child: Text('STATUS', style: headerStyle),
                  ),
                ],
                SizedBox(
                  width: compact ? 86 : 112,
                  child: Text(
                    'VALOR',
                    textAlign: TextAlign.right,
                    style: headerStyle,
                  ),
                ),
              ],
            ),
          ),
          Divider(height: 1, color: saldoHairlineBorder(context)),
          SaldoDividedList(
            dividerHeight: 1,
            children: [
              for (final item in summary.items)
                _TabularLedgerRow(
                  item: item,
                  account: summary.accountFor(item),
                  compact: compact,
                  onEdit: () => onEdit(item),
                  onPaid: () => onPaid(item),
                  onActions: () => onActions(item),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _TabularLedgerRow extends StatelessWidget {
  const _TabularLedgerRow({
    required this.item,
    required this.account,
    required this.compact,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final bool compact;
  final VoidCallback onEdit;
  final VoidCallback onPaid;
  final VoidCallback onActions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final date = TransactionsSummary.effectiveDateOf(item);
    final sign = item.isIncome
        ? '+'
        : item.isTransfer
        ? ''
        : '-';
    final valueColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? financeColors.transfer
        : colors.onSurface;
    final dotColor = account == null
        ? colors.onSurfaceVariant
        : resolveAccountDotColor(
            name: account!.name,
            isCard: account!.isCard,
            cardStyle: account!.cardStyle,
            brightness: theme.brightness,
          );
    final statusPill = StatusPill(
      statusLabel(item.status),
      statusColor(context, item.status),
      compact: true,
    );

    return InkWell(
      onTap: onEdit,
      onLongPress: onActions,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Row(
          children: [
            SizedBox(
              width: compact ? 48 : 62,
              child: Text(
                shortDate(date).substring(0, 5),
                style: SaldoTextStyles.monoMeta(
                  context,
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            Expanded(
              flex: 4,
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
                  if (compact)
                    Text(
                      '${item.category}${account != null ? ' · ${account!.name}' : ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 11,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                ],
              ),
            ),
            if (!compact) ...[
              Expanded(
                flex: 2,
                child: Text(
                  item.category,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 12.5,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ),
              Expanded(
                flex: 2,
                child: Row(
                  spacing: 6,
                  children: [
                    SaldoColorDot(color: dotColor, size: 6),
                    Expanded(
                      child: Text(
                        account?.name ?? '—',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12.5,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(
                width: 88,
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: item.status != 'paid' && !item.isCardPayment
                      ? InkWell(
                          onTap: onPaid,
                          borderRadius: BorderRadius.circular(20),
                          child: statusPill,
                        )
                      : statusPill,
                ),
              ),
            ],
            SizedBox(
              width: compact ? 86 : 112,
              child: Text(
                '$sign${money(item.amount)}',
                textAlign: TextAlign.right,
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  color: valueColor,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

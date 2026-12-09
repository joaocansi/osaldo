part of '../transactions_page.dart';

class _TransactionsTraditionalList extends StatelessWidget {
  const _TransactionsTraditionalList({
    required this.summary,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
  });

  final TransactionsSummary summary;
  final ValueChanged<FinanceTransaction> onEdit;
  final ValueChanged<FinanceTransaction> onPaid;
  final ValueChanged<FinanceTransaction> onActions;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [
        for (final group in summary.groups)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 8,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Text(
                  group.label,
                  style: SaldoTextStyles.monoMeta(
                    context,
                    fontSize: 11.5,
                    letterSpacing: 0.8,
                  ),
                ),
              ),
              SaldoMatteCard(
                padding: EdgeInsets.zero,
                child: SaldoDividedList(
                  dividerHeight: 1,
                  dividerIndent: 64,
                  children: [
                    for (final item in group.items)
                      _TransactionSwipeableRow(
                        item: item,
                        account: summary.accountFor(item),
                        onEdit: () => onEdit(item),
                        onPaid: () => onPaid(item),
                        onActions: () => onActions(item),
                      ),
                  ],
                ),
              ),
            ],
          ),
      ],
    );
  }
}

class _TransactionSwipeableRow extends StatelessWidget {
  const _TransactionSwipeableRow({
    required this.item,
    required this.account,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final VoidCallback onEdit;
  final VoidCallback onPaid;
  final VoidCallback onActions;

  @override
  Widget build(BuildContext context) {
    final tile = GestureDetector(
      onLongPress: onActions,
      child: TransactionTile(
        item: item,
        account: account,
        onTap: onEdit,
        onActions: onActions,
      ),
    );

    if (item.status == 'paid' || item.isCardPayment) return tile;

    return Dismissible(
      key: ValueKey('tx-pay-${item.id}'),
      direction: DismissDirection.startToEnd,
      confirmDismiss: (_) async {
        onPaid();
        return false;
      },
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 18),
        color: context.accentGreen.withValues(alpha: .14),
        child: Row(
          spacing: 8,
          children: [
            Icon(
              Icons.check_circle_rounded,
              color: context.accentGreen,
              size: 20,
            ),
            Text(
              'Marcar como pago',
              style: TextStyle(
                color: context.accentGreen,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
      child: tile,
    );
  }
}

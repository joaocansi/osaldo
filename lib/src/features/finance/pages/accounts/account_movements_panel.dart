import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../widgets/finance_widgets.dart';

class AccountMovementsPanel extends StatelessWidget {
  const AccountMovementsPanel({
    super.key,
    required this.account,
    required this.month,
    required this.transactions,
    required this.onOpenFullAccount,
    this.onTransfer,
    this.onTapTransaction,
  });

  final FinanceAccount account;
  final DateTime month;
  final List<FinanceTransaction> transactions;
  final VoidCallback onOpenFullAccount;
  final VoidCallback? onTransfer;
  final ValueChanged<FinanceTransaction>? onTapTransaction;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 10,
            runSpacing: 6,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Movimentações · ${account.name}',
                    style: const TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    monthLabel(month),
                    style: TextStyle(
                      fontSize: 12.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (onTransfer != null)
                    TextButton(
                      onPressed: onTransfer,
                      child: const Text('Transferir entre contas →'),
                    ),
                  TextButton(
                    onPressed: onOpenFullAccount,
                    child: const Text('Extrato completo'),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (transactions.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 20),
              child: Text(
                'Nenhuma movimentação nesta conta em ${monthLabel(month)}.',
                style: TextStyle(
                  color: colors.onSurfaceVariant,
                  fontSize: 13.5,
                ),
              ),
            )
          else
            for (var i = 0; i < transactions.length; i++) ...[
              if (i > 0)
                Divider(height: 1, color: saldoHairlineBorder(context)),
              _AccountMovementRow(
                item: transactions[i],
                account: account,
                onTap: onTapTransaction == null
                    ? null
                    : () => onTapTransaction!(transactions[i]),
              ),
            ],
        ],
      ),
    );
  }
}

class _AccountMovementRow extends StatelessWidget {
  const _AccountMovementRow({
    required this.item,
    required this.account,
    this.onTap,
  });

  final FinanceTransaction item;
  final FinanceAccount account;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final date = item.isCardPayment ? item.date : item.dueDate;
    final isIncoming =
        item.isIncome ||
        (item.isTransfer && item.targetAccountId == account.id);
    final sign = isIncoming ? '+' : '-';
    final amountColor = isIncoming ? context.accentGreen : colors.onSurface;
    final statusCol = statusColor(context, item.status);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 4),
        child: Row(
          children: [
            SizedBox(
              width: 58,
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
              child: Row(
                children: [
                  Flexible(
                    child: Text(
                      item.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  if (item.isRecurring) ...[
                    const SizedBox(width: 6),
                    Icon(
                      Icons.autorenew_rounded,
                      size: 13,
                      color: context.accentBlue,
                    ),
                  ],
                ],
              ),
            ),
            if (MediaQuery.sizeOf(context).width >= 600) ...[
              const SizedBox(width: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  item.category,
                  style: TextStyle(
                    fontSize: 11.5,
                    color: colors.onSurfaceVariant,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              StatusPill(statusLabel(item.status), statusCol, compact: true),
            ],
            const SizedBox(width: 12),
            Text(
              '$sign${money(item.amount)}',
              style: SaldoTextStyles.money(
                context,
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: amountColor,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

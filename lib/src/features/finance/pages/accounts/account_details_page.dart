import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../widgets/account_editor.dart';
import '../../widgets/finance_widgets.dart';

Future<void> accountDialog(
  BuildContext context,
  ValueChanged<FinanceAccount> onSave,
) async {
  final account = await showAccountEditor(context);
  if (account != null) onSave(account);
}

class AccountDetailsPage extends StatefulWidget {
  const AccountDetailsPage({
    super.key,
    required this.account,
    required this.transactions,
    required this.invoiceFor,
    required this.balanceFor,
    required this.onEdit,
    required this.transactionsForMonth,
  });

  final FinanceAccount account;
  final List<FinanceTransaction> transactions;
  final double Function(FinanceAccount, DateTime) invoiceFor;
  final double Function(FinanceAccount) balanceFor;
  final ValueChanged<FinanceTransaction> onEdit;
  final List<FinanceTransaction> Function(DateTime month) transactionsForMonth;

  @override
  State<AccountDetailsPage> createState() => _AccountDetailsPageState();
}

class _AccountDetailsPageState extends State<AccountDetailsPage> {
  DateTime month = monthStart(DateTime.now());

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final monthTransactions = widget.transactionsForMonth(month);
    final items =
        monthTransactions
            .where(
              (item) =>
                  (item.accountId == widget.account.id ||
                      item.targetAccountId == widget.account.id) &&
                  sameMonth(
                    item.isCardPayment ? item.date : item.dueDate,
                    month,
                  ),
            )
            .toList()
          ..sort(
            (a, b) => (b.isCardPayment ? b.date : b.dueDate).compareTo(
              a.isCardPayment ? a.date : a.dueDate,
            ),
          );
    final invoice = widget.invoiceFor(widget.account, month);
    final future = widget.transactions
        .where(
          (item) =>
              item.accountId == widget.account.id &&
              item.isExpense &&
              item.dueDate.isAfter(DateTime.now()),
        )
        .fold(0.0, (sum, item) => sum + item.amount);

    return Scaffold(
      appBar: AppBar(title: Text(widget.account.name)),
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          ResponsivePageBody(
            maxWidth: 1000,
            padding: const EdgeInsets.fromLTRB(18, 12, 18, 40),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                MonthSelector(
                  month: month,
                  onChanged: (value) => setState(() => month = value),
                ),
                const SizedBox(height: 14),
                SummaryCard(
                  label: widget.account.isCard
                      ? 'Fatura do mês'
                      : 'Saldo atual',
                  value: money(
                    widget.account.isCard
                        ? invoice
                        : widget.balanceFor(widget.account),
                  ),
                  icon: widget.account.isCard
                      ? Icons.credit_card_rounded
                      : Icons.account_balance_rounded,
                  color: FinanceColors.of(context).income,
                  footer: widget.account.isCard
                      ? '${money(widget.account.limit - future)} de limite disponível'
                      : 'considerando lançamentos pagos',
                  highlighted: true,
                ),
                if (widget.account.isCard) ...[
                  const SizedBox(height: 14),
                  ProjectionCard(
                    transactions: widget.transactions
                        .where((item) => item.accountId == widget.account.id)
                        .toList(),
                    month: month,
                  ),
                ],
                const SizedBox(height: 18),
                Text(
                  widget.account.isCard ? 'Itens da fatura' : 'Movimentações',
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                SaldoMatteCard(
                  padding: const EdgeInsets.all(10),
                  child: items.isEmpty
                      ? Padding(
                          padding: const EdgeInsets.all(18),
                          child: Text(
                            'Nenhum lançamento neste período.',
                            style: TextStyle(color: colors.onSurfaceVariant),
                          ),
                        )
                      : Column(
                          children: [
                            for (var i = 0; i < items.length; i++) ...[
                              if (i > 0)
                                Divider(
                                  height: 1,
                                  color: saldoHairlineBorder(context),
                                ),
                              InkWell(
                                onTap: () => widget.onEdit(items[i]),
                                borderRadius: BorderRadius.circular(10),
                                child: TransactionTile(
                                  item: items[i],
                                  account: widget.account,
                                ),
                              ),
                            ],
                          ],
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

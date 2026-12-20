import 'package:core/core.dart';
import 'package:flutter/material.dart';

import 'classic_palette.dart';

/// Ledger Classic detail view for both Cash Accounts AND Credit Cards
/// (replaces modern AccountDetailsPage and CardAccountDetailsPage in Classic mode).
class LedgerClassicAccountDetailsPage extends StatefulWidget {
  const LedgerClassicAccountDetailsPage({
    super.key,
    required this.account,
    required this.controller,
    required this.onEditAccount,
    required this.onNewTransaction,
    required this.onEditTransaction,
    required this.onDeleteTransaction,
    required this.onMarkPaid,
    required this.onPayInvoice,
  });

  final FinanceAccount account;
  final FinanceController controller;
  final ValueChanged<FinanceAccount> onEditAccount;
  final ValueChanged<TransactionDraft> onNewTransaction;
  final ValueChanged<FinanceTransaction> onEditTransaction;
  final void Function(FinanceTransaction, bool) onDeleteTransaction;
  final ValueChanged<FinanceTransaction> onMarkPaid;
  final ValueChanged<CardInvoiceSummary> onPayInvoice;

  @override
  State<LedgerClassicAccountDetailsPage> createState() =>
      _LedgerClassicAccountDetailsPageState();
}

class _LedgerClassicAccountDetailsPageState
    extends State<LedgerClassicAccountDetailsPage> {
  late DateTime _month;

  @override
  void initState() {
    super.initState();
    _month = widget.controller.selectedMonth;
    widget.controller.addListener(_onChanged);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_onChanged);
    super.dispose();
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final acc = widget.controller.accounts
            .where((a) => a.id == widget.account.id)
            .firstOrNull ??
        widget.account;
    final txs = widget.controller.transactions
        .where(
          (t) =>
              (t.accountId == acc.id || t.targetAccountId == acc.id) &&
              t.dueDate.year == _month.year &&
              t.dueDate.month == _month.month,
        )
        .toList()
      ..sort((a, b) => b.dueDate.compareTo(a.dueDate));

    final isCard = acc.isCard;
    final invoice = isCard ? widget.controller.invoiceSummary(acc, _month) : null;
    final balance = isCard ? 0.0 : widget.controller.accountBalance(acc);
    final available = isCard ? widget.controller.cardAvailableLimit(acc) : 0.0;

    return Scaffold(
      backgroundColor: c.bg,
      body: SafeArea(
        child: Column(
          children: [
            LedgerBar(
              children: [
                LedgerButton(
                  label: '← Voltar',
                  onTap: () => Navigator.pop(context),
                ),
                const SizedBox(width: 10),
                Text(
                  '${acc.name.toUpperCase()} · ${accountKindLabel(acc.kind).toUpperCase()}',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: c.ink,
                  ),
                ),
                const Spacer(),
                LedgerButton(
                  label: '‹',
                  onTap: () => setState(() => _month = addMonths(_month, -1)),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  child: Text(
                    monthLabel(_month),
                    style: c.mono(weight: FontWeight.w700),
                  ),
                ),
                LedgerButton(
                  label: '›',
                  onTap: () => setState(() => _month = addMonths(_month, 1)),
                ),
                const SizedBox(width: 8),
                if (isCard && invoice != null && invoice.remaining > 0) ...[
                  LedgerButton(
                    label: 'Pagar fatura',
                    primary: true,
                    onTap: () => widget.onPayInvoice(invoice),
                  ),
                  const SizedBox(width: 6),
                ],
                LedgerButton(
                  label: '+ Lançamento',
                  primary: !isCard || (invoice?.remaining ?? 0) <= 0,
                  onTap: () => widget.onNewTransaction(
                    TransactionDraft.template(
                      accountId: acc.id,
                      date: DateTime(_month.year, _month.month, 1),
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                LedgerButton(
                  label: 'Editar',
                  onTap: () => widget.onEditAccount(acc),
                ),
              ],
            ),
            // KPI Strip
            Container(
              decoration: BoxDecoration(
                color: c.rowOdd,
                border: Border(bottom: BorderSide(color: c.border)),
              ),
              child: Row(
                children: isCard
                    ? [
                        _kpi(c, 'FATURA EM ABERTO', money(invoice?.remaining ?? 0), c.red),
                        _kpi(c, 'JÁ PAGO', money(invoice?.paid ?? 0), c.green),
                        _kpi(c, 'LIMITE DISPONÍVEL', money(available), c.blue),
                        _kpi(c, 'LIMITE TOTAL', money(acc.limit), c.ink),
                        _kpi(c, 'FECH. / VENC.', 'Dia ${acc.closingDay} / Dia ${acc.dueDay}', c.muted, last: true),
                      ]
                    : [
                        _kpi(c, 'SALDO ATUAL', money(balance), balance >= 0 ? c.ink : c.red),
                        _kpi(c, 'SALDO INICIAL', money(acc.openingBalance), c.muted),
                        _kpi(c, 'LANÇAMENTOS NO MÊS', '${txs.length}', c.blue, last: true),
                      ],
              ),
            ),
            // Table Header
            Container(
              height: 28,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: c.head,
                border: Border(bottom: BorderSide(color: c.border)),
              ),
              child: Row(
                children: [
                  SizedBox(width: 82, child: Text('DATA', style: _th(c))),
                  Expanded(flex: 3, child: Text('HISTÓRICO', style: _th(c))),
                  Expanded(flex: 2, child: Text('CATEGORIA', style: _th(c))),
                  SizedBox(width: 72, child: Text('STATUS', style: _th(c))),
                  SizedBox(width: 120, child: Text('VALOR', textAlign: TextAlign.right, style: _th(c))),
                  const SizedBox(width: 64),
                ],
              ),
            ),
            Expanded(
              child: txs.isEmpty
                  ? Center(
                      child: Text(
                        'Nenhum lançamento neste mês para ${acc.name}.',
                        style: TextStyle(fontSize: 12.5, color: c.muted),
                      ),
                    )
                  : ListView.builder(
                      itemCount: txs.length,
                      itemBuilder: (context, i) {
                        final tx = txs[i];
                        final paid = tx.status == 'paid';
                        final isIn =
                            tx.isIncome || (tx.isTransfer && tx.targetAccountId == acc.id);
                        return InkWell(
                          onTap: () => widget.onEditTransaction(tx),
                          child: Container(
                            height: 32,
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            decoration: BoxDecoration(
                              color: i.isEven ? c.rowEven : c.rowOdd,
                              border: Border(bottom: BorderSide(color: c.grid)),
                            ),
                            child: Row(
                              children: [
                                SizedBox(
                                  width: 82,
                                  child: Text(shortDate(tx.dueDate), style: c.mono(size: 11.5, color: c.muted)),
                                ),
                                Expanded(
                                  flex: 3,
                                  child: Text(
                                    tx.name,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: c.ink),
                                  ),
                                ),
                                Expanded(
                                  flex: 2,
                                  child: Text(
                                    tx.category,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(fontSize: 11.5, color: c.muted),
                                  ),
                                ),
                                SizedBox(
                                  width: 72,
                                  child: InkWell(
                                    onTap: paid ? null : () => widget.onMarkPaid(tx),
                                    child: Text(
                                      paid ? 'PAGO' : 'PEND',
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w700,
                                        color: paid ? c.green : c.amber,
                                      ),
                                    ),
                                  ),
                                ),
                                SizedBox(
                                  width: 120,
                                  child: Text(
                                    '${isIn ? '+' : '-'}${money(tx.amount)}',
                                    textAlign: TextAlign.right,
                                    style: c.mono(
                                      size: 12,
                                      weight: FontWeight.w700,
                                      color: isIn ? c.green : c.red,
                                    ),
                                  ),
                                ),
                                SizedBox(
                                  width: 64,
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.end,
                                    children: [
                                      IconButton(
                                        icon: Icon(Icons.delete_outline, size: 15, color: c.muted),
                                        padding: EdgeInsets.zero,
                                        constraints: const BoxConstraints(minWidth: 26, minHeight: 26),
                                        onPressed: () => widget.onDeleteTransaction(tx, false),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  TextStyle _th(LedgerPalette c) => TextStyle(
    fontSize: 10.5,
    fontWeight: FontWeight.w700,
    color: c.muted,
  );

  Widget _kpi(
    LedgerPalette c,
    String label,
    String value,
    Color color, {
    bool last = false,
  }) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        border: last ? null : Border(right: BorderSide(color: c.grid)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: c.muted)),
          const SizedBox(height: 2),
          Text(value, style: c.mono(size: 13.5, weight: FontWeight.w700, color: color)),
        ],
      ),
    ),
  );
}

part of '../../ledger_classic_tabs.dart';

/// Ledger Classic spreadsheet view for Fixed & Installment Expenses
/// (`Fixos & Agenda`).
///
/// Filters recurring bills and active installment plans due in the selected
/// month, ordered chronologically by due day.
class LedgerClassicFixedTab extends StatefulWidget {
  const LedgerClassicFixedTab({
    super.key,
    required this.transactions,
    required this.accounts,
    required this.month,
    required this.onMonthChanged,
    required this.onNewFixed,
    required this.onEdit,
    required this.onMarkPaid,
    required this.onDelete,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final DateTime month;
  final ValueChanged<DateTime> onMonthChanged;
  final VoidCallback onNewFixed;
  final ValueChanged<FinanceTransaction> onEdit;
  final ValueChanged<FinanceTransaction> onMarkPaid;
  final Future<void> Function(FinanceTransaction, bool) onDelete;

  @override
  State<LedgerClassicFixedTab> createState() => _LedgerClassicFixedTabState();
}

class _LedgerClassicFixedTabState extends State<LedgerClassicFixedTab> {
  String _kind = 'all'; // 'all' | 'recurring' | 'installment'

  @override
  Widget build(BuildContext context) {
    final c = _ClassicTabColors.of(context);
    final accMap = {for (final a in widget.accounts) a.id: a.name};
    final rows =
        widget.transactions.where((t) {
          if (!sameMonth(t.dueDate, widget.month) || !t.isExpense) return false;
          if (!t.isRecurring && !t.isInstallment) return false;
          if (_kind == 'recurring') return t.isRecurring && !t.isInstallment;
          if (_kind == 'installment') return t.isInstallment;
          return true;
        }).toList()..sort((a, b) => a.dueDate.day.compareTo(b.dueDate.day));
    final total = rows.fold(0.0, (s, t) => s + t.amount);

    return Container(
      color: c.bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _TabToolbar(
            c: c,
            left: [
              FilledButton(
                onPressed: widget.onNewFixed,
                child: const Text('+ Novo fixo'),
              ),
              const SizedBox(width: 8),
              _TabFilterChip(
                c: c,
                label: 'Todos (${rows.length})',
                selected: _kind == 'all',
                onTap: () => setState(() => _kind = 'all'),
              ),
              _TabFilterChip(
                c: c,
                label: 'Recorrentes',
                selected: _kind == 'recurring',
                onTap: () => setState(() => _kind = 'recurring'),
              ),
              _TabFilterChip(
                c: c,
                label: 'Parcelados',
                selected: _kind == 'installment',
                onTap: () => setState(() => _kind = 'installment'),
              ),
              const SizedBox(width: 12),
              Text(
                'Comprometido: ${money(total)}',
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: c.ink,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ],
            right: _InlineMonthStepper(
              c: c,
              month: widget.month,
              onChanged: widget.onMonthChanged,
            ),
          ),
          Expanded(
            child: _ResponsiveSheet(
              minWidth: 1120,
              header: _SheetHeader(
                c: c,
                cells: const [
                  (label: 'VENC.', flex: 1, right: false),
                  (label: 'STATUS', flex: 1, right: false),
                  (label: 'DESCRIÇÃO', flex: 4, right: false),
                  (label: 'TIPO', flex: 2, right: false),
                  (label: 'CATEGORIA', flex: 2, right: false),
                  (label: 'CONTA', flex: 2, right: false),
                  (label: 'VALOR', flex: 2, right: true),
                  (label: 'AÇÕES', flex: 3, right: true),
                ],
              ),
              body: rows.isEmpty
                  ? Center(
                      child: Text(
                        'Nenhum gasto fixo ou parcelado neste mês.',
                        style: TextStyle(color: c.muted, fontSize: 13),
                      ),
                    )
                  : ListView.builder(
                      itemCount: rows.length,
                      itemBuilder: (_, i) {
                        final tx = rows[i];
                        final paid = tx.status == 'paid';
                        return InkWell(
                          onDoubleTap: () => widget.onEdit(tx),
                          child: Container(
                            decoration: BoxDecoration(
                              color: i.isOdd ? c.rowOdd : c.rowEven,
                              border: Border(
                                bottom: BorderSide(color: c.grid),
                              ),
                            ),
                            child: Row(
                              children: [
                                _Cell(
                                  c,
                                  'Dia ${tx.dueDate.day.toString().padLeft(2, '0')}',
                                  flex: 1,
                                  color: c.muted,
                                ),
                                _Cell(
                                  c,
                                  paid ? 'PAGO' : 'PEND',
                                  flex: 1,
                                  bold: true,
                                  color: paid ? c.green : c.amber,
                                ),
                                _Cell(c, tx.name, flex: 4, bold: true),
                                _Cell(
                                  c,
                                  tx.isInstallment
                                      ? 'Parcela ${tx.installmentNumber}/${tx.installmentCount}'
                                      : 'Fixo mensal',
                                  flex: 2,
                                  color: c.muted,
                                ),
                                _Cell(c, tx.category, flex: 2, color: c.muted),
                                _Cell(
                                  c,
                                  accMap[tx.accountId] ?? '—',
                                  flex: 2,
                                  color: c.muted,
                                ),
                                _Cell(
                                  c,
                                  '-${money(tx.amount)}',
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                  color: c.red,
                                ),
                                Expanded(
                                  flex: 3,
                                  child: Padding(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                    ),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.end,
                                      spacing: 4,
                                      children: [
                                        if (!paid)
                                          _MiniAction(
                                            c,
                                            'Pagar',
                                            () => widget.onMarkPaid(tx),
                                            accent: true,
                                          ),
                                        _MiniAction(
                                          c,
                                          'Editar',
                                          () => widget.onEdit(tx),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ),
        ],
      ),
    );
  }
}

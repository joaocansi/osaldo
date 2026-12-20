part of '../../ledger_classic_tabs.dart';

/// Ledger Classic spreadsheet view for Monthly Category Budgets (`Orçamento`).
///
/// Compares each category's configured spending ceiling against actual month
/// expenses and surfaces `OK`, `ATENÇÃO` (>= 80%), or `ESTOURADO` (> 100%).
class LedgerClassicBudgetsTab extends StatelessWidget {
  const LedgerClassicBudgetsTab({
    super.key,
    required this.budgets,
    required this.transactions,
    required this.month,
    required this.onMonthChanged,
    required this.onDeleteBudget,
    required this.onCreateBudget,
    required this.onEditBudget,
  });

  final List<FinanceBudget> budgets;
  final List<FinanceTransaction> transactions;
  final DateTime month;
  final ValueChanged<DateTime> onMonthChanged;
  final ValueChanged<FinanceBudget> onDeleteBudget;
  final VoidCallback onCreateBudget;
  final ValueChanged<FinanceBudget> onEditBudget;

  @override
  Widget build(BuildContext context) {
    final c = _ClassicTabColors.of(context);
    final spentByCat = <String, double>{};
    for (final tx in transactions) {
      if (tx.isExpense && sameMonth(tx.dueDate, month)) {
        spentByCat[tx.category] = (spentByCat[tx.category] ?? 0) + tx.amount;
      }
    }
    return Container(
      color: c.bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _TabToolbar(
            c: c,
            left: [
              Text(
                'ORÇAMENTO POR CATEGORIA (${budgets.length} METAS)',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: c.ink,
                ),
              ),
              const SizedBox(width: 12),
              FilledButton(
                onPressed: onCreateBudget,
                child: const Text('+ Nova meta'),
              ),
            ],
            right: _InlineMonthStepper(
              c: c,
              month: month,
              onChanged: onMonthChanged,
            ),
          ),
          Expanded(
            child: _ResponsiveSheet(
              minWidth: 1120,
              header: _SheetHeader(
                c: c,
                cells: const [
                  (label: 'CATEGORIA', flex: 3, right: false),
                  (label: 'LIMITE', flex: 2, right: true),
                  (label: 'GASTO NO MÊS', flex: 2, right: true),
                  (label: 'RESTANTE', flex: 2, right: true),
                  (label: '% USO', flex: 1, right: true),
                  (label: 'SITUAÇÃO', flex: 2, right: true),
                  (label: 'AÇÕES', flex: 3, right: true),
                ],
              ),
              body: budgets.isEmpty
                  ? Center(
                      child: Text(
                        'Nenhuma meta de orçamento definida.',
                        style: TextStyle(color: c.muted, fontSize: 13),
                      ),
                    )
                  : ListView.builder(
                      itemCount: budgets.length,
                      itemBuilder: (_, i) {
                        final b = budgets[i];
                        final spent = spentByCat[b.category] ?? 0.0;
                        final remaining = b.limit - spent;
                        final pct = b.limit > 0
                            ? (spent / b.limit * 100).round()
                            : 0;
                        final over = remaining < 0;
                        return InkWell(
                          onTap: () => onEditBudget(b),
                          child: Container(
                            decoration: BoxDecoration(
                              color: i.isOdd ? c.rowOdd : c.rowEven,
                              border: Border(
                                bottom: BorderSide(color: c.grid),
                              ),
                            ),
                            child: Row(
                              children: [
                                _Cell(c, b.category, flex: 3, bold: true),
                                _Cell(c, money(b.limit), flex: 2, right: true),
                                _Cell(
                                  c,
                                  money(spent),
                                  flex: 2,
                                  right: true,
                                  color: over ? c.red : c.ink,
                                ),
                                _Cell(
                                  c,
                                  money(remaining),
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                  color: over ? c.red : c.green,
                                ),
                                _Cell(
                                  c,
                                  '$pct%',
                                  flex: 1,
                                  right: true,
                                  bold: true,
                                  color: over
                                      ? c.red
                                      : (pct >= 80 ? c.amber : c.blue),
                                ),
                                _Cell(
                                  c,
                                  over
                                      ? 'ESTOURADO'
                                      : (pct >= 80 ? 'ATENÇÃO' : 'OK'),
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                  color: over
                                      ? c.red
                                      : (pct >= 80 ? c.amber : c.green),
                                ),
                                Expanded(
                                  flex: 3,
                                  child: Padding(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                    ),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.end,
                                      spacing: 6,
                                      children: [
                                        _MiniAction(
                                          c,
                                          'Editar',
                                          () => onEditBudget(b),
                                        ),
                                        _MiniAction(
                                          c,
                                          'Excluir',
                                          () => onDeleteBudget(b),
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

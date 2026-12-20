part of '../../ledger_classic_tabs.dart';

/// Ledger Classic spreadsheet view for Cash Accounts (`Contas`).
///
/// Displays balance, monthly inflows/outflows, net month delta, and end-of-month
/// projection per account, filterable by account category (`accountKindLabel`).
class LedgerClassicAccountsTab extends StatefulWidget {
  const LedgerClassicAccountsTab({
    super.key,
    required this.summary,
    required this.month,
    required this.onMonthChanged,
    required this.onCreateAccount,
    required this.onTransfer,
    required this.onOpenAccount,
    required this.onEditAccount,
    required this.onDeleteAccount,
  });

  final CashAccountsSummary summary;
  final DateTime month;
  final ValueChanged<DateTime> onMonthChanged;
  final VoidCallback onCreateAccount;
  final VoidCallback? onTransfer;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final ValueChanged<FinanceAccount> onEditAccount;
  final ValueChanged<FinanceAccount> onDeleteAccount;

  @override
  State<LedgerClassicAccountsTab> createState() =>
      _LedgerClassicAccountsTabState();
}

class _LedgerClassicAccountsTabState extends State<LedgerClassicAccountsTab> {
  String? _kindFilter;

  @override
  Widget build(BuildContext context) {
    final c = _ClassicTabColors.of(context);
    final rows = widget.summary.filteredByKind(_kindFilter);
    return Container(
      color: c.bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _TabToolbar(
            c: c,
            left: [
              FilledButton(
                onPressed: widget.onCreateAccount,
                child: const Text('+ Nova conta'),
              ),
              if (widget.onTransfer != null)
                OutlinedButton(
                  onPressed: widget.onTransfer,
                  child: const Text('⇄ Transferir'),
                ),
              const SizedBox(width: 8),
              _TabFilterChip(
                c: c,
                label: 'Todas (${widget.summary.overviews.length})',
                selected: _kindFilter == null,
                onTap: () => setState(() => _kindFilter = null),
              ),
              for (final k in widget.summary.availableKinds)
                _TabFilterChip(
                  c: c,
                  label: accountKindLabel(k),
                  selected: _kindFilter == k,
                  onTap: () => setState(() => _kindFilter = k),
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
              minWidth: 1320,
              header: _SheetHeader(
                c: c,
                cells: const [
                  (label: 'CONTA', flex: 3, right: false),
                  (label: 'CATEGORIA', flex: 2, right: false),
                  (label: 'SALDO ATUAL', flex: 2, right: true),
                  (label: 'ENTRADAS', flex: 2, right: true),
                  (label: 'SAÍDAS', flex: 2, right: true),
                  (label: 'VARIAÇÃO MÊS', flex: 2, right: true),
                  (label: 'PROJETADO', flex: 2, right: true),
                  (label: 'AÇÕES', flex: 3, right: true),
                ],
              ),
              body: rows.isEmpty
                  ? Center(
                      child: Text(
                        'Nenhuma conta cadastrada.',
                        style: TextStyle(color: c.muted, fontSize: 13),
                      ),
                    )
                  : ListView.builder(
                      itemCount: rows.length,
                      itemBuilder: (_, i) {
                        final item = rows[i];
                        return InkWell(
                          onTap: () => widget.onOpenAccount(item.account),
                          child: Container(
                            decoration: BoxDecoration(
                              color: i.isOdd ? c.rowOdd : c.rowEven,
                              border: Border(
                                bottom: BorderSide(color: c.grid),
                              ),
                            ),
                            child: Row(
                              children: [
                                _Cell(c, item.account.name, flex: 3, bold: true),
                                _Cell(
                                  c,
                                  item.kindLabel,
                                  flex: 2,
                                  color: c.muted,
                                ),
                                _Cell(
                                  c,
                                  money(item.balance),
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                ),
                                _Cell(
                                  c,
                                  item.monthIncome > 0
                                      ? '+${money(item.monthIncome)}'
                                      : 'R\$ 0,00',
                                  flex: 2,
                                  right: true,
                                  color: item.monthIncome > 0
                                      ? c.green
                                      : c.muted,
                                ),
                                _Cell(
                                  c,
                                  item.monthExpense > 0
                                      ? '-${money(item.monthExpense)}'
                                      : 'R\$ 0,00',
                                  flex: 2,
                                  right: true,
                                  color: item.monthExpense > 0
                                      ? c.red
                                      : c.muted,
                                ),
                                _Cell(
                                  c,
                                  '${item.netMonthDelta >= 0 ? '+' : ''}${money(item.netMonthDelta)}',
                                  flex: 2,
                                  right: true,
                                  color: item.netMonthDelta > 0
                                      ? c.green
                                      : (item.netMonthDelta < 0
                                            ? c.red
                                            : c.muted),
                                ),
                                _Cell(
                                  c,
                                  money(item.projectedBalance),
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                  color: c.blue,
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
                                        _MiniAction(
                                          c,
                                          'Extrato',
                                          () => widget.onOpenAccount(
                                            item.account,
                                          ),
                                        ),
                                        _MiniAction(
                                          c,
                                          'Editar',
                                          () => widget.onEditAccount(
                                            item.account,
                                          ),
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

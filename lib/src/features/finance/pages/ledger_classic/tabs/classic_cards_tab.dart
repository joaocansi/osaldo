part of '../../ledger_classic_tabs.dart';

/// Ledger Classic spreadsheet view for Credit Cards (`Cartões`).
///
/// Summarizes billing cycle, total limit, committed usage, available limit,
/// utilization percentage, and open invoice per card with direct Pay/Edit
/// actions.
class LedgerClassicCardsTab extends StatelessWidget {
  const LedgerClassicCardsTab({
    super.key,
    required this.summary,
    required this.month,
    required this.onMonthChanged,
    required this.onCreateCard,
    required this.onOpenCard,
    required this.onEditCard,
    required this.onPayCard,
  });

  final CreditCardsSummary summary;
  final DateTime month;
  final ValueChanged<DateTime> onMonthChanged;
  final VoidCallback onCreateCard;
  final ValueChanged<FinanceAccount> onOpenCard;
  final ValueChanged<FinanceAccount> onEditCard;
  final void Function(FinanceAccount, CardInvoiceSummary) onPayCard;

  @override
  Widget build(BuildContext context) {
    final c = _ClassicTabColors.of(context);
    final rows = summary.overviews;
    return Container(
      color: c.bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _TabToolbar(
            c: c,
            left: [
              FilledButton(
                onPressed: onCreateCard,
                child: const Text('+ Novo cartão'),
              ),
              const SizedBox(width: 12),
              Text(
                'Faturas abertas: ${money(summary.totalOpenInvoices)}   ·   '
                'Disponível: ${money(summary.totalAvailableLimit)}   ·   '
                'Uso geral: ${(summary.overallUsageRatio * 100).toStringAsFixed(1)}%',
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: c.muted,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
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
                  (label: 'CARTÃO', flex: 3, right: false),
                  (label: 'CICLO', flex: 2, right: false),
                  (label: 'LIMITE TOTAL', flex: 2, right: true),
                  (label: 'USADO', flex: 2, right: true),
                  (label: 'DISPONÍVEL', flex: 2, right: true),
                  (label: '% USO', flex: 1, right: true),
                  (label: 'FATURA ATUAL', flex: 2, right: true),
                  (label: 'AÇÕES', flex: 3, right: true),
                ],
              ),
              body: rows.isEmpty
                  ? Center(
                      child: Text(
                        'Nenhum cartão cadastrado.',
                        style: TextStyle(color: c.muted, fontSize: 13),
                      ),
                    )
                  : ListView.builder(
                      itemCount: rows.length,
                      itemBuilder: (_, i) {
                        final item = rows[i];
                        final card = item.card;
                        return InkWell(
                          onTap: () => onOpenCard(card),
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
                                  card.lastFourDigits?.isNotEmpty == true
                                      ? '${card.name} ••${card.lastFourDigits}'
                                      : card.name,
                                  flex: 3,
                                  bold: true,
                                ),
                                _Cell(
                                  c,
                                  'Fecha ${card.closingDay} · Vence ${card.dueDay}',
                                  flex: 2,
                                  color: c.muted,
                                ),
                                _Cell(
                                  c,
                                  money(card.limit),
                                  flex: 2,
                                  right: true,
                                ),
                                _Cell(
                                  c,
                                  money(item.usedTotal),
                                  flex: 2,
                                  right: true,
                                ),
                                _Cell(
                                  c,
                                  money(item.availableLimit),
                                  flex: 2,
                                  right: true,
                                  color: c.green,
                                ),
                                _Cell(
                                  c,
                                  '${item.usedPercent}%',
                                  flex: 1,
                                  right: true,
                                  bold: true,
                                  color: item.usedPercent >= 80
                                      ? c.red
                                      : (item.usedPercent >= 50
                                            ? c.amber
                                            : c.blue),
                                ),
                                _Cell(
                                  c,
                                  money(item.invoice.remaining),
                                  flex: 2,
                                  right: true,
                                  bold: true,
                                  color: item.invoice.remaining > 0
                                      ? c.red
                                      : c.muted,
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
                                        if (item.canPay)
                                          _MiniAction(
                                            c,
                                            'Pagar',
                                            () => onPayCard(card, item.invoice),
                                            accent: true,
                                          ),
                                        _MiniAction(
                                          c,
                                          'Editar',
                                          () => onEditCard(card),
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

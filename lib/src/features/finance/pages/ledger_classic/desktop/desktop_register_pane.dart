part of '../../ledger_classic_desktop_shell.dart';

/// Main accounting register table (`Razão de Lançamentos`) with sortable date
/// header, one-click `PEND` → `PAGO` toggle, running balance column, and
/// horizontal spreadsheet scroll below 980px.
extension _DesktopRegisterPane on _LedgerClassicDesktopShellState {
  Widget _buildRegisterPane({
    required _LedgerPalette p,
    required List<(FinanceTransaction tx, double runningBalance)> rows,
    required Map<String, FinanceAccount> accById,
    required double openingBase,
  }) => Container(
    color: p.rowEven,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _PaneHeader(
          palette: p,
          left:
              'RAZÃO DE LANÇAMENTOS — ${monthLabel(widget.month).toUpperCase()} (${rows.length} REGISTROS)',
          right: 'Saldo Base: ${money(openingBase)}',
        ),
        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              // Keep columns readable on narrow desktop windows by allowing
              // horizontal scrolling below the minimum comfortable table width.
              final tableWidth = constraints.maxWidth > 980
                  ? constraints.maxWidth
                  : 980.0;
              return SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: SizedBox(
                  width: tableWidth,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildRegisterHeader(p),
                      Expanded(
                        child: rows.isEmpty
                            ? Center(
                                child: Text(
                                  'Nenhum lançamento encontrado para os filtros atuais.',
                                  style: TextStyle(color: p.muted, fontSize: 13),
                                ),
                              )
                            : ListView.builder(
                                itemCount: rows.length,
                                itemBuilder: (_, idx) => _buildRegisterRow(
                                  p: p,
                                  idx: idx,
                                  tx: rows[idx].$1,
                                  running: rows[idx].$2,
                                  accById: accById,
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
      ],
    ),
  );

  /// Column headers row for the accounting register.
  Widget _buildRegisterHeader(_LedgerPalette p) => Container(
    decoration: BoxDecoration(
      color: p.subHead,
      border: Border(bottom: BorderSide(color: p.border)),
    ),
    child: Row(
      children: [
        InkWell(
          onTap: () => _update(() => _sortAscending = !_sortAscending),
          child: _Th(
            palette: p,
            text: _sortAscending ? 'DATA ▲' : 'DATA ▼',
            width: 86,
          ),
        ),
        _Th(palette: p, text: 'VENC.', width: 64),
        _Th(palette: p, text: 'STATUS', width: 70),
        Expanded(flex: 4, child: _Th(palette: p, text: 'DESCRIÇÃO')),
        _Th(palette: p, text: 'CATEGORIA', width: 126),
        _Th(palette: p, text: 'CONTA', width: 132),
        _Th(palette: p, text: 'DÉBITO (-)', width: 112, alignRight: true),
        _Th(palette: p, text: 'CRÉDITO (+)', width: 112, alignRight: true),
        _Th(palette: p, text: 'SALDO ACUM.', width: 122, alignRight: true),
        _Th(palette: p, text: '', width: 62, last: true),
      ],
    ),
  );

  /// Single dense row in the accounting register.
  Widget _buildRegisterRow({
    required _LedgerPalette p,
    required int idx,
    required FinanceTransaction tx,
    required double running,
    required Map<String, FinanceAccount> accById,
  }) {
    final selected = _selectedTxId == tx.id;
    final bg = selected ? p.rowSelected : (idx.isOdd ? p.rowOdd : p.rowEven);
    final isDebit = tx.isExpense || tx.isCardPayment;
    final isCredit = tx.isIncome;
    final accName = accById[tx.accountId]?.name ?? '—';
    final isPaid = tx.status == 'paid';

    return InkWell(
      onTap: () => _update(() => _selectedTxId = tx.id),
      onDoubleTap: () => widget.onEditTransaction(tx),
      child: Container(
        decoration: BoxDecoration(
          color: bg,
          border: Border(bottom: BorderSide(color: p.gridLine)),
        ),
        child: Row(
          children: [
            _Td(
              palette: p,
              text:
                  '${tx.date.day.toString().padLeft(2, '0')}/${tx.date.month.toString().padLeft(2, '0')}/${tx.date.year.toString().substring(2)}',
              width: 86,
              color: p.muted,
            ),
            _Td(
              palette: p,
              text:
                  '${tx.dueDate.day.toString().padLeft(2, '0')}/${tx.dueDate.month.toString().padLeft(2, '0')}',
              width: 64,
              color: p.muted,
            ),
            SizedBox(
              width: 70,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
                child: GestureDetector(
                  onTap: isPaid ? null : () => widget.onMarkPaid(tx),
                  child: Container(
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(vertical: 2.5),
                    decoration: BoxDecoration(
                      color: isPaid ? p.badgePaidBg : p.badgePendBg,
                      border: Border.all(
                        color: isPaid ? p.badgePaidBorder : p.badgePendBorder,
                      ),
                      borderRadius: BorderRadius.circular(3),
                    ),
                    child: Text(
                      isPaid ? 'PAGO' : 'PEND',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: isPaid ? p.green : p.amber,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            Expanded(
              flex: 4,
              child: _Td(
                palette: p,
                text: tx.isRecurring
                    ? '${tx.name} [Fixo]'
                    : tx.isInstallment
                    ? '${tx.name} [${tx.installmentNumber}/${tx.installmentCount}]'
                    : tx.name,
                bold: isCredit,
              ),
            ),
            _Td(palette: p, text: tx.category, width: 126, color: p.muted),
            _Td(palette: p, text: accName, width: 132, color: p.muted),
            _Td(
              palette: p,
              text: isDebit ? _fmtNum(tx.amount) : '—',
              width: 112,
              alignRight: true,
              bold: isDebit,
              color: isDebit ? p.red : p.muted,
            ),
            _Td(
              palette: p,
              text: isCredit ? _fmtNum(tx.amount) : '—',
              width: 112,
              alignRight: true,
              bold: isCredit,
              color: isCredit ? p.green : p.muted,
            ),
            _Td(
              palette: p,
              text: _fmtNum(running),
              width: 122,
              alignRight: true,
            ),
            SizedBox(
              width: 62,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    tooltip: 'Editar',
                    visualDensity: VisualDensity.compact,
                    constraints: const BoxConstraints.tightFor(
                      width: 26,
                      height: 26,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () => widget.onEditTransaction(tx),
                    icon: Icon(Icons.edit_outlined, size: 14.5, color: p.muted),
                  ),
                  IconButton(
                    tooltip: 'Excluir',
                    visualDensity: VisualDensity.compact,
                    constraints: const BoxConstraints.tightFor(
                      width: 26,
                      height: 26,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () => widget.onDeleteTransaction(tx, false),
                    icon: Icon(
                      Icons.delete_outline_rounded,
                      size: 14.5,
                      color: p.muted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

part of '../../ledger_classic_desktop_shell.dart';

/// Left-hand Chart of Accounts sidebar (`Plano de Contas`) showing Assets,
/// Credit Card Liabilities, and Fixed Monthly Commitments.
///
/// Single-clicking an account filters the main register pane; double-clicking
/// opens its dedicated Ledger Classic detail page.
extension _DesktopAccountTree on _LedgerClassicDesktopShellState {
  Widget _buildAccountTree({
    required _LedgerPalette p,
    required List<FinanceAccount> cashAccounts,
    required List<FinanceAccount> cards,
    required CashAccountsSummary cashSummary,
    required CreditCardsSummary cardsSummary,
    required double netWorth,
    required List<FinanceTransaction> fixedMonth,
    required double fixedTotal,
  }) => Container(
    decoration: BoxDecoration(
      color: p.treeBg,
      border: Border(right: BorderSide(color: p.border)),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _PaneHeader(palette: p, left: 'PLANO DE CONTAS', right: money(netWorth)),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.only(bottom: 12),
            children: [
              _TreeRow(
                palette: p,
                label: 'Todas as contas',
                value: _fmtNum(cashSummary.totalBalance),
                selected: _selectedAccountId == null,
                indent: 12,
                onTap: () => _update(() => _selectedAccountId = null),
              ),
              _TreeSection(
                palette: p,
                label: '▾ ATIVOS (CONTAS)',
                value: _fmtNum(cashSummary.totalBalance),
              ),
              for (final acc in cashAccounts)
                _TreeRow(
                  palette: p,
                  label: acc.name,
                  value: _fmtNum(widget.balanceFor(acc)),
                  selected: _selectedAccountId == acc.id,
                  onTap: () => _update(
                    () => _selectedAccountId =
                        _selectedAccountId == acc.id ? null : acc.id,
                  ),
                  onDoubleTap: () => widget.onOpenAccount(acc),
                ),
              _TreeSection(
                palette: p,
                label: '▾ PASSIVOS (CARTÕES)',
                value: '-${_fmtNum(cardsSummary.totalOpenInvoices)}',
                valueColor: cardsSummary.totalOpenInvoices > 0 ? p.red : p.ink,
              ),
              for (final card in cards)
                _TreeRow(
                  palette: p,
                  label: card.lastFourDigits?.isNotEmpty == true
                      ? '${card.name} ••${card.lastFourDigits}'
                      : card.name,
                  value:
                      '-${_fmtNum(widget.invoiceSummaryFor(card, widget.month).remaining)}',
                  valueColor: p.red,
                  selected: _selectedAccountId == card.id,
                  onTap: () => _update(
                    () => _selectedAccountId =
                        _selectedAccountId == card.id ? null : card.id,
                  ),
                  onDoubleTap: () => widget.onOpenAccount(card),
                ),
              _TreeSection(
                palette: p,
                label: '▾ FIXOS DO MÊS (${fixedMonth.length})',
                value: _fmtNum(fixedTotal),
              ),
              for (final f in fixedMonth.take(12))
                _TreeRow(
                  palette: p,
                  label:
                      '${f.dueDate.day.toString().padLeft(2, '0')}/${f.dueDate.month.toString().padLeft(2, '0')} · ${f.name}',
                  value: _fmtNum(f.amount),
                  onTap: () => widget.onEditTransaction(f),
                ),
            ],
          ),
        ),
      ],
    ),
  );
}

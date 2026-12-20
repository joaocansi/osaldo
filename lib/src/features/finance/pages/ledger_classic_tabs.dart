import 'package:core/core.dart';
import 'package:flutter/material.dart';

/// Shared classic hairline table helpers for Ledger Classic secondary tabs
/// (Contas, Cartões, Fixos & Agenda, Orçamento).
class _ClassicTabColors {
  const _ClassicTabColors({
    required this.bg,
    required this.toolbar,
    required this.head,
    required this.rowEven,
    required this.rowOdd,
    required this.border,
    required this.grid,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.blue,
    required this.amber,
  });

  factory _ClassicTabColors.of(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return dark
        ? const _ClassicTabColors(
            bg: Color(0xff0B0E14),
            toolbar: Color(0xff131822),
            head: Color(0xff141A24),
            rowEven: Color(0xff0C1017),
            rowOdd: Color(0xff10141D),
            border: Color(0xff273042),
            grid: Color(0xff1B2230),
            ink: Color(0xffE8ECF4),
            muted: Color(0xff929CAE),
            green: Color(0xff34D399),
            red: Color(0xffF87171),
            blue: Color(0xff60A5FA),
            amber: Color(0xffFBBF24),
          )
        : const _ClassicTabColors(
            bg: Color(0xffFFFFFF),
            toolbar: Color(0xffF5F7FA),
            head: Color(0xffEEF2F6),
            rowEven: Color(0xffFFFFFF),
            rowOdd: Color(0xffF9FAFB),
            border: Color(0xffBFC7D2),
            grid: Color(0xffE5E7EB),
            ink: Color(0xff111827),
            muted: Color(0xff4B5563),
            green: Color(0xff047857),
            red: Color(0xffB91C1C),
            blue: Color(0xff1D4ED8),
            amber: Color(0xffB45309),
          );
  }

  final Color bg, toolbar, head, rowEven, rowOdd, border, grid;
  final Color ink, muted, green, red, blue, amber;
}

/// Classic dense spreadsheet view for Contas.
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
                            border: Border(bottom: BorderSide(color: c.grid)),
                          ),
                          child: Row(
                            children: [
                              _Cell(c, item.account.name, flex: 3, bold: true),
                              _Cell(c, item.kindLabel, flex: 2, color: c.muted),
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
                                color: item.monthIncome > 0 ? c.green : c.muted,
                              ),
                              _Cell(
                                c,
                                item.monthExpense > 0
                                    ? '-${money(item.monthExpense)}'
                                    : 'R\$ 0,00',
                                flex: 2,
                                right: true,
                                color: item.monthExpense > 0 ? c.red : c.muted,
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
                                        () =>
                                            widget.onOpenAccount(item.account),
                                      ),
                                      _MiniAction(
                                        c,
                                        'Editar',
                                        () =>
                                            widget.onEditAccount(item.account),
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

/// Classic dense spreadsheet view for Cartões de Crédito.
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
                            border: Border(bottom: BorderSide(color: c.grid)),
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
                              _Cell(c, money(card.limit), flex: 2, right: true),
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

/// Classic dense spreadsheet view for Fixos & Parcelas.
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
  String _kind = 'all'; // all | recurring | installment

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
                            border: Border(bottom: BorderSide(color: c.grid)),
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

/// Classic dense spreadsheet view for Orçamento.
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
              minWidth: 820,
              header: _SheetHeader(
                c: c,
                cells: const [
                  (label: 'CATEGORIA', flex: 3, right: false),
                  (label: 'LIMITE', flex: 2, right: true),
                  (label: 'GASTO NO MÊS', flex: 2, right: true),
                  (label: 'RESTANTE', flex: 2, right: true),
                  (label: '% USO', flex: 1, right: true),
                  (label: 'SITUAÇÃO', flex: 2, right: true),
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
                            border: Border(bottom: BorderSide(color: c.grid)),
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
                              IconButton(
                                tooltip: 'Excluir meta',
                                icon: Icon(
                                  Icons.delete_outline,
                                  size: 15,
                                  color: c.muted,
                                ),
                                padding: EdgeInsets.zero,
                                constraints: const BoxConstraints(
                                  minWidth: 28,
                                  minHeight: 28,
                                ),
                                onPressed: () => onDeleteBudget(b),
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

class _TabToolbar extends StatelessWidget {
  const _TabToolbar({required this.c, required this.left, required this.right});
  final _ClassicTabColors c;
  final List<Widget> left;
  final Widget right;

  @override
  Widget build(BuildContext context) => Container(
    height: 44,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: c.toolbar,
      border: Border(bottom: BorderSide(color: c.border)),
    ),
    child: Row(
      children: [
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(spacing: 6, children: left),
          ),
        ),
        const SizedBox(width: 8),
        right,
      ],
    ),
  );
}

class _InlineMonthStepper extends StatelessWidget {
  const _InlineMonthStepper({
    required this.c,
    required this.month,
    required this.onChanged,
  });
  final _ClassicTabColors c;
  final DateTime month;
  final ValueChanged<DateTime> onChanged;

  @override
  Widget build(BuildContext context) => Row(
    spacing: 4,
    children: [
      OutlinedButton(
        onPressed: () => onChanged(addMonths(month, -1)),
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(30, 30),
          padding: EdgeInsets.zero,
        ),
        child: const Text('‹'),
      ),
      Container(
        height: 30,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: c.rowEven,
          border: Border.all(color: c.border),
          borderRadius: BorderRadius.circular(3),
        ),
        child: Text(
          monthLabel(month),
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: c.ink,
          ),
        ),
      ),
      OutlinedButton(
        onPressed: () => onChanged(addMonths(month, 1)),
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(30, 30),
          padding: EdgeInsets.zero,
        ),
        child: const Text('›'),
      ),
    ],
  );
}

class _TabFilterChip extends StatelessWidget {
  const _TabFilterChip({
    required this.c,
    required this.label,
    required this.selected,
    required this.onTap,
  });
  final _ClassicTabColors c;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      height: 28,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: selected ? c.ink : c.rowEven,
        border: Border.all(color: selected ? c.ink : c.border),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: selected ? c.bg : c.muted,
        ),
      ),
    ),
  );
}

class _ResponsiveSheet extends StatelessWidget {
  const _ResponsiveSheet({
    required this.minWidth,
    required this.header,
    required this.body,
  });

  final double minWidth;
  final Widget header;
  final Widget body;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth > minWidth
          ? constraints.maxWidth
          : minWidth;
      return SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SizedBox(
          width: w,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              header,
              Expanded(child: body),
            ],
          ),
        ),
      );
    },
  );
}

class _SheetHeader extends StatelessWidget {
  const _SheetHeader({required this.c, required this.cells});
  final _ClassicTabColors c;
  final List<({String label, int flex, bool right})> cells;

  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(
      color: c.head,
      border: Border(bottom: BorderSide(color: c.border)),
    ),
    child: Row(
      children: [
        for (var i = 0; i < cells.length; i++)
          Expanded(
            flex: cells[i].flex,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
              decoration: BoxDecoration(
                border: i == cells.length - 1
                    ? null
                    : Border(right: BorderSide(color: c.grid)),
              ),
              child: Text(
                cells[i].label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: cells[i].right ? TextAlign.right : TextAlign.left,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  color: c.muted,
                  letterSpacing: 0.35,
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

class _Cell extends StatelessWidget {
  const _Cell(
    this.c,
    this.text, {
    required this.flex,
    this.right = false,
    this.bold = false,
    this.color,
  });
  final _ClassicTabColors c;
  final String text;
  final int flex;
  final bool right;
  final bool bold;
  final Color? color;

  @override
  Widget build(BuildContext context) => Expanded(
    flex: flex,
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        border: Border(right: BorderSide(color: c.grid)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: right ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 13,
          fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
          color: color ?? c.ink,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    ),
  );
}

class _MiniAction extends StatelessWidget {
  const _MiniAction(this.c, this.label, this.onTap, {this.accent = false});
  final _ClassicTabColors c;
  final String label;
  final VoidCallback onTap;
  final bool accent;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: accent ? c.green.withValues(alpha: .14) : c.toolbar,
        border: Border.all(
          color: accent ? c.green.withValues(alpha: .5) : c.border,
        ),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w700,
          color: accent ? c.green : c.ink,
        ),
      ),
    ),
  );
}

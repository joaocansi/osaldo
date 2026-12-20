import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'ledger_classic_modules.dart';

part 'ledger_classic/desktop/desktop_account_tree.dart';
part 'ledger_classic/desktop/desktop_bottom_analytics.dart';
part 'ledger_classic/desktop/desktop_chrome.dart';
part 'ledger_classic/desktop/desktop_palette.dart';
part 'ledger_classic/desktop/desktop_register_pane.dart';

/// Projected financial summary for a single month in the 4-month table.
typedef _MonthlyProjectionRow = ({
  DateTime month,
  double income,
  double expense,
  double fixed,
  double net,
  double endBalance,
});

/// Aggregated expense metrics split by month period (days 1-10, 11-20, 21-31)
/// and ranked by spending category.
typedef _SpendingBreakdown = ({
  double totalExpense,
  List<double> periodTotals,
  List<int> periodCounts,
  List<MapEntry<String, ({int count, double total})>> topCategories,
});

/// Theme-aware (Light + Dark) Ledger Classic desktop shell.
///
/// Hosts the high-density accounting register ("Razão") alongside every Saldo
/// module (Contas, Cartões, Fixos & Agenda, Orçamento, Análises, Consultas,
/// and Configurações) under a unified keyboard-driven desktop menu and toolbar.
///
/// Layout responsibilities are split across part files in
/// `ledger_classic/desktop/`:
/// - `desktop_chrome.dart`: menu bar, toolbar, KPI strip, status bar.
/// - `desktop_account_tree.dart`: collapsible Assets/Liabilities/Fixed tree.
/// - `desktop_register_pane.dart`: scrollable register table + running balance.
/// - `desktop_bottom_analytics.dart`: 4-month projection & concentration split.
/// - `desktop_palette.dart`: light/dark color tokens and atomic table cells.
class LedgerClassicDesktopShell extends StatefulWidget {
  const LedgerClassicDesktopShell({
    super.key,
    required this.dark,
    required this.accounts,
    required this.transactions,
    required this.month,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onMonthChanged,
    required this.onToggleTheme,
    required this.onNewTransaction,
    required this.onAIQuickEntry,
    required this.onEditTransaction,
    required this.onDeleteTransaction,
    required this.onMarkPaid,
    required this.onAddAccount,
    required this.onOpenAccount,
    required this.onPayCard,
    required this.moduleBuilder,
    this.syncStatusLabel = 'SQLite local · 100% offline',
  });

  final bool dark;
  final List<FinanceAccount> accounts;
  final List<FinanceTransaction> transactions;
  final DateTime month;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<DateTime> onMonthChanged;
  final VoidCallback onToggleTheme;
  final ValueChanged<TransactionDraft?> onNewTransaction;
  final VoidCallback onAIQuickEntry;
  final ValueChanged<FinanceTransaction> onEditTransaction;
  final Future<void> Function(FinanceTransaction, bool) onDeleteTransaction;
  final ValueChanged<FinanceTransaction> onMarkPaid;
  final VoidCallback onAddAccount;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final void Function(FinanceAccount card, CardInvoiceSummary invoice) onPayCard;
  final Widget Function(String tabId) moduleBuilder;
  final String syncStatusLabel;

  @override
  State<LedgerClassicDesktopShell> createState() =>
      _LedgerClassicDesktopShellState();
}

class _LedgerClassicDesktopShellState extends State<LedgerClassicDesktopShell> {
  static const _tabular = [FontFeature.tabularFigures()];

  /// Top-level desktop navigation tabs mapped to `Alt+1` through `Alt+8`.
  static const _tabs = [
    (id: 'ledger', label: 'Razão', shortcut: '1'),
    (id: 'accounts', label: 'Contas', shortcut: '2'),
    (id: 'cards', label: 'Cartões', shortcut: '3'),
    (id: 'fixed', label: 'Fixos & Agenda', shortcut: '4'),
    (id: 'budgets', label: 'Orçamento', shortcut: '5'),
    (id: 'analytics', label: 'Análises', shortcut: '6'),
    (id: 'assistant', label: 'Consultas', shortcut: '7'),
    (id: 'settings', label: 'Configurações', shortcut: '8'),
  ];

  bool _showNarrowTree = false;
  bool _showBottomDrawer = false;
  int _bottomNarrowTab = 0;
  String _activeTab = 'ledger';
  String? _selectedAccountId;
  String _statusFilter = 'all';
  String _query = '';
  String? _selectedTxId;
  bool _sortAscending = true;
  final _searchCtrl = TextEditingController();
  final _searchFocus = FocusNode();

  /// Wrapper so extensions in part files can trigger state updates cleanly.
  void _update(VoidCallback fn) => setState(fn);

  @override
  void dispose() {
    _searchCtrl.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  /// Formats a numeric value without the leading `R$ ` prefix for dense table
  /// cells where the column header already implies BRL currency.
  String _fmtNum(double v) => money(v).replaceFirst('R\$ ', '');

  /// Exports the currently filtered ledger rows to the clipboard as a
  /// semicolon-delimited CSV compatible with Brazilian Excel/LibreOffice.
  Future<void> _exportCsv(List<FinanceTransaction> rows) async {
    final accMap = {for (final a in widget.accounts) a.id: a.name};
    final buf = StringBuffer(
      'data;vencimento;status;descricao;categoria;conta;tipo;valor\n',
    );
    for (final t in rows) {
      buf.writeln(
        '${shortDate(t.date)};${shortDate(t.dueDate)};${t.status};'
        '${t.name.replaceAll(';', ',')};${t.category};'
        '${accMap[t.accountId] ?? t.accountId};${t.type};'
        '${t.amount.toStringAsFixed(2)}',
      );
    }
    await Clipboard.setData(ClipboardData(text: buf.toString()));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('CSV com ${rows.length} lançamentos copiado.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  /// Filters month transactions by active account, payment status, and search
  /// query, then computes the cumulative running balance row by row.
  ({
    List<FinanceTransaction> filtered,
    List<(FinanceTransaction tx, double runningBalance)> rows,
    double openingBase,
  })
  _computeRunningLedger({
    required List<FinanceTransaction> monthTx,
    required Map<String, FinanceAccount> accById,
    required CashAccountsSummary cashSummary,
  }) {
    final q = _query.trim().toLowerCase();
    final filtered = monthTx.where((t) {
      if (_selectedAccountId != null &&
          t.accountId != _selectedAccountId &&
          t.targetAccountId != _selectedAccountId) {
        return false;
      }
      if (_statusFilter == 'paid' && t.status != 'paid') return false;
      if (_statusFilter == 'pending' && t.status == 'paid') return false;
      if (q.isNotEmpty) {
        final accName = accById[t.accountId]?.name.toLowerCase() ?? '';
        return t.name.toLowerCase().contains(q) ||
            t.category.toLowerCase().contains(q) ||
            accName.contains(q);
      }
      return true;
    }).toList(growable: false);

    // Derive the opening base so cumulative values reflect the account's start
    // of month (or current balance when filtering a single account).
    final openingBase = _selectedAccountId == null
        ? cashSummary.totalBalance - cashSummary.totalNetMonthDelta
        : (accById[_selectedAccountId] != null
              ? widget.balanceFor(accById[_selectedAccountId]!)
              : 0.0);

    var running = openingBase;
    final rows = <(FinanceTransaction tx, double runningBalance)>[];
    for (final tx in filtered) {
      if (tx.isIncome) {
        running += tx.amount;
      } else if (tx.isExpense || tx.isCardPayment) {
        running -= tx.amount;
      } else if (tx.isTransfer && _selectedAccountId != null) {
        if (tx.targetAccountId == _selectedAccountId) running += tx.amount;
        if (tx.accountId == _selectedAccountId) running -= tx.amount;
      }
      rows.add((tx, running));
    }
    return (filtered: filtered, rows: rows, openingBase: openingBase);
  }

  /// Builds the 4-month numerical cash-flow projection starting from the
  /// currently selected month. Month 0 anchors to `projectedAfterCards`.
  List<_MonthlyProjectionRow> _computeProjections({
    required double currentCashBalance,
    required double projectedAfterCards,
  }) {
    final months = List.generate(4, (i) => addMonths(widget.month, i));
    var cumBalance = currentCashBalance;
    final rows = <_MonthlyProjectionRow>[];
    for (var i = 0; i < months.length; i++) {
      final m = months[i];
      final mTx = widget.transactions.where(
        (t) => sameMonth(t.dueDate, m) && !t.isCardPayment,
      );
      final inc = mTx.where((t) => t.isIncome).fold(0.0, (s, t) => s + t.amount);
      final exp = mTx
          .where((t) => t.isExpense)
          .fold(0.0, (s, t) => s + t.amount);
      final fix = mTx
          .where((t) => t.isExpense && (t.isRecurring || t.isInstallment))
          .fold(0.0, (s, t) => s + t.amount);
      final net = inc - exp;
      cumBalance = i == 0 ? projectedAfterCards : cumBalance + net;
      rows.add((
        month: m,
        income: inc,
        expense: exp,
        fixed: fix,
        net: net,
        endBalance: cumBalance,
      ));
    }
    return rows;
  }

  /// Groups expenses into three month buckets (days 1-10, 11-20, 21-31) and
  /// computes a descending category ranking for the bottom analytics pane.
  _SpendingBreakdown _computeSpendingBreakdown(
    List<FinanceTransaction> monthTx,
  ) {
    final expenses = monthTx
        .where((t) => t.isExpense)
        .toList(growable: false);
    final totalExpense = expenses.fold(0.0, (s, t) => s + t.amount);
    final periodTotals = [0.0, 0.0, 0.0];
    final periodCounts = [0, 0, 0];
    final catMap = <String, ({int count, double total})>{};

    for (final tx in expenses) {
      final idx = tx.date.day <= 10 ? 0 : (tx.date.day <= 20 ? 1 : 2);
      periodTotals[idx] += tx.amount;
      periodCounts[idx] += 1;
      final prev = catMap[tx.category];
      catMap[tx.category] = (
        count: (prev?.count ?? 0) + 1,
        total: (prev?.total ?? 0) + tx.amount,
      );
    }
    final topCategories = catMap.entries.toList()
      ..sort((a, b) => b.value.total.compareTo(a.value.total));

    return (
      totalExpense: totalExpense,
      periodTotals: periodTotals,
      periodCounts: periodCounts,
      topCategories: topCategories,
    );
  }

  /// Global desktop keyboard shortcut map (`F2`, `F3`, `F4`/`Ctrl+K`, `Ctrl+F`,
  /// and `Alt+1`..`Alt+8`).
  Map<ShortcutActivator, VoidCallback> _buildShortcuts(
    List<FinanceAccount> cashAccounts,
  ) => {
    const SingleActivator(LogicalKeyboardKey.f2): () =>
        widget.onNewTransaction(null),
    const SingleActivator(LogicalKeyboardKey.f3): () {
      if (cashAccounts.length >= 2) {
        widget.onNewTransaction(
          TransactionDraft.template(
            type: 'transfer',
            accountId: cashAccounts.first.id,
          ),
        );
      }
    },
    const SingleActivator(LogicalKeyboardKey.f4): widget.onAIQuickEntry,
    const SingleActivator(LogicalKeyboardKey.keyK, control: true):
        widget.onAIQuickEntry,
    const SingleActivator(LogicalKeyboardKey.keyK, meta: true):
        widget.onAIQuickEntry,
    const SingleActivator(LogicalKeyboardKey.keyF, control: true): () {
      setState(() => _activeTab = 'ledger');
      _searchFocus.requestFocus();
    },
    for (var i = 0; i < _tabs.length; i++)
      SingleActivator(
        LogicalKeyboardKey(LogicalKeyboardKey.digit1.keyId + i),
        alt: true,
      ): () => setState(() => _activeTab = _tabs[i].id),
  };

  @override
  Widget build(BuildContext context) {
    final p = _LedgerPalette.of(widget.dark);
    final cashAccounts = widget.accounts
        .where((a) => !a.isCard)
        .toList(growable: false);
    final cards = widget.accounts
        .where((a) => a.isCard)
        .toList(growable: false);
    final accById = {for (final a in widget.accounts) a.id: a};

    final cashSummary = CashAccountsSummary.compute(
      cashAccounts: cashAccounts,
      transactions: widget.transactions,
      month: widget.month,
      balanceFor: widget.balanceFor,
    );
    final cardsSummary = CreditCardsSummary.compute(
      cards: cards,
      transactions: widget.transactions,
      month: widget.month,
      invoiceSummaryFor: widget.invoiceSummaryFor,
      availableFor: widget.availableFor,
    );

    final netWorth = cashSummary.totalBalance - cardsSummary.totalOpenInvoices;
    final projectedAfterCards =
        cashSummary.totalProjectedBalance - cardsSummary.totalOpenInvoices;
    final marginPct = cashSummary.totalMonthIncome > 0
        ? ((cashSummary.totalNetMonthDelta / cashSummary.totalMonthIncome) *
                  100)
              .toStringAsFixed(1)
              .replaceAll('.', ',')
        : '0,0';

    final monthTx =
        widget.transactions
            .where(
              (t) =>
                  sameMonth(t.isCardPayment ? t.date : t.dueDate, widget.month),
            )
            .toList()
          ..sort(
            (a, b) => _sortAscending
                ? a.date.compareTo(b.date)
                : b.date.compareTo(a.date),
          );

    final fixedMonth = monthTx
        .where((t) => t.isExpense && (t.isRecurring || t.isInstallment))
        .toList(growable: false);
    final fixedTotal = fixedMonth.fold(0.0, (s, t) => s + t.amount);

    final ledger = _computeRunningLedger(
      monthTx: monthTx,
      accById: accById,
      cashSummary: cashSummary,
    );
    final projRows = _computeProjections(
      currentCashBalance: cashSummary.totalBalance,
      projectedAfterCards: projectedAfterCards,
    );
    final breakdown = _computeSpendingBreakdown(monthTx);

    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: widget.dark),
      child: CallbackShortcuts(
        bindings: _buildShortcuts(cashAccounts),
        child: Focus(
          autofocus: true,
          child: Scaffold(
            backgroundColor: p.canvas,
            body: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _buildMenuBar(p),
                if (_activeTab == 'ledger') ...[
                  _buildToolbar(p, cashAccounts, ledger.filtered),
                  _buildKpiStrip(
                    p: p,
                    cashSummary: cashSummary,
                    cardsSummary: cardsSummary,
                    marginPct: marginPct,
                    projectedAfterCards: projectedAfterCards,
                  ),
                  Expanded(
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        // Dock side account tree and bottom analytics only when
                        // the window has room for full unclipped tables; below
                        // 1260px they collapse into smooth slide-over drawers.
                        final dockTree = constraints.maxWidth >= 1260;
                        final dockBottom =
                            constraints.maxWidth >= 1260 &&
                            constraints.maxHeight >= 520;
                        final treeOpen = !dockTree && _showNarrowTree;
                        final bottomOpen = !dockBottom && _showBottomDrawer;
                        final treeWidth = constraints.maxWidth < 400
                            ? constraints.maxWidth * 0.82
                            : 272.0;
                        final drawerHeight = (constraints.maxHeight * 0.65)
                            .clamp(210.0, 260.0);

                        final treeWidget = _buildAccountTree(
                          p: p,
                          cashAccounts: cashAccounts,
                          cards: cards,
                          cashSummary: cashSummary,
                          cardsSummary: cardsSummary,
                          netWorth: netWorth,
                          fixedMonth: fixedMonth,
                          fixedTotal: fixedTotal,
                        );

                        final bottomWidget = _buildBottomSplit(
                          p: p,
                          projRows: projRows,
                          pTotals: breakdown.periodTotals,
                          pCounts: breakdown.periodCounts,
                          totalExp: breakdown.totalExpense,
                          topCats: breakdown.topCategories.take(2).toList(),
                          onClose: !dockBottom
                              ? () => _update(() => _showBottomDrawer = false)
                              : null,
                        );

                        return Stack(
                          children: [
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                if (dockTree)
                                  SizedBox(width: 272, child: treeWidget),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Expanded(
                                        child: _buildRegisterPane(
                                          p: p,
                                          rows: ledger.rows,
                                          accById: accById,
                                          openingBase: ledger.openingBase,
                                        ),
                                      ),
                                      if (dockBottom)
                                        SizedBox(
                                          height: 240,
                                          child: bottomWidget,
                                        ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            if (!dockTree || !dockBottom)
                              IgnorePointer(
                                ignoring: !(treeOpen || bottomOpen),
                                child: GestureDetector(
                                  onTap: () => _update(() {
                                    _showNarrowTree = false;
                                    _showBottomDrawer = false;
                                  }),
                                  child: AnimatedOpacity(
                                    duration: const Duration(milliseconds: 180),
                                    opacity: (treeOpen || bottomOpen) ? 1 : 0,
                                    child: Container(
                                      color: Colors.black.withValues(
                                        alpha: widget.dark ? 0.45 : 0.18,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            if (!dockTree)
                              AnimatedPositioned(
                                duration: const Duration(milliseconds: 200),
                                curve: Curves.easeOutCubic,
                                top: 0,
                                bottom: 0,
                                left: treeOpen ? 0 : -(treeWidth + 12),
                                width: treeWidth,
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    boxShadow: treeOpen
                                        ? [
                                            BoxShadow(
                                              color: Colors.black.withValues(
                                                alpha: widget.dark ? 0.5 : 0.16,
                                              ),
                                              blurRadius: 14,
                                              offset: const Offset(4, 0),
                                            ),
                                          ]
                                        : null,
                                  ),
                                  child: treeWidget,
                                ),
                              ),
                            if (!dockBottom)
                              AnimatedPositioned(
                                duration: const Duration(milliseconds: 200),
                                curve: Curves.easeOutCubic,
                                left: 0,
                                right: 0,
                                bottom: bottomOpen ? 0 : -(drawerHeight + 12),
                                height: drawerHeight,
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    boxShadow: bottomOpen
                                        ? [
                                            BoxShadow(
                                              color: Colors.black.withValues(
                                                alpha: widget.dark ? 0.5 : 0.18,
                                              ),
                                              blurRadius: 16,
                                              offset: const Offset(0, -4),
                                            ),
                                          ]
                                        : null,
                                  ),
                                  child: bottomWidget,
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ),
                ] else
                  Expanded(child: widget.moduleBuilder(_activeTab)),
                _buildStatusBar(p),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

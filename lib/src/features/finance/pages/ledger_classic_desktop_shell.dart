import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'ledger_classic_modules.dart';

/// Complete, theme-aware (Light + Dark) Ledger Classic desktop shell.
/// Connects the dense accounting register ("Razão") with every real module of
/// Saldo (Contas, Cartões, Fixos & Agenda, Orçamento, Análises, Assistente IA
/// and Configurações) under a unified classic desktop menu + toolbar.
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

class _LedgerPalette {
  const _LedgerPalette({
    required this.canvas,
    required this.chrome,
    required this.toolbar,
    required this.treeBg,
    required this.paneHead,
    required this.subHead,
    required this.rowOdd,
    required this.rowEven,
    required this.rowSelected,
    required this.border,
    required this.gridLine,
    required this.inputBg,
    required this.primaryBtnBg,
    required this.primaryBtnFg,
    required this.primaryBtnBorder,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.blue,
    required this.amber,
    required this.badgePaidBg,
    required this.badgePaidBorder,
    required this.badgePendBg,
    required this.badgePendBorder,
  });

  factory _LedgerPalette.of(bool dark) => dark
      ? const _LedgerPalette(
          canvas: Color(0xff0B0E14),
          chrome: Color(0xff10141C),
          toolbar: Color(0xff131822),
          treeBg: Color(0xff0E121A),
          paneHead: Color(0xff181F2C),
          subHead: Color(0xff141A24),
          rowOdd: Color(0xff10141D),
          rowEven: Color(0xff0C1017),
          rowSelected: Color(0xff1A2842),
          border: Color(0xff273042),
          gridLine: Color(0xff1B2230),
          inputBg: Color(0xff0A0D13),
          primaryBtnBg: Color(0xffF4F5F7),
          primaryBtnFg: Color(0xff0C0F14),
          primaryBtnBorder: Color(0xffF4F5F7),
          ink: Color(0xffE8ECF4),
          muted: Color(0xff929CAE),
          green: Color(0xff34D399),
          red: Color(0xffF87171),
          blue: Color(0xff60A5FA),
          amber: Color(0xffFBBF24),
          badgePaidBg: Color(0xff0F2920),
          badgePaidBorder: Color(0xff1E5E46),
          badgePendBg: Color(0xff2B210E),
          badgePendBorder: Color(0xff6E4F16),
        )
      : const _LedgerPalette(
          canvas: Color(0xffDFE3E8),
          chrome: Color(0xffEAEFF4),
          toolbar: Color(0xffF5F7FA),
          treeBg: Color(0xffF8FAFC),
          paneHead: Color(0xffE5EAF0),
          subHead: Color(0xffEEF2F6),
          rowOdd: Color(0xffF9FAFB),
          rowEven: Color(0xffFFFFFF),
          rowSelected: Color(0xffDBEAFE),
          border: Color(0xffBFC7D2),
          gridLine: Color(0xffE5E7EB),
          inputBg: Color(0xffFFFFFF),
          primaryBtnBg: Color(0xff1E3A5F),
          primaryBtnFg: Color(0xffFFFFFF),
          primaryBtnBorder: Color(0xff152943),
          ink: Color(0xff111827),
          muted: Color(0xff4B5563),
          green: Color(0xff047857),
          red: Color(0xffB91C1C),
          blue: Color(0xff1D4ED8),
          amber: Color(0xffB45309),
          badgePaidBg: Color(0xffECFDF5),
          badgePaidBorder: Color(0xffA7F3D0),
          badgePendBg: Color(0xffFFFBEB),
          badgePendBorder: Color(0xffFDE68A),
        );

  final Color canvas;
  final Color chrome;
  final Color toolbar;
  final Color treeBg;
  final Color paneHead;
  final Color subHead;
  final Color rowOdd;
  final Color rowEven;
  final Color rowSelected;
  final Color border;
  final Color gridLine;
  final Color inputBg;
  final Color primaryBtnBg;
  final Color primaryBtnFg;
  final Color primaryBtnBorder;
  final Color ink;
  final Color muted;
  final Color green;
  final Color red;
  final Color blue;
  final Color amber;
  final Color badgePaidBg;
  final Color badgePaidBorder;
  final Color badgePendBg;
  final Color badgePendBorder;
}

class _LedgerClassicDesktopShellState extends State<LedgerClassicDesktopShell> {
  static const _tabular = [FontFeature.tabularFigures()];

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

  String _activeTab = 'ledger';
  String? _selectedAccountId;
  String _statusFilter = 'all';
  String _query = '';
  String? _selectedTxId;
  bool _sortAscending = true;
  final _searchCtrl = TextEditingController();
  final _searchFocus = FocusNode();

  @override
  void dispose() {
    _searchCtrl.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  String _fmtNum(double v) => money(v).replaceFirst('R\$ ', '');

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

    final q = _query.trim().toLowerCase();
    final filteredTx = monthTx.where((t) {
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

    final openingBase = _selectedAccountId == null
        ? cashSummary.totalBalance - cashSummary.totalNetMonthDelta
        : (accById[_selectedAccountId] != null
              ? widget.balanceFor(accById[_selectedAccountId]!)
              : 0.0);
    var running = openingBase;
    final ledgerRows = <(FinanceTransaction tx, double runningBalance)>[];
    for (final tx in filteredTx) {
      if (tx.isIncome) {
        running += tx.amount;
      } else if (tx.isExpense || tx.isCardPayment) {
        running -= tx.amount;
      } else if (tx.isTransfer && _selectedAccountId != null) {
        if (tx.targetAccountId == _selectedAccountId) running += tx.amount;
        if (tx.accountId == _selectedAccountId) running -= tx.amount;
      }
      ledgerRows.add((tx, running));
    }

    final projMonths = List.generate(4, (i) => addMonths(widget.month, i));
    var cumBalance = cashSummary.totalBalance;
    final projRows =
        <
          ({
            DateTime month,
            double income,
            double expense,
            double fixed,
            double net,
            double endBalance,
          })
        >[];
    for (var i = 0; i < projMonths.length; i++) {
      final m = projMonths[i];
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
      projRows.add((
        month: m,
        income: inc,
        expense: exp,
        fixed: fix,
        net: net,
        endBalance: cumBalance,
      ));
    }

    final expenses = monthTx
        .where((t) => t.isExpense)
        .toList(growable: false);
    final totalExp = expenses.fold(0.0, (s, t) => s + t.amount);
    final pTotals = [0.0, 0.0, 0.0];
    final pCounts = [0, 0, 0];
    final catMap = <String, ({int count, double total})>{};
    for (final tx in expenses) {
      final idx = tx.date.day <= 10 ? 0 : (tx.date.day <= 20 ? 1 : 2);
      pTotals[idx] += tx.amount;
      pCounts[idx] += 1;
      final prev = catMap[tx.category];
      catMap[tx.category] = (
        count: (prev?.count ?? 0) + 1,
        total: (prev?.total ?? 0) + tx.amount,
      );
    }
    final topCats = catMap.entries.toList()
      ..sort((a, b) => b.value.total.compareTo(a.value.total));

    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: widget.dark),
      child: CallbackShortcuts(
      bindings: {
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
      },
      child: Focus(
        autofocus: true,
        child: Scaffold(
          backgroundColor: p.canvas,
          body: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _buildMenuBar(p),
              if (_activeTab == 'ledger') ...[
                _buildToolbar(p, cashAccounts, filteredTx),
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
                      final wideTree = constraints.maxWidth >= 1040;
                      final showTree = wideTree || _showNarrowTree;
                      final showBottom = constraints.maxHeight >= 460;
                      final wideBottom = constraints.maxWidth >= 820;
                      return Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (showTree)
                            SizedBox(
                              width: wideTree ? 280 : 230,
                              child: _buildAccountTree(
                                p: p,
                                cashAccounts: cashAccounts,
                                cards: cards,
                                cashSummary: cashSummary,
                                cardsSummary: cardsSummary,
                                netWorth: netWorth,
                                fixedMonth: fixedMonth,
                                fixedTotal: fixedTotal,
                              ),
                            ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Expanded(
                                  child: _buildRegisterPane(
                                    p: p,
                                    rows: ledgerRows,
                                    accById: accById,
                                    openingBase: openingBase,
                                  ),
                                ),
                                if (showBottom)
                                  SizedBox(
                                    height: 240,
                                    child: _buildBottomSplit(
                                      p: p,
                                      projRows: projRows,
                                      pTotals: pTotals,
                                      pCounts: pCounts,
                                      totalExp: totalExp,
                                      topCats: topCats.take(2).toList(),
                                      showRightPanel: wideBottom,
                                    ),
                                  ),
                              ],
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

  Widget _buildMenuBar(_LedgerPalette p) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth;
      final compactLabels = w < 1340;
      final visibleCount = w >= 1340
          ? _tabs.length
          : (w >= 920 ? 5 : (w >= 720 ? 4 : 3));
      final visibleTabs = _tabs.take(visibleCount).toList();
      final overflowTabs = _tabs.skip(visibleCount).toList();
      final overflowActive = overflowTabs.any((t) => t.id == _activeTab);

      String labelFor(({String id, String label, String shortcut}) tab) {
        if (!compactLabels) return tab.label;
        return switch (tab.id) {
          'fixed' => 'Fixos',
          'settings' => 'Config.',
          _ => tab.label,
        };
      }

      return Container(
        height: 36,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: p.chrome,
          border: Border(bottom: BorderSide(color: p.border)),
        ),
        child: Row(
          children: [
            Text(
              'Saldo',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 14,
                color: p.ink,
                letterSpacing: -0.3,
              ),
            ),
            SizedBox(width: compactLabels ? 10 : 16),
            Expanded(
              child: Row(
                children: [
                  for (final tab in visibleTabs)
                    InkWell(
                      onTap: () => setState(() => _activeTab = tab.id),
                      child: Container(
                        height: 36,
                        padding: EdgeInsets.symmetric(
                          horizontal: compactLabels ? 8 : 12,
                        ),
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: _activeTab == tab.id
                              ? p.toolbar
                              : Colors.transparent,
                          border: Border(
                            bottom: BorderSide(
                              color: _activeTab == tab.id
                                  ? (widget.dark
                                        ? const Color(0xffC9AA78)
                                        : p.primaryBtnBg)
                                  : Colors.transparent,
                              width: 2.2,
                            ),
                          ),
                        ),
                        child: Text(
                          labelFor(tab),
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: _activeTab == tab.id
                                ? FontWeight.w700
                                : FontWeight.w500,
                            color: _activeTab == tab.id ? p.ink : p.muted,
                          ),
                        ),
                      ),
                    ),
                  if (overflowTabs.isNotEmpty)
                    Flexible(
                      child: PopupMenuButton<String>(
                      tooltip: 'Mais abas',
                      position: PopupMenuPosition.under,
                      onSelected: (id) => setState(() => _activeTab = id),
                      itemBuilder: (_) => [
                        for (final tab in overflowTabs)
                          PopupMenuItem(
                            value: tab.id,
                            height: 34,
                            child: Text(
                              '${tab.label} (Alt+${tab.shortcut})',
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: _activeTab == tab.id
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                              ),
                            ),
                          ),
                      ],
                      child: Container(
                        height: 36,
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        decoration: BoxDecoration(
                          color: overflowActive
                              ? p.toolbar
                              : Colors.transparent,
                          border: Border(
                            bottom: BorderSide(
                              color: overflowActive
                                  ? (widget.dark
                                        ? const Color(0xffC9AA78)
                                        : p.primaryBtnBg)
                                  : Colors.transparent,
                              width: 2.2,
                            ),
                          ),
                        ),
                        child: Center(
                          widthFactor: 1,
                          child: Text(
                            overflowActive
                                ? '${labelFor(overflowTabs.firstWhere((t) => t.id == _activeTab))} ▾'
                                : 'Mais ▾',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: overflowActive
                                  ? FontWeight.w700
                                  : FontWeight.w600,
                              color: overflowActive ? p.ink : p.muted,
                            ),
                          ),
                        ),
                      ),
                    ),
                    ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            _ClassicBtn(
              palette: p,
              label: w < 720
                  ? (widget.dark ? '☀' : '☾')
                  : (widget.dark ? '☀ Claro' : '☾ Escuro'),
              onTap: widget.onToggleTheme,
            ),
          ],
        ),
      );
    },
  );

  Widget _buildToolbar(
    _LedgerPalette p,
    List<FinanceAccount> cashAccounts,
    List<FinanceTransaction> filteredTx,
  ) => Container(
    height: 44,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: p.toolbar,
      border: Border(bottom: BorderSide(color: p.border)),
    ),
    child: Row(
      children: [
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                if (MediaQuery.sizeOf(context).width < 1040) ...[
                  _ClassicBtn(
                    palette: p,
                    label: _showNarrowTree ? '◂ Contas' : '▸ Contas',
                    onTap: () =>
                        setState(() => _showNarrowTree = !_showNarrowTree),
                  ),
                  const SizedBox(width: 6),
                ],
                _ClassicBtn(
                  palette: p,
                  label: '+ Novo (F2)',
                  primary: true,
                  onTap: () => widget.onNewTransaction(null),
                ),
                const SizedBox(width: 6),
                _ClassicBtn(
                  palette: p,
                  label: 'Comando (Ctrl+K)',
                  onTap: widget.onAIQuickEntry,
                ),
                const SizedBox(width: 6),
                _ClassicBtn(
                  palette: p,
                  label: '⇄ Transferir (F3)',
                  onTap: cashAccounts.length < 2
                      ? null
                      : () => widget.onNewTransaction(
                          TransactionDraft.template(
                            type: 'transfer',
                            accountId: cashAccounts.first.id,
                          ),
                        ),
                ),
                const SizedBox(width: 6),
                _ClassicBtn(
                  palette: p,
                  label: '+ Conta',
                  onTap: widget.onAddAccount,
                ),
                Container(
                  width: 1,
                  height: 22,
                  color: p.border,
                  margin: const EdgeInsets.symmetric(horizontal: 10),
                ),
                _ClassicBtn(
                  palette: p,
                  label: '‹',
                  onTap: () =>
                      widget.onMonthChanged(addMonths(widget.month, -1)),
                ),
                const SizedBox(width: 4),
                Container(
                  height: 30,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: p.inputBg,
                    border: Border.all(color: p.border),
                    borderRadius: BorderRadius.circular(3),
                  ),
                  child: Text(
                    monthLabel(widget.month),
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: p.ink,
                    ),
                  ),
                ),
                const SizedBox(width: 4),
                _ClassicBtn(
                  palette: p,
                  label: '›',
                  onTap: () =>
                      widget.onMonthChanged(addMonths(widget.month, 1)),
                ),
                const SizedBox(width: 8),
                _ClassicBtn(
                  palette: p,
                  label: _statusFilter == 'all'
                      ? 'Status: Todos ▾'
                      : _statusFilter == 'pending'
                      ? 'Status: Pendentes ▾'
                      : 'Status: Pagos ▾',
                  onTap: () => setState(() {
                    _statusFilter = switch (_statusFilter) {
                      'all' => 'pending',
                      'pending' => 'paid',
                      _ => 'all',
                    };
                  }),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 10),
        SizedBox(
          width: MediaQuery.sizeOf(context).width < 820 ? 140 : 200,
          height: 30,
          child: TextField(
            controller: _searchCtrl,
            focusNode: _searchFocus,
            onChanged: (v) => setState(() => _query = v),
            style: TextStyle(fontSize: 12.5, color: p.ink),
            decoration: InputDecoration(
              hintText: 'Filtrar descrição, categoria…',
              hintStyle: TextStyle(fontSize: 12, color: p.muted),
              isDense: true,
              filled: true,
              fillColor: p.inputBg,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 10,
                vertical: 6,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(3),
                borderSide: BorderSide(color: p.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(3),
                borderSide: BorderSide(color: p.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(3),
                borderSide: BorderSide(color: p.blue, width: 1.5),
              ),
            ),
          ),
        ),
        const SizedBox(width: 6),
        _ClassicBtn(
          palette: p,
          label: 'CSV',
          onTap: filteredTx.isEmpty ? null : () => _exportCsv(filteredTx),
        ),
      ],
    ),
  );

  Widget _buildKpiStrip({
    required _LedgerPalette p,
    required CashAccountsSummary cashSummary,
    required CreditCardsSummary cardsSummary,
    required String marginPct,
    required double projectedAfterCards,
  }) => LayoutBuilder(
    builder: (context, constraints) {
      final compact = constraints.maxWidth < 960;
      final firstRow = [
        _KpiCell(
          palette: p,
          label: 'SALDO DISPONÍVEL',
          value: money(cashSummary.totalBalance),
          sub: '${cashSummary.overviews.length} contas ativas',
        ),
        _KpiCell(
          palette: p,
          label: 'ENTRADAS',
          value: '+${money(cashSummary.totalMonthIncome)}',
          valueColor: p.green,
          sub: cashSummary.totalPlannedInflow > 0
              ? '${money(cashSummary.totalPlannedInflow)} a receber'
              : 'Receitas do mês',
        ),
        _KpiCell(
          palette: p,
          label: 'SAÍDAS',
          value: '-${money(cashSummary.totalMonthExpense)}',
          valueColor: p.red,
          sub: cashSummary.totalPlannedOutflow > 0
              ? '${money(cashSummary.totalPlannedOutflow)} a pagar'
              : 'Sem pendentes',
          last: compact,
        ),
      ];
      final secondRow = [
        _KpiCell(
          palette: p,
          label: 'FATURAS ABERTAS',
          value: money(cardsSummary.totalOpenInvoices),
          valueColor: cardsSummary.totalOpenInvoices > 0 ? p.red : p.ink,
          sub:
              '${cardsSummary.overviews.length} cartões · ${(cardsSummary.overallUsageRatio * 100).round()}% limite',
        ),
        _KpiCell(
          palette: p,
          label: 'RESULTADO LÍQUIDO',
          value:
              '${cashSummary.totalNetMonthDelta >= 0 ? '+' : ''}${money(cashSummary.totalNetMonthDelta)}',
          valueColor: cashSummary.totalNetMonthDelta >= 0 ? p.green : p.red,
          sub: 'Margem $marginPct% no mês',
        ),
        _KpiCell(
          palette: p,
          label: 'PROJETADO FIM MÊS',
          value: money(projectedAfterCards),
          valueColor: p.blue,
          sub: 'Após pendentes + faturas',
          last: true,
        ),
      ];
      return Container(
        decoration: BoxDecoration(
          color: p.rowEven,
          border: Border(bottom: BorderSide(color: p.border)),
        ),
        child: compact
            ? Column(
                children: [
                  Container(
                    decoration: BoxDecoration(
                      border: Border(bottom: BorderSide(color: p.gridLine)),
                    ),
                    child: Row(children: firstRow),
                  ),
                  Row(children: secondRow),
                ],
              )
            : Row(children: [...firstRow, ...secondRow]),
      );
    },
  );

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
                onTap: () => setState(() => _selectedAccountId = null),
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
                  onTap: () => setState(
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
                  onTap: () => setState(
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
                      Container(
                        decoration: BoxDecoration(
                          color: p.subHead,
                          border: Border(bottom: BorderSide(color: p.border)),
                        ),
                        child: Row(
                          children: [
                            InkWell(
                              onTap: () => setState(
                                () => _sortAscending = !_sortAscending,
                              ),
                              child: _Th(
                                palette: p,
                                text: _sortAscending ? 'DATA ▲' : 'DATA ▼',
                                width: 86,
                              ),
                            ),
                            _Th(palette: p, text: 'VENC.', width: 64),
                            _Th(palette: p, text: 'STATUS', width: 70),
                            Expanded(
                              flex: 4,
                              child: _Th(palette: p, text: 'DESCRIÇÃO'),
                            ),
                            _Th(palette: p, text: 'CATEGORIA', width: 126),
                            _Th(palette: p, text: 'CONTA', width: 132),
                            _Th(
                              palette: p,
                              text: 'DÉBITO (-)',
                              width: 112,
                              alignRight: true,
                            ),
                            _Th(
                              palette: p,
                              text: 'CRÉDITO (+)',
                              width: 112,
                              alignRight: true,
                            ),
                            _Th(
                              palette: p,
                              text: 'SALDO ACUM.',
                              width: 122,
                              alignRight: true,
                            ),
                            _Th(palette: p, text: '', width: 62, last: true),
                          ],
                        ),
                      ),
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
                  itemBuilder: (_, idx) {
                    final (tx, running) = rows[idx];
                    final selected = _selectedTxId == tx.id;
                    final bg = selected
                        ? p.rowSelected
                        : (idx.isOdd ? p.rowOdd : p.rowEven);
                    final isDebit = tx.isExpense || tx.isCardPayment;
                    final isCredit = tx.isIncome;
                    final accName = accById[tx.accountId]?.name ?? '—';
                    final isPaid = tx.status == 'paid';

                    return InkWell(
                      onTap: () => setState(() => _selectedTxId = tx.id),
                      onDoubleTap: () => widget.onEditTransaction(tx),
                      child: Container(
                        decoration: BoxDecoration(
                          color: bg,
                          border: Border(
                            bottom: BorderSide(color: p.gridLine),
                          ),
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
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 7,
                                  vertical: 5,
                                ),
                                child: GestureDetector(
                                  onTap: isPaid
                                      ? null
                                      : () => widget.onMarkPaid(tx),
                                  child: Container(
                                    alignment: Alignment.center,
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 2.5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: isPaid
                                          ? p.badgePaidBg
                                          : p.badgePendBg,
                                      border: Border.all(
                                        color: isPaid
                                            ? p.badgePaidBorder
                                            : p.badgePendBorder,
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
                            _Td(
                              palette: p,
                              text: tx.category,
                              width: 126,
                              color: p.muted,
                            ),
                            _Td(
                              palette: p,
                              text: accName,
                              width: 132,
                              color: p.muted,
                            ),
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
                                    onPressed: () =>
                                        widget.onEditTransaction(tx),
                                    icon: Icon(
                                      Icons.edit_outlined,
                                      size: 14.5,
                                      color: p.muted,
                                    ),
                                  ),
                                  IconButton(
                                    tooltip: 'Excluir',
                                    visualDensity: VisualDensity.compact,
                                    constraints: const BoxConstraints.tightFor(
                                      width: 26,
                                      height: 26,
                                    ),
                                    padding: EdgeInsets.zero,
                                    onPressed: () =>
                                        widget.onDeleteTransaction(tx, false),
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
                  },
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

  Widget _buildBottomSplit({
    required _LedgerPalette p,
    required List<
      ({
        DateTime month,
        double income,
        double expense,
        double fixed,
        double net,
        double endBalance,
      })
    >
    projRows,
    required List<double> pTotals,
    required List<int> pCounts,
    required double totalExp,
    required List<MapEntry<String, ({int count, double total})>> topCats,
    bool showRightPanel = true,
  }) => Container(
    decoration: BoxDecoration(
      color: p.treeBg,
      border: Border(top: BorderSide(color: p.border, width: 2)),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          flex: 12,
          child: Container(
            decoration: BoxDecoration(
              color: p.rowEven,
              border: showRightPanel
                  ? Border(right: BorderSide(color: p.border))
                  : null,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _PaneHeader(
                  palette: p,
                  left: 'PROJEÇÃO TRIMESTRAL (TABELA NUMÉRICA)',
                  right: '4 MESES',
                ),
                Container(
                  decoration: BoxDecoration(
                    color: p.subHead,
                    border: Border(bottom: BorderSide(color: p.border)),
                  ),
                  child: Row(
                    children: [
                      Expanded(flex: 2, child: _Th(palette: p, text: 'MÊS')),
                      Expanded(
                        flex: 2,
                        child: _Th(
                          palette: p,
                          text: 'ENTRADAS',
                          alignRight: true,
                        ),
                      ),
                      Expanded(
                        flex: 2,
                        child: _Th(
                          palette: p,
                          text: 'SAÍDAS',
                          alignRight: true,
                        ),
                      ),
                      Expanded(
                        flex: 2,
                        child: _Th(palette: p, text: 'FIXOS', alignRight: true),
                      ),
                      Expanded(
                        flex: 2,
                        child: _Th(
                          palette: p,
                          text: 'LÍQUIDO',
                          alignRight: true,
                        ),
                      ),
                      Expanded(
                        flex: 2,
                        child: _Th(
                          palette: p,
                          text: 'SALDO FINAL',
                          alignRight: true,
                          last: true,
                        ),
                      ),
                    ],
                  ),
                ),
                for (var i = 0; i < projRows.length; i++)
                  Container(
                    decoration: BoxDecoration(
                      color: i.isOdd ? p.rowOdd : p.rowEven,
                      border: Border(bottom: BorderSide(color: p.gridLine)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text:
                                '${monthLabel(projRows[i].month).substring(0, 3)} ${projRows[i].month.year}',
                            bold: true,
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text: _fmtNum(projRows[i].income),
                            alignRight: true,
                            color: p.green,
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text: _fmtNum(projRows[i].expense),
                            alignRight: true,
                            color: p.red,
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text: _fmtNum(projRows[i].fixed),
                            alignRight: true,
                            color: p.muted,
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text:
                                '${projRows[i].net >= 0 ? '+' : ''}${_fmtNum(projRows[i].net)}',
                            alignRight: true,
                            color: projRows[i].net >= 0 ? p.green : p.red,
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: _Td(
                            palette: p,
                            text: _fmtNum(projRows[i].endBalance),
                            alignRight: true,
                            bold: true,
                            color: p.blue,
                            last: true,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (showRightPanel)
          Expanded(
            flex: 10,
            child: Container(
              color: p.rowEven,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _PaneHeader(
                  palette: p,
                  left: 'CONCENTRAÇÃO & CATEGORIAS',
                  right: 'Total: ${money(totalExp)}',
                ),
                Container(
                  decoration: BoxDecoration(
                    color: p.subHead,
                    border: Border(bottom: BorderSide(color: p.border)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        flex: 5,
                        child: _Th(palette: p, text: 'PERÍODO / CATEGORIA'),
                      ),
                      _Th(palette: p, text: 'QTD', width: 52, alignRight: true),
                      _Th(
                        palette: p,
                        text: 'TOTAL',
                        width: 108,
                        alignRight: true,
                      ),
                      _Th(
                        palette: p,
                        text: '%',
                        width: 68,
                        alignRight: true,
                        last: true,
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      children: [
                        for (final row in [
                          ('Início do mês (dias 1–10)', pCounts[0], pTotals[0]),
                          ('Meio do mês (dias 11–20)', pCounts[1], pTotals[1]),
                          ('Final do mês (dias 21–31)', pCounts[2], pTotals[2]),
                          for (var i = 0; i < topCats.length; i++)
                            (
                              'Top ${i + 1}: ${topCats[i].key}',
                              topCats[i].value.count,
                              topCats[i].value.total,
                            ),
                        ])
                          Container(
                            decoration: BoxDecoration(
                              border: Border(
                                bottom: BorderSide(color: p.gridLine),
                              ),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  flex: 5,
                                  child: _Td(palette: p, text: row.$1),
                                ),
                                _Td(
                                  palette: p,
                                  text: '${row.$2}',
                                  width: 52,
                                  alignRight: true,
                                  color: p.muted,
                                ),
                                _Td(
                                  palette: p,
                                  text: _fmtNum(row.$3),
                                  width: 108,
                                  alignRight: true,
                                ),
                                _Td(
                                  palette: p,
                                  text: totalExp > 0
                                      ? '${(row.$3 / totalExp * 100).toStringAsFixed(1)}%'
                                      : '0,0%',
                                  width: 68,
                                  alignRight: true,
                                  bold: true,
                                  last: true,
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );

  Widget _buildStatusBar(_LedgerPalette p) => Container(
    height: 26,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: p.chrome,
      border: Border(top: BorderSide(color: p.border)),
    ),
    child: Row(
      children: [
        Text(
          widget.syncStatusLabel,
          style: TextStyle(fontSize: 11.5, color: p.muted),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            'Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Comando · Ctrl+F Filtrar · Duplo clique edita',
            textAlign: TextAlign.right,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11.5,
              color: p.muted,
              fontFeatures: _tabular,
            ),
          ),
        ),
      ],
    ),
  );
}

class _ClassicBtn extends StatelessWidget {
  const _ClassicBtn({
    required this.palette,
    required this.label,
    this.onTap,
    this.primary = false,
  });

  final _LedgerPalette palette;
  final String label;
  final VoidCallback? onTap;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    return Material(
      color: primary ? palette.primaryBtnBg : palette.inputBg,
      borderRadius: BorderRadius.circular(3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(3),
        child: Container(
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 11),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(3),
            border: Border.all(
              color: primary ? palette.primaryBtnBorder : palette.border,
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
              color: primary
                  ? palette.primaryBtnFg
                  : (enabled ? palette.ink : palette.muted.withValues(alpha: .5)),
            ),
          ),
        ),
      ),
    );
  }
}

class _KpiCell extends StatelessWidget {
  const _KpiCell({
    required this.palette,
    required this.label,
    required this.value,
    required this.sub,
    this.valueColor,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final String sub;
  final Color? valueColor;
  final bool last;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: palette.muted,
              letterSpacing: 0.45,
            ),
          ),
          const SizedBox(height: 3),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: TextStyle(
                fontSize: 17.5,
                fontWeight: FontWeight.w800,
                color: valueColor ?? palette.ink,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
          const SizedBox(height: 1),
          Text(
            sub,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11, color: palette.muted),
          ),
        ],
      ),
    ),
  );
}

class _PaneHeader extends StatelessWidget {
  const _PaneHeader({
    required this.palette,
    required this.left,
    required this.right,
  });

  final _LedgerPalette palette;
  final String left;
  final String right;

  @override
  Widget build(BuildContext context) => Container(
    height: 30,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: palette.paneHead,
      border: Border(bottom: BorderSide(color: palette.border)),
    ),
    child: Row(
      children: [
        Expanded(
          child: Text(
            left,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: palette.muted,
              letterSpacing: 0.45,
            ),
          ),
        ),
        Text(
          right,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: palette.ink,
            fontFeatures: const [FontFeature.tabularFigures()],
          ),
        ),
      ],
    ),
  );
}

class _TreeSection extends StatelessWidget {
  const _TreeSection({
    required this.palette,
    required this.label,
    required this.value,
    this.valueColor,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
    decoration: BoxDecoration(
      color: palette.subHead,
      border: Border.symmetric(
        horizontal: BorderSide(color: palette.gridLine),
      ),
    ),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: palette.muted,
            ),
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: valueColor ?? palette.ink,
            fontFeatures: const [FontFeature.tabularFigures()],
          ),
        ),
      ],
    ),
  );
}

class _TreeRow extends StatelessWidget {
  const _TreeRow({
    required this.palette,
    required this.label,
    required this.value,
    this.valueColor,
    this.selected = false,
    this.indent = 20,
    this.onTap,
    this.onDoubleTap,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final Color? valueColor;
  final bool selected;
  final double indent;
  final VoidCallback? onTap;
  final VoidCallback? onDoubleTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    onDoubleTap: onDoubleTap,
    child: Container(
      padding: EdgeInsets.fromLTRB(indent, 7, 12, 7),
      decoration: BoxDecoration(
        color: selected ? palette.rowSelected : Colors.transparent,
        border: Border(bottom: BorderSide(color: palette.gridLine)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: palette.ink,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Text(
            value,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
              color: valueColor ?? palette.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    ),
  );
}

class _Th extends StatelessWidget {
  const _Th({
    required this.palette,
    required this.text,
    this.width,
    this.alignRight = false,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String text;
  final double? width;
  final bool alignRight;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final child = Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: alignRight ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: palette.muted,
          letterSpacing: 0.35,
        ),
      ),
    );
    return width == null ? child : SizedBox(width: width, child: child);
  }
}

class _Td extends StatelessWidget {
  const _Td({
    required this.palette,
    required this.text,
    this.width,
    this.alignRight = false,
    this.bold = false,
    this.color,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String text;
  final double? width;
  final bool alignRight;
  final bool bold;
  final Color? color;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final child = Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: alignRight ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 13,
          fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
          color: color ?? palette.ink,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
    return width == null ? child : SizedBox(width: width, child: child);
  }
}

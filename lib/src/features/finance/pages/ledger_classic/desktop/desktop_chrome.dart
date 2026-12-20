part of '../../ledger_classic_desktop_shell.dart';

/// Top menu bar, action toolbar, 6-KPI financial strip, and bottom status bar
/// for [LedgerClassicDesktopShell].
extension _DesktopChrome on _LedgerClassicDesktopShellState {
  /// Builds the responsive desktop menu bar.
  ///
  /// Width breakpoints prevent horizontal mouse-scrolling traps on Linux/Windows:
  /// - `>= 1340px`: all 8 tabs visible with full labels.
  /// - `920–1339px`: 5 primary tabs + `Mais ▾` popup menu.
  /// - `720–919px`: 4 primary tabs + `Mais ▾` popup menu.
  /// - `< 720px`: 3 primary tabs + `Mais ▾` popup menu + icon-only theme button.
  Widget _buildMenuBar(_LedgerPalette p) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth;
      final compactLabels = w < 1340;
      final visibleCount = w >= 1340
          ? _LedgerClassicDesktopShellState._tabs.length
          : (w >= 920 ? 5 : (w >= 720 ? 4 : 3));
      final visibleTabs = _LedgerClassicDesktopShellState._tabs
          .take(visibleCount)
          .toList();
      final overflowTabs = _LedgerClassicDesktopShellState._tabs
          .skip(visibleCount)
          .toList();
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
                      onTap: () => _update(() => _activeTab = tab.id),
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
                        offset: const Offset(0, 1),
                        padding: EdgeInsets.zero,
                        color: p.rowEven,
                        surfaceTintColor: Colors.transparent,
                        elevation: 3,
                        menuPadding: const EdgeInsets.symmetric(vertical: 2),
                        constraints: const BoxConstraints(minWidth: 185),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(3),
                          side: BorderSide(color: p.border),
                        ),
                        onSelected: (id) => _update(() => _activeTab = id),
                        itemBuilder: (_) => [
                          for (final tab in overflowTabs)
                            PopupMenuItem(
                              value: tab.id,
                              height: 30,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      tab.label,
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: _activeTab == tab.id
                                            ? FontWeight.w700
                                            : FontWeight.w500,
                                        color: _activeTab == tab.id
                                            ? p.blue
                                            : p.ink,
                                      ),
                                    ),
                                  ),
                                  Text(
                                    'Alt+${tab.shortcut}',
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      color: p.muted,
                                    ),
                                  ),
                                ],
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

  /// Builds the Ledger register toolbar (primary entry actions, collapsible
  /// panel toggles on compact widths, month stepper, status filter, inline
  /// search input, and CSV export).
  ///
  /// Uses a single 44px row on wide screens (`>= 1260px`) and wraps cleanly
  /// into multiple rows below `1260px` so controls never clip into horizontal
  /// scroll traps.
  Widget _buildToolbar(
    _LedgerPalette p,
    List<FinanceAccount> cashAccounts,
    List<FinanceTransaction> filteredTx,
  ) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth;
      final compact = w < 1260;
      final showBottomToggle =
          compact || MediaQuery.sizeOf(context).height < 700;

      final monthStepper = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _ClassicBtn(
            palette: p,
            label: '‹',
            onTap: () => widget.onMonthChanged(addMonths(widget.month, -1)),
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
            onTap: () => widget.onMonthChanged(addMonths(widget.month, 1)),
          ),
        ],
      );

      final searchAndCsv = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: compact ? (w < 680 ? 185 : 230) : 260,
            height: 30,
            child: TextField(
              controller: _searchCtrl,
              focusNode: _searchFocus,
              maxLines: 1,
              textAlignVertical: TextAlignVertical.center,
              onChanged: (v) => _update(() => _query = v),
              style: TextStyle(fontSize: 12.5, color: p.ink),
              decoration: InputDecoration(
                hintText: 'Filtrar descrição, categoria…',
                hintStyle: TextStyle(fontSize: 12, color: p.muted),
                prefixIcon: Icon(
                  Icons.search_rounded,
                  size: 15,
                  color: p.muted,
                ),
                prefixIconConstraints: const BoxConstraints(
                  minWidth: 30,
                  maxWidth: 30,
                  minHeight: 30,
                  maxHeight: 30,
                ),
                isDense: true,
                filled: true,
                fillColor: p.inputBg,
                constraints: const BoxConstraints.tightFor(height: 30),
                contentPadding: const EdgeInsets.only(right: 10),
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
      );

      final statusBtn = _ClassicBtn(
        palette: p,
        label: _statusFilter == 'all'
            ? 'Status: Todos ▾'
            : _statusFilter == 'pending'
            ? 'Status: Pendentes ▾'
            : 'Status: Pagos ▾',
        onTap: () => _update(() {
          _statusFilter = switch (_statusFilter) {
            'all' => 'pending',
            'pending' => 'paid',
            _ => 'all',
          };
        }),
      );

      final primaryActions = <Widget>[
        if (compact)
          _ClassicBtn(
            palette: p,
            label: _showNarrowTree ? '◂ Contas' : '▸ Contas',
            primary: _showNarrowTree,
            onTap: () => _update(() {
              _showNarrowTree = !_showNarrowTree;
              if (_showNarrowTree) _showBottomDrawer = false;
            }),
          ),
        if (showBottomToggle)
          _ClassicBtn(
            palette: p,
            label: _showBottomDrawer ? '▾ Resumo' : '▴ Resumo',
            primary: _showBottomDrawer,
            onTap: () => _update(() {
              _showBottomDrawer = !_showBottomDrawer;
              if (_showBottomDrawer) _showNarrowTree = false;
            }),
          ),
        _ClassicBtn(
          palette: p,
          label: '+ Novo (F2)',
          primary: true,
          onTap: () => widget.onNewTransaction(null),
        ),
        _ClassicBtn(
          palette: p,
          label: 'Comando (Ctrl+K)',
          onTap: widget.onAIQuickEntry,
        ),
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
        _ClassicBtn(palette: p, label: '+ Conta', onTap: widget.onAddAccount),
      ];

      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: p.toolbar,
          border: Border(bottom: BorderSide(color: p.border)),
        ),
        child: Wrap(
          spacing: 6,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            ...primaryActions,
            if (!compact)
              Container(
                width: 1,
                height: 22,
                color: p.border,
                margin: const EdgeInsets.symmetric(horizontal: 4),
              ),
            monthStepper,
            statusBtn,
            searchAndCsv,
          ],
        ),
      );
    },
  );

  /// Builds the 6-KPI financial summary strip.
  /// Switches from a 1×6 row (`>= 960px`) to a 2×3 grid (`< 960px`) so numbers
  /// remain legible on split-screen desktop windows.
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

  /// Builds the 26px bottom status bar displaying local sync state and hotkey
  /// cheatsheet.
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
              fontFeatures: _LedgerClassicDesktopShellState._tabular,
            ),
          ),
        ),
      ],
    ),
  );
}

part of '../../ledger_classic_desktop_shell.dart';

/// Bottom analytics split beneath the main register:
/// - Wide (`>= 960px`): side-by-side 4-month numerical projection table +
///   month-period concentration & top categories.
/// - Compact (`< 960px`): full-width tabbed view so neither table ever
///   truncates numbers.
extension _DesktopBottomAnalytics on _LedgerClassicDesktopShellState {
  Widget _buildBottomSplit({
    required _LedgerPalette p,
    required List<_MonthlyProjectionRow> projRows,
    required List<double> pTotals,
    required List<int> pCounts,
    required double totalExp,
    required List<MapEntry<String, ({int count, double total})>> topCats,
    VoidCallback? onClose,
  }) => LayoutBuilder(
    builder: (context, constraints) {
      final splitSideBySide = constraints.maxWidth >= 960;
      final leftPane = _buildProjectionPane(
        p: p,
        projRows: projRows,
        withRightBorder: splitSideBySide,
        showHeader: splitSideBySide,
      );
      final rightPane = _buildConcentrationPane(
        p: p,
        pTotals: pTotals,
        pCounts: pCounts,
        totalExp: totalExp,
        topCats: topCats,
        showHeader: splitSideBySide,
      );

      if (splitSideBySide) {
        return Container(
          decoration: BoxDecoration(
            color: p.treeBg,
            border: Border(top: BorderSide(color: p.border, width: 2)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(flex: 12, child: leftPane),
              Expanded(flex: 10, child: rightPane),
            ],
          ),
        );
      }

      return Container(
        decoration: BoxDecoration(
          color: p.rowEven,
          border: Border(top: BorderSide(color: p.border, width: 2)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              height: 30,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: p.subHead,
                border: Border(bottom: BorderSide(color: p.border)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          _bottomTabPill(
                            p,
                            label: 'PROJEÇÃO (4 MESES)',
                            active: _bottomNarrowTab == 0,
                            onTap: () => _update(() => _bottomNarrowTab = 0),
                          ),
                          const SizedBox(width: 6),
                          _bottomTabPill(
                            p,
                            label: 'CONCENTRAÇÃO & CATEGORIAS',
                            active: _bottomNarrowTab == 1,
                            onTap: () => _update(() => _bottomNarrowTab = 1),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (onClose != null) ...[
                    const SizedBox(width: 6),
                    InkWell(
                      onTap: onClose,
                      child: Padding(
                        padding: const EdgeInsets.all(4),
                        child: Icon(
                          Icons.close_rounded,
                          size: 15,
                          color: p.muted,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            Expanded(
              child: _bottomNarrowTab == 0 ? leftPane : rightPane,
            ),
          ],
        ),
      );
    },
  );

  Widget _bottomTabPill(
    _LedgerPalette p, {
    required String label,
    required bool active,
    required VoidCallback onTap,
  }) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(2),
    child: Container(
      height: 22,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: active ? p.rowEven : Colors.transparent,
        borderRadius: BorderRadius.circular(2),
        border: Border.all(color: active ? p.border : Colors.transparent),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: active ? FontWeight.w700 : FontWeight.w600,
          letterSpacing: 0.3,
          color: active ? p.ink : p.muted,
        ),
      ),
    ),
  );

  Widget _buildProjectionPane({
    required _LedgerPalette p,
    required List<_MonthlyProjectionRow> projRows,
    required bool withRightBorder,
    required bool showHeader,
  }) => Container(
    decoration: BoxDecoration(
      color: p.rowEven,
      border: withRightBorder
          ? Border(right: BorderSide(color: p.border))
          : null,
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showHeader)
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
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      children: [
                        for (var i = 0; i < projRows.length; i++)
                          Container(
                            decoration: BoxDecoration(
                              color: i.isOdd ? p.rowOdd : p.rowEven,
                              border: Border(
                                bottom: BorderSide(color: p.gridLine),
                              ),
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
                                    color: projRows[i].net >= 0
                                        ? p.green
                                        : p.red,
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
      ],
    ),
  );

  Widget _buildConcentrationPane({
    required _LedgerPalette p,
    required List<double> pTotals,
    required List<int> pCounts,
    required double totalExp,
    required List<MapEntry<String, ({int count, double total})>> topCats,
    required bool showHeader,
  }) => Container(
    color: p.rowEven,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showHeader)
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
                        _Th(
                          palette: p,
                          text: 'QTD',
                          width: 52,
                          alignRight: true,
                        ),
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
            );
}

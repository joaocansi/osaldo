import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'classic_palette.dart';

enum _Horizon { m1, m3, m6, m12 }

/// Dense, tabular Ledger Classic replacement for ReportsPage (Análises).
class LedgerClassicAnalyticsTab extends StatefulWidget {
  const LedgerClassicAnalyticsTab({
    super.key,
    required this.transactions,
    required this.accounts,
    required this.month,
    required this.onMonthChanged,
    required this.balanceFor,
    required this.invoiceSummaryFor,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final DateTime month;
  final ValueChanged<DateTime> onMonthChanged;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;

  @override
  State<LedgerClassicAnalyticsTab> createState() =>
      _LedgerClassicAnalyticsTabState();
}

class _LedgerClassicAnalyticsTabState extends State<LedgerClassicAnalyticsTab> {
  _Horizon _horizon = _Horizon.m1;

  int get _months => switch (_horizon) {
    _Horizon.m1 => 1,
    _Horizon.m3 => 3,
    _Horizon.m6 => 6,
    _Horizon.m12 => 12,
  };

  List<FinanceTransaction> _inHorizon() {
    final start = addMonths(widget.month, -(_months - 1));
    final end = DateTime(widget.month.year, widget.month.month + 1, 0);
    return widget.transactions
        .where(
          (t) =>
              !t.dueDate.isBefore(start) &&
              !t.dueDate.isAfter(end) &&
              !t.isCardPayment,
        )
        .toList(growable: false);
  }

  Future<void> _exportCsv(List<FinanceTransaction> items) async {
    final buf = StringBuffer(
      'data;vencimento;descricao;categoria;tipo;status;valor;conta\n',
    );
    final accNames = {for (final a in widget.accounts) a.id: a.name};
    for (final tx in items) {
      buf.writeln(
        '${shortDate(tx.date)};${shortDate(tx.dueDate)};'
        '${tx.name.replaceAll(';', ',')};${tx.category.replaceAll(';', ',')};'
        '${tx.type};${tx.status};${tx.amount.toStringAsFixed(2)};'
        '${(accNames[tx.accountId] ?? tx.accountId).replaceAll(';', ',')}',
      );
    }
    await Clipboard.setData(ClipboardData(text: buf.toString()));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('CSV com ${items.length} lançamentos copiado.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final items = _inHorizon();
    final expenses = items.where((t) => t.isExpense).toList(growable: false);
    final totalIncome = items
        .where((t) => t.isIncome)
        .fold(0.0, (s, t) => s + t.amount);
    final totalExpense = expenses.fold(0.0, (s, t) => s + t.amount);
    final net = totalIncome - totalExpense;
    final cashTotal = widget.accounts
        .where((a) => !a.isCard)
        .fold(0.0, (s, a) => s + widget.balanceFor(a));
    final cardTotal = widget.accounts
        .where((a) => a.isCard)
        .fold(
          0.0,
          (s, a) => s + widget.invoiceSummaryFor(a, widget.month).remaining,
        );
    final netWorth = cashTotal - cardTotal;

    // Breakdown: Fixo / Parcelado / Variável
    double fixed = 0, installment = 0, variable = 0;
    for (final tx in expenses) {
      if (tx.isRecurring) {
        fixed += tx.amount;
      } else if (tx.isInstallment) {
        installment += tx.amount;
      } else {
        variable += tx.amount;
      }
    }

    // Month period concentration (1-10, 11-20, 21-31)
    double p1 = 0, p2 = 0, p3 = 0;
    int c1 = 0, c2 = 0, c3 = 0;
    for (final tx in expenses) {
      final d = tx.dueDate.day;
      if (d <= 10) {
        p1 += tx.amount;
        c1++;
      } else if (d <= 20) {
        p2 += tx.amount;
        c2++;
      } else {
        p3 += tx.amount;
        c3++;
      }
    }

    // Categories
    final byCat = <String, ({int count, double total})>{};
    for (final tx in expenses) {
      final cur = byCat[tx.category] ?? (count: 0, total: 0.0);
      byCat[tx.category] = (count: cur.count + 1, total: cur.total + tx.amount);
    }
    final topCats = byCat.entries.toList()
      ..sort((a, b) => b.value.total.compareTo(a.value.total));

    // 6-month historical series
    final series = List.generate(6, (i) {
      final m = addMonths(widget.month, i - 5);
      final mItems = widget.transactions.where(
        (t) =>
            t.dueDate.year == m.year &&
            t.dueDate.month == m.month &&
            !t.isCardPayment,
      );
      final inc = mItems
          .where((t) => t.isIncome)
          .fold(0.0, (s, t) => s + t.amount);
      final exp = mItems
          .where((t) => t.isExpense)
          .fold(0.0, (s, t) => s + t.amount);
      return (month: m, income: inc, expense: exp, net: inc - exp);
    });

    return Container(
      color: c.bg,
      child: Column(
        children: [
          LedgerBar(
            children: [
              Expanded(
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      Text(
                        'ANÁLISES FINANCEIRAS',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: c.ink,
                        ),
                      ),
                      const SizedBox(width: 14),
                      for (final entry in const [
                        (_Horizon.m1, 'Mês'),
                        (_Horizon.m3, '3m'),
                        (_Horizon.m6, '6m'),
                        (_Horizon.m12, 'Ano'),
                      ])
                        Padding(
                          padding: const EdgeInsets.only(right: 4),
                          child: LedgerButton(
                            label: entry.$2,
                            primary: _horizon == entry.$1,
                            onTap: () => setState(() => _horizon = entry.$1),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              LedgerButton(
                label: '‹',
                onTap: () => widget.onMonthChanged(addMonths(widget.month, -1)),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text(
                  monthLabel(widget.month),
                  style: c.mono(weight: FontWeight.w700),
                ),
              ),
              LedgerButton(
                label: '›',
                onTap: () => widget.onMonthChanged(addMonths(widget.month, 1)),
              ),
              const SizedBox(width: 8),
              LedgerButton(
                label: 'CSV',
                icon: Icons.download_outlined,
                onTap: () => _exportCsv(items),
              ),
            ],
          ),
          // 5-KPI Strip (responsive: 1 row wide, 2 rows narrow)
          LayoutBuilder(
            builder: (context, constraints) {
              final narrow = constraints.maxWidth < 780;
              return Container(
                decoration: BoxDecoration(
                  color: c.rowOdd,
                  border: Border(bottom: BorderSide(color: c.border)),
                ),
                child: narrow
                    ? Column(
                        children: [
                          Container(
                            decoration: BoxDecoration(
                              border: Border(bottom: BorderSide(color: c.grid)),
                            ),
                            child: Row(
                              children: [
                                _kpi(c, 'PATRIMÔNIO', money(netWorth), c.ink),
                                _kpi(c, 'ENTRADAS', '+${money(totalIncome)}', c.green),
                                _kpi(c, 'SAÍDAS', '-${money(totalExpense)}', c.red, last: true),
                              ],
                            ),
                          ),
                          Row(
                            children: [
                              _kpi(
                                c,
                                'RESULTADO LÍQUIDO',
                                '${net >= 0 ? '+' : ''}${money(net)}',
                                net >= 0 ? c.green : c.red,
                              ),
                              _kpi(
                                c,
                                'MÉDIA DIÁRIA GASTO',
                                money(totalExpense / (_months * 30)),
                                c.blue,
                                last: true,
                              ),
                            ],
                          ),
                        ],
                      )
                    : Row(
                        children: [
                          _kpi(c, 'PATRIMÔNIO LÍQUIDO', money(netWorth), c.ink),
                          _kpi(c, 'ENTRADAS NO PERÍODO', '+${money(totalIncome)}', c.green),
                          _kpi(c, 'SAÍDAS NO PERÍODO', '-${money(totalExpense)}', c.red),
                          _kpi(
                            c,
                            'RESULTADO LÍQUIDO',
                            '${net >= 0 ? '+' : ''}${money(net)}',
                            net >= 0 ? c.green : c.red,
                          ),
                          _kpi(
                            c,
                            'MÉDIA DIÁRIA GASTO',
                            money(totalExpense / (_months * 30)),
                            c.blue,
                            last: true,
                          ),
                        ],
                      ),
              );
            },
          ),
          Expanded(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final stacked = constraints.maxWidth < 760;
                final xrayPanel = LedgerPanel(
                  title: 'RAIO-X DOS GASTOS (FIXO · PARCELADO · VARIÁVEL)',
                  trailing: Text(
                    money(totalExpense),
                    style: c.mono(size: 11, weight: FontWeight.w700),
                  ),
                  child: _simpleTable(c, [
                    ('Fixo / Recorrente', fixed, totalExpense),
                    ('Parcelado', installment, totalExpense),
                    ('Variável / Avulso', variable, totalExpense),
                  ]),
                );
                final concPanel = LedgerPanel(
                  title: 'CONCENTRAÇÃO NO MÊS (ONDE OS GASTOS SE CONCENTRAM)',
                  child: _concentrationTable(c, [
                    ('Início (dias 1–10)', c1, p1, totalExpense),
                    ('Meio (dias 11–20)', c2, p2, totalExpense),
                    ('Final (dias 21–31)', c3, p3, totalExpense),
                  ]),
                );
                final seriesPanel = LedgerPanel(
                  title: 'EVOLUÇÃO MENSAL (ÚLTIMOS 6 MESES)',
                  child: _seriesTable(c, series),
                );
                final catsPanel = LedgerPanel(
                  title: 'GASTOS POR CATEGORIA (${topCats.length})',
                  child: topCats.isEmpty
                      ? Padding(
                          padding: const EdgeInsets.all(14),
                          child: Text(
                            'Sem despesas no período.',
                            style: TextStyle(fontSize: 12, color: c.muted),
                          ),
                        )
                      : Column(
                          children: [
                            for (var i = 0; i < topCats.length && i < 10; i++)
                              _catRow(
                                c,
                                i,
                                topCats[i].key,
                                topCats[i].value.count,
                                topCats[i].value.total,
                                totalExpense,
                              ),
                          ],
                        ),
                );
                return SingleChildScrollView(
                  padding: const EdgeInsets.all(12),
                  child: stacked
                      ? Column(
                          children: [
                            xrayPanel,
                            const SizedBox(height: 10),
                            concPanel,
                            const SizedBox(height: 10),
                            seriesPanel,
                            const SizedBox(height: 10),
                            catsPanel,
                          ],
                        )
                      : Column(
                          children: [
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(child: xrayPanel),
                                const SizedBox(width: 10),
                                Expanded(child: concPanel),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(flex: 3, child: seriesPanel),
                                const SizedBox(width: 10),
                                Expanded(flex: 2, child: catsPanel),
                              ],
                            ),
                          ],
                        ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _kpi(
    LedgerPalette c,
    String label,
    String value,
    Color color, {
    bool last = false,
  }) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        border: last ? null : Border(right: BorderSide(color: c.grid)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: c.muted,
            ),
          ),
          const SizedBox(height: 2),
          Text(value, style: c.mono(size: 14, weight: FontWeight.w700, color: color)),
        ],
      ),
    ),
  );

  Widget _simpleTable(
    LedgerPalette c,
    List<(String, double, double)> rows,
  ) => Column(
    children: [
      for (var i = 0; i < rows.length; i++)
        Container(
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: i.isEven ? c.rowEven : c.rowOdd,
            border: Border(bottom: BorderSide(color: c.grid)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  rows[i].$1,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, color: c.ink),
                ),
              ),
              SizedBox(
                width: 68,
                child: Text(
                  rows[i].$3 > 0
                      ? '${(rows[i].$2 / rows[i].$3 * 100).toStringAsFixed(1)}%'
                      : '0,0%',
                  maxLines: 1,
                  softWrap: false,
                  textAlign: TextAlign.right,
                  style: c.mono(size: 11.5, color: c.muted),
                ),
              ),
              SizedBox(
                width: 130,
                child: Text(
                  money(rows[i].$2),
                  maxLines: 1,
                  softWrap: false,
                  textAlign: TextAlign.right,
                  style: c.mono(size: 12, weight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ),
    ],
  );

  Widget _concentrationTable(
    LedgerPalette c,
    List<(String, int, double, double)> rows,
  ) => Column(
    children: [
      for (var i = 0; i < rows.length; i++)
        Container(
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: i.isEven ? c.rowEven : c.rowOdd,
            border: Border(bottom: BorderSide(color: c.grid)),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  rows[i].$1,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, color: c.ink),
                ),
              ),
              SizedBox(
                width: 66,
                child: Text(
                  '${rows[i].$2} lanç.',
                  maxLines: 1,
                  softWrap: false,
                  textAlign: TextAlign.right,
                  style: c.mono(size: 11, color: c.muted),
                ),
              ),
              SizedBox(
                width: 48,
                child: Text(
                  rows[i].$4 > 0
                      ? '${(rows[i].$3 / rows[i].$4 * 100).toStringAsFixed(0)}%'
                      : '0%',
                  maxLines: 1,
                  softWrap: false,
                  textAlign: TextAlign.right,
                  style: c.mono(size: 11.5, color: c.blue, weight: FontWeight.w600),
                ),
              ),
              SizedBox(
                width: 130,
                child: Text(
                  money(rows[i].$3),
                  maxLines: 1,
                  softWrap: false,
                  textAlign: TextAlign.right,
                  style: c.mono(size: 12, weight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ),
    ],
  );

  Widget _seriesTable(
    LedgerPalette c,
    List<({DateTime month, double income, double expense, double net})> rows,
  ) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth > 540 ? constraints.maxWidth : 540.0;
      return SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SizedBox(
          width: w,
          child: Column(
            children: [
              Container(
                height: 26,
                padding: const EdgeInsets.symmetric(horizontal: 10),
                decoration: BoxDecoration(
                  color: c.head,
                  border: Border(bottom: BorderSide(color: c.border)),
                ),
                child: Row(
                  children: [
                    Expanded(child: Text('MÊS', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted))),
                    SizedBox(width: 128, child: Text('ENTRADAS', textAlign: TextAlign.right, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted))),
                    SizedBox(width: 128, child: Text('SAÍDAS', textAlign: TextAlign.right, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted))),
                    SizedBox(width: 132, child: Text('RESULTADO', textAlign: TextAlign.right, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted))),
                  ],
                ),
              ),
              for (var i = 0; i < rows.length; i++)
                Container(
                  height: 29,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  decoration: BoxDecoration(
                    color: i.isEven ? c.rowEven : c.rowOdd,
                    border: Border(bottom: BorderSide(color: c.grid)),
                  ),
                  child: Row(
                    children: [
                      Expanded(child: Text(monthLabel(rows[i].month), maxLines: 1, overflow: TextOverflow.ellipsis, style: c.mono(size: 12))),
                      SizedBox(width: 128, child: Text('+${money(rows[i].income)}', maxLines: 1, softWrap: false, textAlign: TextAlign.right, style: c.mono(size: 12, color: c.green))),
                      SizedBox(width: 128, child: Text('-${money(rows[i].expense)}', maxLines: 1, softWrap: false, textAlign: TextAlign.right, style: c.mono(size: 12, color: c.red))),
                      SizedBox(
                        width: 132,
                        child: Text(
                          '${rows[i].net >= 0 ? '+' : ''}${money(rows[i].net)}',
                          maxLines: 1,
                          softWrap: false,
                          textAlign: TextAlign.right,
                          style: c.mono(
                            size: 12,
                            weight: FontWeight.w700,
                            color: rows[i].net >= 0 ? c.green : c.red,
                          ),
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
  );

  Widget _catRow(
    LedgerPalette c,
    int i,
    String cat,
    int count,
    double total,
    double all,
  ) => Container(
    height: 29,
    padding: const EdgeInsets.symmetric(horizontal: 10),
    decoration: BoxDecoration(
      color: i.isEven ? c.rowEven : c.rowOdd,
      border: Border(bottom: BorderSide(color: c.grid)),
    ),
    child: Row(
      children: [
        Expanded(child: Text(cat, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, color: c.ink))),
        SizedBox(width: 40, child: Text('${count}x', maxLines: 1, softWrap: false, textAlign: TextAlign.right, style: c.mono(size: 11, color: c.muted))),
        SizedBox(width: 44, child: Text(all > 0 ? '${(total / all * 100).toStringAsFixed(0)}%' : '0%', maxLines: 1, softWrap: false, textAlign: TextAlign.right, style: c.mono(size: 11, color: c.muted))),
        SizedBox(width: 126, child: Text(money(total), maxLines: 1, softWrap: false, textAlign: TextAlign.right, style: c.mono(size: 12, weight: FontWeight.w600))),
      ],
    ),
  );
}

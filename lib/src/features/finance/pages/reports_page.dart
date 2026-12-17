import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:core/core.dart';

import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/finance_widgets.dart';

part 'reports/reports_evolution_cards.dart';
part 'reports/reports_insights_cards.dart';
part 'reports/reports_kpi_and_xray.dart';

enum _AnalyticsHorizon { month, threeMonths, sixMonths, year }

class ReportsPage extends StatefulWidget {
  const ReportsPage({
    super.key,
    required this.transactions,
    this.accounts = const [],
    this.balanceFor,
    this.invoiceSummaryFor,
    this.month,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final double Function(FinanceAccount)? balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime)?
  invoiceSummaryFor;
  final DateTime? month;

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  late DateTime _month;
  _AnalyticsHorizon _horizon = _AnalyticsHorizon.month;

  @override
  void initState() {
    super.initState();
    _month = widget.month ?? monthStart(DateTime.now());
  }

  int get _horizonMonths => switch (_horizon) {
    _AnalyticsHorizon.month => 1,
    _AnalyticsHorizon.threeMonths => 3,
    _AnalyticsHorizon.sixMonths => 6,
    _AnalyticsHorizon.year => 12,
  };

  List<FinanceTransaction> _transactionsInHorizon() {
    final start = addMonths(_month, -(_horizonMonths - 1));
    final end = DateTime(_month.year, _month.month + 1, 0);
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
    final buffer = StringBuffer(
      'data;vencimento;descricao;categoria;tipo;status;valor;conta\n',
    );
    final accountNames = {for (final a in widget.accounts) a.id: a.name};
    for (final tx in items) {
      final safeName = tx.name.replaceAll(';', ',');
      final safeCat = tx.category.replaceAll(';', ',');
      final acc = (accountNames[tx.accountId] ?? tx.accountId).replaceAll(
        ';',
        ',',
      );
      buffer.writeln(
        '${shortDate(tx.date)};${shortDate(tx.dueDate)};$safeName;$safeCat;'
        '${tx.type};${tx.status};${tx.amount.toStringAsFixed(2)};$acc',
      );
    }
    await Clipboard.setData(ClipboardData(text: buffer.toString()));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'CSV com ${items.length} lançamentos copiado para a área de transferência.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final periodItems = _transactionsInHorizon();
    final expenses = periodItems
        .where((t) => t.isExpense)
        .toList(growable: false);
    final totalIncome = periodItems
        .where((t) => t.isIncome)
        .fold(0.0, (s, t) => s + t.amount);
    final totalExpense = expenses.fold(0.0, (s, t) => s + t.amount);
    final netResult = totalIncome - totalExpense;

    // Net worth (cash accounts - open invoices)
    final totalCash = widget.balanceFor == null
        ? 0.0
        : widget.accounts
              .where((a) => !a.isCard)
              .fold(0.0, (s, a) => s + widget.balanceFor!(a));
    final totalInvoices = widget.invoiceSummaryFor == null
        ? 0.0
        : widget.accounts
              .where((a) => a.isCard)
              .fold(
                0.0,
                (s, c) => s + widget.invoiceSummaryFor!(c, _month).remaining,
              );
    final hasNetWorth = widget.accounts.isNotEmpty && widget.balanceFor != null;
    final netWorth = totalCash - totalInvoices;

    // Daily average spend
    final daysInPeriod = _horizonMonths * 30;
    final dailyAvg = daysInPeriod > 0 ? totalExpense / daysInPeriod : 0.0;

    // Card concentration
    final cardIds = widget.accounts
        .where((a) => a.isCard)
        .map((a) => a.id)
        .toSet();
    final cardSpend = expenses
        .where((t) => cardIds.contains(t.accountId))
        .fold(0.0, (s, t) => s + t.amount);
    final cardPct = totalExpense > 0
        ? (cardSpend / totalExpense * 100).round()
        : 0;

    // Raio-X: Fixed vs Installment vs Variable
    final fixedSpend = expenses
        .where((t) => t.isRecurring && !t.isInstallment)
        .fold(0.0, (s, t) => s + t.amount);
    final installmentSpend = expenses
        .where((t) => t.isInstallment)
        .fold(0.0, (s, t) => s + t.amount);
    final variableSpend = (totalExpense - fixedSpend - installmentSpend).clamp(
      0.0,
      double.infinity,
    );

    // 3-month category deviation (current selected month vs prior 3 months avg)
    final currentMonthExpenses = widget.transactions
        .where((t) => t.isExpense && sameMonth(t.dueDate, _month))
        .toList(growable: false);
    final priorMonths = [
      addMonths(_month, -1),
      addMonths(_month, -2),
      addMonths(_month, -3),
    ];
    final currentByCategory = <String, double>{};
    for (final tx in currentMonthExpenses) {
      currentByCategory[tx.category] =
          (currentByCategory[tx.category] ?? 0) + tx.amount;
    }
    final priorByCategory = <String, double>{};
    for (final m in priorMonths) {
      for (final tx in widget.transactions.where(
        (t) => t.isExpense && sameMonth(t.dueDate, m),
      )) {
        priorByCategory[tx.category] =
            (priorByCategory[tx.category] ?? 0) + tx.amount;
      }
    }
    final deviations =
        <({String category, double current, double avg3m, double deltaPct})>[];
    for (final entry in currentByCategory.entries) {
      final avg3 = (priorByCategory[entry.key] ?? 0) / 3.0;
      final delta = avg3 > 0 ? ((entry.value - avg3) / avg3 * 100) : 0.0;
      deviations.add((
        category: entry.key,
        current: entry.value,
        avg3m: avg3,
        deltaPct: delta,
      ));
    }
    deviations.sort((a, b) => b.deltaPct.abs().compareTo(a.deltaPct.abs()));

    // Weekday spending pattern (1=Mon .. 7=Sun)
    final weekdayTotals = List<double>.filled(7, 0);
    final weekdayCounts = List<int>.filled(7, 0);
    // Month-period concentration: [0] Início (1–10), [1] Meio (11–20), [2] Final (21–31)
    final monthPeriodTotals = List<double>.filled(3, 0);
    for (final tx in expenses) {
      final idx = (tx.date.weekday - 1).clamp(0, 6);
      weekdayTotals[idx] += tx.amount;
      weekdayCounts[idx] += 1;
      final periodIdx = tx.date.day <= 10 ? 0 : (tx.date.day <= 20 ? 1 : 2);
      monthPeriodTotals[periodIdx] += tx.amount;
    }

    // Top merchants
    final merchantTotals =
        <String, ({double total, int count, String category})>{};
    for (final tx in expenses) {
      final key = tx.name.trim();
      final prev = merchantTotals[key];
      merchantTotals[key] = (
        total: (prev?.total ?? 0) + tx.amount,
        count: (prev?.count ?? 0) + 1,
        category: tx.category,
      );
    }
    final topMerchants = merchantTotals.entries.toList()
      ..sort((a, b) => b.value.total.compareTo(a.value.total));

    final content = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1320,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 820;
              final medium = box.maxWidth >= 600;

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 12,
                    runSpacing: 10,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const PageHeading(
                        'Análises',
                        'Raio-X de comprometimento, desvios da sua média e comportamento de gastos.',
                      ),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          SegmentedPillToggle<_AnalyticsHorizon>(
                            value: _horizon,
                            options: const [
                              (
                                value: _AnalyticsHorizon.month,
                                label: 'Mês',
                                icon: null,
                              ),
                              (
                                value: _AnalyticsHorizon.threeMonths,
                                label: '3m',
                                icon: null,
                              ),
                              (
                                value: _AnalyticsHorizon.sixMonths,
                                label: '6m',
                                icon: null,
                              ),
                              (
                                value: _AnalyticsHorizon.year,
                                label: 'Ano',
                                icon: null,
                              ),
                            ],
                            onChanged: (next) =>
                                setState(() => _horizon = next),
                          ),
                          MonthSelector(
                            month: _month,
                            compact: medium,
                            onChanged: (value) =>
                                setState(() => _month = value),
                          ),
                          OutlinedButton.icon(
                            onPressed: periodItems.isEmpty
                                ? null
                                : () => _exportCsv(periodItems),
                            icon: const Icon(Icons.download_rounded, size: 16),
                            label: const Text('Exportar CSV'),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _AnalyticsKpiStrip(
                    wide: medium,
                    netResult: netResult,
                    totalIncome: totalIncome,
                    hasNetWorth: hasNetWorth,
                    netWorth: netWorth,
                    totalCash: totalCash,
                    totalInvoices: totalInvoices,
                    dailyAvg: dailyAvg,
                    cardPct: cardPct,
                    totalExpense: totalExpense,
                  ),
                  const SizedBox(height: 14),
                  if (wide)
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(
                            flex: 6,
                            child: _SpendingXRayCard(
                              fixed: fixedSpend,
                              installment: installmentSpend,
                              variable: variableSpend,
                              transactions: widget.transactions,
                              month: _month,
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            flex: 5,
                            child: _CategoryDeviationCard(
                              deviations: deviations,
                            ),
                          ),
                        ],
                      ),
                    )
                  else ...[
                    _SpendingXRayCard(
                      fixed: fixedSpend,
                      installment: installmentSpend,
                      variable: variableSpend,
                      transactions: widget.transactions,
                      month: _month,
                    ),
                    const SizedBox(height: 12),
                    _CategoryDeviationCard(deviations: deviations),
                  ],
                  const SizedBox(height: 14),
                  if (wide)
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(
                            child: _MonthPeriodSpendCard(
                              totals: monthPeriodTotals,
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: _WeekdaySpendCard(totals: weekdayTotals),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: _TopMerchantsCard(
                              merchants: topMerchants.take(5).toList(),
                            ),
                          ),
                        ],
                      ),
                    )
                  else ...[
                    _MonthPeriodSpendCard(totals: monthPeriodTotals),
                    const SizedBox(height: 12),
                    _WeekdaySpendCard(totals: weekdayTotals),
                    const SizedBox(height: 12),
                    _TopMerchantsCard(merchants: topMerchants.take(5).toList()),
                  ],
                  const SizedBox(height: 14),
                  MonthlyEvolution(
                    transactions: widget.transactions,
                    month: _month,
                  ),
                  if (expenses.isEmpty) ...[
                    const SizedBox(height: 12),
                    Text(
                      'Adicione lançamentos para preencher todas as métricas automaticamente.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              );
            },
          ),
        ),
      ],
    );

    if (MediaQuery.sizeOf(context).width >= 920) {
      return Column(
        children: [
          Expanded(child: content),
          const DesktopKeyboardFooter(
            hints: [
              (keys: '1–8', label: 'Seções'),
              (keys: 'Ctrl N', label: 'Novo lançamento'),
              (keys: 'Ctrl K', label: 'Comandos'),
            ],
            trailingText: 'Análises calculadas 100% localmente',
          ),
        ],
      );
    }
    return content;
  }
}

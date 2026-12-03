import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import '../widgets/finance_widgets.dart';

class ReportsPage extends StatefulWidget {
  const ReportsPage({super.key, required this.transactions});

  final List<FinanceTransaction> transactions;

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  DateTime month = monthStart(DateTime.now());

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final current = widget.transactions
        .where((item) => sameMonth(item.dueDate, month))
        .toList();
    final income = current
        .where((item) => item.isIncome)
        .fold(0.0, (sum, item) => sum + item.amount);
    final expense = current
        .where((item) => item.isExpense)
        .fold(0.0, (sum, item) => sum + item.amount);
    final net = income - expense;

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1200,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 780;
              final kpiCards = [
                SummaryCard(
                  label: 'Entradas',
                  value: money(income),
                  icon: Icons.south_west_rounded,
                  color: financeColors.income,
                  valueColor: financeColors.income,
                  footer: 'no período',
                ),
                SummaryCard(
                  label: 'Saídas',
                  value: money(expense),
                  icon: Icons.north_east_rounded,
                  color: financeColors.expense,
                  valueColor: financeColors.expense,
                  footer: 'no período',
                ),
                SummaryCard(
                  label: 'Resultado líquido',
                  value: '${net >= 0 ? '+' : ''}${money(net)}',
                  icon: Icons.balance_rounded,
                  color: net >= 0
                      ? financeColors.income
                      : financeColors.expense,
                  badgeText: income > 0
                      ? '${(net / income * 100).round()}% da renda'
                      : null,
                  footer: 'saldo do mês',
                  highlighted: true,
                ),
              ];

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (wide)
                    Row(
                      children: [
                        const Expanded(
                          child: PageHeading(
                            'Relatórios',
                            'Todos os valores são calculados dos dados locais.',
                          ),
                        ),
                        const SizedBox(width: 12),
                        MonthSelector(
                          month: month,
                          compact: true,
                          onChanged: (value) => setState(() => month = value),
                        ),
                      ],
                    )
                  else ...[
                    const PageHeading(
                      'Relatórios',
                      'Todos os valores são calculados dos dados locais.',
                    ),
                    const SizedBox(height: 12),
                    MonthSelector(
                      month: month,
                      onChanged: (value) => setState(() => month = value),
                    ),
                  ],
                  const SizedBox(height: 14),
                  if (wide)
                    Row(
                      children: [
                        for (var i = 0; i < kpiCards.length; i++) ...[
                          Expanded(child: kpiCards[i]),
                          if (i < kpiCards.length - 1)
                            const SizedBox(width: 12),
                        ],
                      ],
                    )
                  else ...[
                    Row(
                      children: [
                        Expanded(child: kpiCards[0]),
                        const SizedBox(width: 10),
                        Expanded(child: kpiCards[1]),
                      ],
                    ),
                    const SizedBox(height: 10),
                    kpiCards[2],
                  ],
                  const SizedBox(height: 14),
                  if (wide)
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 6,
                          child: MonthlyEvolution(
                            transactions: widget.transactions,
                            month: month,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          flex: 5,
                          child: CategorySummary(transactions: current),
                        ),
                      ],
                    )
                  else ...[
                    MonthlyEvolution(
                      transactions: widget.transactions,
                      month: month,
                    ),
                    const SizedBox(height: 14),
                    CategorySummary(transactions: current),
                  ],
                ],
              );
            },
          ),
        ),
      ],
    );
  }
}

class MonthlyEvolution extends StatelessWidget {
  const MonthlyEvolution({
    super.key,
    required this.transactions,
    required this.month,
  });

  final List<FinanceTransaction> transactions;
  final DateTime month;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final months = List.generate(6, (index) => addMonths(month, index - 5));
    final values = months
        .map(
          (target) => transactions
              .where(
                (item) => item.isExpense && sameMonth(item.dueDate, target),
              )
              .fold(0.0, (sum, item) => sum + item.amount),
        )
        .toList();
    final maxValue = values.fold(1.0, math.max);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Evolução de gastos',
                    style: TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                Text(
                  '6 MESES',
                  style: SaldoTextStyles.monoMeta(context, fontSize: 10.5),
                ),
              ],
            ),
            const SizedBox(height: 18),
            SizedBox(
              height: 185,
              child: BarChart(
                BarChartData(
                  maxY: maxValue * 1.18,
                  gridData: FlGridData(
                    show: true,
                    drawVerticalLine: false,
                    horizontalInterval: math.max(maxValue / 3, 1),
                    getDrawingHorizontalLine: (_) => FlLine(
                      color: colors.outline.withValues(alpha: .18),
                      strokeWidth: 1,
                      dashArray: const [4, 4],
                    ),
                  ),
                  borderData: FlBorderData(show: false),
                  titlesData: FlTitlesData(
                    topTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    rightTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    leftTitles: const AxisTitles(
                      sideTitles: SideTitles(showTitles: false),
                    ),
                    bottomTitles: AxisTitles(
                      sideTitles: SideTitles(
                        showTitles: true,
                        reservedSize: 24,
                        getTitlesWidget: (value, _) {
                          final index = value.round();
                          if (index < 0 || index >= months.length) {
                            return const SizedBox.shrink();
                          }
                          final isCurrent = index == months.length - 1;
                          return Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text(
                              monthLabel(months[index]).substring(0, 3),
                              style: SaldoTextStyles.monoMeta(
                                context,
                                fontSize: 10.5,
                                color: isCurrent
                                    ? colors.onSurface
                                    : colors.onSurfaceVariant,
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                  barTouchData: BarTouchData(
                    touchTooltipData: BarTouchTooltipData(
                      getTooltipColor: (_) => SaldoBrandColors.forestDeep,
                      tooltipBorderRadius: BorderRadius.circular(10),
                      getTooltipItem: (group, _, rod, _) => BarTooltipItem(
                        '${monthLabel(months[group.x])}\n${money(rod.toY)}',
                        const TextStyle(
                          color: SaldoBrandColors.beige50,
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          fontFeatures: SaldoTextStyles.tabularFeatures,
                        ),
                      ),
                    ),
                  ),
                  barGroups: [
                    for (var i = 0; i < months.length; i++)
                      BarChartGroupData(
                        x: i,
                        barRods: [
                          BarChartRodData(
                            toY: values[i],
                            width: 24,
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(8),
                            ),
                            color: i == months.length - 1
                                ? colors.primary
                                : colors.primary.withValues(alpha: .42),
                          ),
                        ],
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

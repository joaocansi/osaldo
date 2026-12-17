part of '../reports_page.dart';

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

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'Evolução de gastos',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
              ),
              Text(
                '6 MESES',
                style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 170,
            child: BarChart(
              BarChartData(
                maxY: maxValue * 1.18,
                gridData: FlGridData(
                  show: true,
                  drawVerticalLine: false,
                  horizontalInterval: math.max(maxValue / 3, 1),
                  getDrawingHorizontalLine: (_) => FlLine(
                    color: saldoHairlineBorder(context),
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
                              fontSize: 11.5,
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
                    getTooltipColor: (_) => SaldoBrandColors.ink,
                    tooltipBorderRadius: BorderRadius.circular(10),
                    getTooltipItem: (group, _, rod, _) => BarTooltipItem(
                      '${monthLabel(months[group.x])}\n${money(rod.toY)}',
                      const TextStyle(
                        color: SaldoBrandColors.white,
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
                            top: Radius.circular(7),
                          ),
                          color: i == months.length - 1
                              ? context.accentBlue
                              : colors.surfaceContainerHighest,
                        ),
                      ],
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

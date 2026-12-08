part of '../reports_page.dart';

class _SavingsRateSixMonthsCard extends StatelessWidget {
  const _SavingsRateSixMonthsCard({
    required this.transactions,
    required this.month,
  });

  final List<FinanceTransaction> transactions;
  final DateTime month;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final months = List.generate(6, (i) => addMonths(month, i - 5));
    final rates = <double>[];
    for (final m in months) {
      final inc = transactions
          .where((t) => t.isIncome && sameMonth(t.dueDate, m))
          .fold(0.0, (s, t) => s + t.amount);
      final exp = transactions
          .where((t) => t.isExpense && sameMonth(t.dueDate, m))
          .fold(0.0, (s, t) => s + t.amount);
      rates.add(inc > 0 ? ((inc - exp) / inc * 100).clamp(0.0, 100.0) : 0.0);
    }
    final avgRate = rates.fold(0.0, (s, r) => s + r) / rates.length;
    final maxRate = math.max(30.0, rates.fold(0.0, math.max));

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 4,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text(
                'Taxa de poupança (6 meses)',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Meta: 30%',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 120,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < months.length; i++)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Expanded(
                            child: Align(
                              alignment: Alignment.bottomCenter,
                              child: FractionallySizedBox(
                                heightFactor: (rates[i] / maxRate).clamp(
                                  0.10,
                                  1.0,
                                ),
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: i == months.length - 1
                                        ? context.accentGreen
                                        : context.accentGreen.withValues(
                                            alpha: .26,
                                          ),
                                    borderRadius: const BorderRadius.vertical(
                                      top: Radius.circular(6),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            monthLabel(months[i]).substring(0, 3),
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: i == months.length - 1
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: i == months.length - 1
                                  ? context.accentGreen
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Text(
            'Média semestral: ${avgRate.toStringAsFixed(1).replaceAll('.', ',')}% da renda poupada.',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ],
      ),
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

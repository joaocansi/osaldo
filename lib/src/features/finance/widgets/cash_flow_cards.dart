part of 'finance_widgets.dart';

class CashFlowProjectionCard extends StatelessWidget {
  const CashFlowProjectionCard({
    super.key,
    required this.projections,
    this.title = 'Evolução do caixa',
    this.chartHeight = 250,
    this.compact = false,
  });

  final List<CashFlowProjection> projections;
  final String title;
  final double chartHeight;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    return Card(
      child: Padding(
        padding: EdgeInsets.all(compact ? 16 : 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: TextStyle(
                      fontSize: compact ? 16 : 17.5,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -.2,
                    ),
                  ),
                ),
                if (!compact && projections.isNotEmpty)
                  Text(
                    'Projeção ${projections.length}m',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11),
                  ),
              ],
            ),
            SizedBox(height: compact ? 14 : 20),
            if (projections.isEmpty)
              SizedBox(
                height: compact ? 90 : 180,
                child: Center(
                  child: Text(
                    'Ainda não há dados para projetar.',
                    style: TextStyle(
                      color: colors.onSurfaceVariant,
                      fontSize: 13,
                    ),
                  ),
                ),
              )
            else ...[
              SizedBox(
                height: chartHeight,
                child: _CashFlowLineChart(
                  projections: projections,
                  showBottomTitles: !compact,
                ),
              ),
              if (!compact) ...[
                const SizedBox(height: 16),
                Divider(height: 1, color: saldoHairlineBorder(context)),
                const SizedBox(height: 12),
                LayoutBuilder(
                  builder: (_, box) {
                    final visible = projections.take(3).toList();
                    if (box.maxWidth < 340) {
                      return Column(
                        children: [
                          for (var i = 0; i < visible.length; i++) ...[
                            _CashFlowFooterStat(
                              projection: visible[i],
                              financeColors: financeColors,
                            ),
                            if (i < visible.length - 1)
                              const SizedBox(height: 8),
                          ],
                        ],
                      );
                    }
                    return Row(
                      children: [
                        for (var i = 0; i < visible.length; i++) ...[
                          Expanded(
                            child: _CashFlowFooterStat(
                              projection: visible[i],
                              financeColors: financeColors,
                            ),
                          ),
                          if (i < visible.length - 1) const SizedBox(width: 12),
                        ],
                      ],
                    );
                  },
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }
}

class _CashFlowFooterStat extends StatelessWidget {
  const _CashFlowFooterStat({
    required this.projection,
    required this.financeColors,
  });

  final CashFlowProjection projection;
  final FinanceColors financeColors;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final label = monthLabel(projection.month);
    final shortMonth = label.length >= 3 ? label.substring(0, 3) : label;
    final balanceColor = projection.endingBalanceCents >= 0
        ? colors.onSurface
        : financeColors.expense;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '$shortMonth ${projection.month.year}',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 11,
            color: colors.onSurfaceVariant,
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          money(projection.endingBalance),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: SaldoTextStyles.money(
            context,
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: balanceColor,
          ),
        ),
      ],
    );
  }
}

class _CashFlowLineChart extends StatelessWidget {
  const _CashFlowLineChart({
    required this.projections,
    this.showBottomTitles = true,
  });

  final List<CashFlowProjection> projections;
  final bool showBottomTitles;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    final gridColor = dark
        ? Colors.white.withValues(alpha: .06)
        : const Color(0xff1E2429).withValues(alpha: .07);

    final effective = projections.length == 1
        ? [projections.first, projections.first]
        : projections;
    final values = effective.map((p) => p.endingBalance).toList();
    final rawMin = values.reduce(math.min);
    final rawMax = values.reduce(math.max);
    final span = (rawMax - rawMin).abs();
    final pad = span == 0 ? math.max(rawMax.abs() * 0.2, 100.0) : span * 0.22;
    final minY = rawMin - pad;
    final maxY = rawMax + pad;
    final spots = [
      for (var i = 0; i < effective.length; i++)
        FlSpot(i.toDouble(), effective[i].endingBalance),
    ];

    return LineChart(
      LineChartData(
        minY: minY,
        maxY: maxY,
        gridData: FlGridData(
          show: true,
          drawVerticalLine: false,
          horizontalInterval: (maxY - minY) / 4,
          getDrawingHorizontalLine: (_) =>
              FlLine(color: gridColor, strokeWidth: 1),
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
              showTitles: showBottomTitles,
              reservedSize: 26,
              interval: 1,
              getTitlesWidget: (value, meta) {
                final index = value.round();
                if (index < 0 || index >= projections.length) {
                  return const SizedBox.shrink();
                }
                final label = monthLabel(projections[index].month);
                final short = label.length >= 3 ? label.substring(0, 3) : label;
                return Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: Text(
                    short,
                    style: TextStyle(
                      fontSize: 11,
                      color: theme.colorScheme.onSurfaceVariant,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        lineTouchData: LineTouchData(
          handleBuiltInTouches: true,
          getTouchedSpotIndicator: (_, spotIndexes) => spotIndexes
              .map(
                (_) => TouchedSpotIndicatorData(
                  FlLine(
                    color: theme.colorScheme.primary.withValues(alpha: .32),
                    strokeWidth: 1,
                  ),
                  FlDotData(
                    show: true,
                    getDotPainter: (_, _, _, _) => FlDotCirclePainter(
                      radius: 5,
                      color: theme.colorScheme.primary,
                      strokeWidth: 2.5,
                      strokeColor: dark
                          ? SaldoBrandColors.darkSurface
                          : SaldoBrandColors.white,
                    ),
                  ),
                ),
              )
              .toList(),
          touchTooltipData: LineTouchTooltipData(
            getTooltipColor: (_) => SaldoBrandColors.forestDeep,
            tooltipBorder: BorderSide(
              color: Colors.white.withValues(alpha: .14),
            ),
            tooltipBorderRadius: BorderRadius.circular(10),
            tooltipPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 8,
            ),
            getTooltipItems: (touched) => touched.map((spot) {
              final idx = spot.x.round().clamp(0, projections.length - 1);
              final p = projections[idx];
              return LineTooltipItem(
                '${monthLabel(p.month)}\n',
                TextStyle(
                  color: SaldoBrandColors.beige50.withValues(alpha: .78),
                  fontSize: 11.5,
                  fontWeight: FontWeight.w500,
                ),
                children: [
                  TextSpan(
                    text: money(p.endingBalance),
                    style: const TextStyle(
                      color: SaldoBrandColors.white,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ],
              );
            }).toList(),
          ),
        ),
        lineBarsData: [
          LineChartBarData(
            spots: spots,
            isCurved: true,
            curveSmoothness: 0.36,
            color: theme.colorScheme.primary,
            barWidth: 2.6,
            isStrokeCapRound: true,
            dotData: const FlDotData(show: false),
            belowBarData: BarAreaData(
              show: true,
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  theme.colorScheme.primary.withValues(alpha: dark ? .30 : .20),
                  theme.colorScheme.primary.withValues(alpha: dark ? .08 : .05),
                  theme.colorScheme.primary.withValues(alpha: .0),
                ],
                stops: const [0.0, 0.6, 1.0],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class ProjectionCard extends StatelessWidget {
  const ProjectionCard({
    super.key,
    required this.transactions,
    required this.month,
  });

  final List<FinanceTransaction> transactions;
  final DateTime month;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Próximos meses',
              style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 2),
            Text(
              'Valores já comprometidos em parcelas e recorrências',
              style: TextStyle(fontSize: 11.5, color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: 14),
            Row(
              children: List.generate(3, (index) {
                final target = addMonths(month, index + 1);
                final incoming = transactions
                    .where(
                      (item) =>
                          item.isIncome && sameMonth(item.dueDate, target),
                    )
                    .fold(0.0, (sum, item) => sum + item.amount);
                final outgoing = transactions
                    .where(
                      (item) =>
                          item.isExpense && sameMonth(item.dueDate, target),
                    )
                    .fold(0.0, (sum, item) => sum + item.amount);
                return Expanded(
                  child: Container(
                    margin: EdgeInsets.only(right: index < 2 ? 8 : 0),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: colors.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: saldoHairlineBorder(context)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          monthLabel(target).split(' ').first.substring(0, 3),
                          style: SaldoTextStyles.monoMeta(
                            context,
                            fontSize: 11,
                            color: colors.onSurface,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          '- ${money(outgoing)}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: SaldoTextStyles.money(
                            context,
                            color: FinanceColors.of(context).expense,
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '+ ${money(incoming)}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: SaldoTextStyles.money(
                            context,
                            color: FinanceColors.of(context).income,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ),
          ],
        ),
      ),
    );
  }
}

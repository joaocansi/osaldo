part of '../reports_page.dart';

class _AnalyticsKpiStrip extends StatelessWidget {
  const _AnalyticsKpiStrip({
    required this.wide,
    required this.savingsRate,
    required this.savedAmount,
    required this.hasNetWorth,
    required this.netWorth,
    required this.totalCash,
    required this.totalInvoices,
    required this.dailyAvg,
    required this.cardPct,
    required this.totalExpense,
  });

  final bool wide, hasNetWorth;
  final double savingsRate,
      savedAmount,
      netWorth,
      totalCash,
      totalInvoices,
      dailyAvg,
      totalExpense;
  final int cardPct;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final cells = [
      (
        label: 'Taxa de poupança',
        value: '${savingsRate.toStringAsFixed(1).replaceAll('.', ',')}%',
        sub:
            '${savedAmount >= 0 ? '+' : ''}${money(savedAmount)} ${savedAmount >= 0 ? 'economizados' : 'no déficit'}',
        color: savingsRate >= 0 ? context.accentGreen : context.accentRed,
      ),
      (
        label: hasNetWorth ? 'Patrimônio líquido' : 'Saídas no período',
        value: hasNetWorth ? money(netWorth) : money(totalExpense),
        sub: hasNetWorth
            ? 'Contas ${compactMoney(totalCash)} − Faturas ${compactMoney(totalInvoices)}'
            : 'total de despesas',
        color: colors.onSurface,
      ),
      (
        label: 'Média de gasto diário',
        value: money(dailyAvg),
        sub: 'por dia no período',
        color: colors.onSurface,
      ),
      (
        label: 'Concentração em cartões',
        value: '$cardPct%',
        sub: cardPct > 65
            ? 'alta concentração no crédito'
            : 'das despesas totais',
        color: context.accentBlue,
      ),
    ];

    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 15),
      child: wide
          ? Row(
              children: [
                for (var i = 0; i < cells.length; i++) ...[
                  if (i > 0)
                    Container(
                      width: 1,
                      height: 46,
                      margin: const EdgeInsets.symmetric(horizontal: 14),
                      color: saldoHairlineBorder(context),
                    ),
                  Expanded(
                    child: _AnalyticsKpiCell(
                      label: cells[i].label,
                      value: cells[i].value,
                      sub: cells[i].sub,
                      color: cells[i].color,
                    ),
                  ),
                ],
              ],
            )
          : Wrap(
              spacing: 20,
              runSpacing: 14,
              children: [
                for (final cell in cells)
                  SizedBox(
                    width: 145,
                    child: _AnalyticsKpiCell(
                      label: cell.label,
                      value: cell.value,
                      sub: cell.sub,
                      color: cell.color,
                    ),
                  ),
              ],
            ),
    );
  }
}

class _AnalyticsKpiCell extends StatelessWidget {
  const _AnalyticsKpiCell({
    required this.label,
    required this.value,
    required this.sub,
    required this.color,
  });

  final String label, value, sub;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
        ),
        const SizedBox(height: 3),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 21,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          sub,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(fontSize: 11.5, color: colors.onSurfaceVariant),
        ),
      ],
    );
  }
}

class _SpendingXRayCard extends StatelessWidget {
  const _SpendingXRayCard({
    required this.fixed,
    required this.installment,
    required this.variable,
    required this.transactions,
    required this.month,
  });

  final double fixed, installment, variable;
  final List<FinanceTransaction> transactions;
  final DateTime month;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final total = fixed + installment + variable;
    final fixedPct = total > 0 ? (fixed / total * 100).round() : 0;
    final instPct = total > 0 ? (installment / total * 100).round() : 0;
    final varPct = total > 0 ? (100 - fixedPct - instPct).clamp(0, 100) : 0;

    final months = List.generate(6, (i) => addMonths(month, i - 5));
    final fixedSeries = <FlSpot>[];
    final instSeries = <FlSpot>[];
    var maxY = 1.0;
    for (var i = 0; i < months.length; i++) {
      final m = months[i];
      final f = transactions
          .where(
            (t) =>
                t.isExpense &&
                t.isRecurring &&
                !t.isInstallment &&
                sameMonth(t.dueDate, m),
          )
          .fold(0.0, (s, t) => s + t.amount);
      final p = transactions
          .where(
            (t) => t.isExpense && t.isInstallment && sameMonth(t.dueDate, m),
          )
          .fold(0.0, (s, t) => s + t.amount);
      maxY = math.max(maxY, math.max(f, p));
      fixedSeries.add(FlSpot(i.toDouble(), f));
      instSeries.add(FlSpot(i.toDouble(), p));
    }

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
                'Raio-X dos gastos (Fixo · Parcelado · Variável)',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Total ${money(total)}',
                style: SaldoTextStyles.monoMeta(context, fontSize: 12),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: SizedBox(
              height: 10,
              child: total <= 0
                  ? Container(color: colors.surfaceContainerHighest)
                  : Row(
                      children: [
                        if (fixedPct > 0)
                          Expanded(
                            flex: fixedPct,
                            child: Container(color: colors.onSurface),
                          ),
                        if (instPct > 0)
                          Expanded(
                            flex: instPct,
                            child: Container(color: context.accentBlue),
                          ),
                        if (varPct > 0)
                          Expanded(
                            flex: varPct,
                            child: Container(
                              color: colors.onSurfaceVariant.withValues(
                                alpha: .35,
                              ),
                            ),
                          ),
                      ],
                    ),
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _XRayPill(
                dot: colors.onSurface,
                label: 'Fixo ($fixedPct%)',
                value: money(fixed),
              ),
              _XRayPill(
                dot: context.accentBlue,
                label: 'Parcelado ($instPct%)',
                value: money(installment),
              ),
              _XRayPill(
                dot: colors.onSurfaceVariant.withValues(alpha: .55),
                label: 'Variável ($varPct%)',
                value: money(variable),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 108,
            child: LineChart(
              LineChartData(
                minY: 0,
                maxY: maxY * 1.2,
                gridData: const FlGridData(show: false),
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
                      interval: 1,
                      reservedSize: 22,
                      getTitlesWidget: (v, _) {
                        final idx = v.round();
                        if (idx < 0 || idx >= months.length) {
                          return const SizedBox.shrink();
                        }
                        return Padding(
                          padding: const EdgeInsets.only(top: 5),
                          child: Text(
                            monthLabel(months[idx]).substring(0, 3),
                            style: SaldoTextStyles.monoMeta(
                              context,
                              fontSize: 11.5,
                              color: idx == months.length - 1
                                  ? colors.onSurface
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
                lineBarsData: [
                  LineChartBarData(
                    spots: fixedSeries,
                    isCurved: true,
                    color: colors.onSurface.withValues(alpha: .78),
                    barWidth: 2,
                    dotData: const FlDotData(show: false),
                  ),
                  LineChartBarData(
                    spots: instSeries,
                    isCurved: true,
                    color: context.accentBlue,
                    barWidth: 2,
                    dotData: const FlDotData(show: false),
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

class _XRayPill extends StatelessWidget {
  const _XRayPill({
    required this.dot,
    required this.label,
    required this.value,
  });

  final Color dot;
  final String label, value;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SurfacePanel(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      radius: 10,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 3),
          Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 14.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

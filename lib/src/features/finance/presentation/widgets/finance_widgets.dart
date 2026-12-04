import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import '../extensions/transaction_style.dart';
import 'card_visual_themes.dart';

class MonthSelector extends StatelessWidget {
  const MonthSelector({
    super.key,
    required this.month,
    required this.onChanged,
    this.compact = false,
  });

  final DateTime month;
  final ValueChanged<DateTime> onChanged;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final labelWidget = TextButton(
      style: TextButton.styleFrom(
        padding: EdgeInsets.symmetric(horizontal: compact ? 10 : 12),
        minimumSize: const Size(0, 36),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
      onPressed: () async {
        final selected = await showDatePicker(
          context: context,
          initialDate: month,
          firstDate: DateTime(1),
          lastDate: DateTime(9999, 12, 31),
          initialDatePickerMode: DatePickerMode.year,
          helpText: 'Escolha o mês',
        );
        if (selected != null) onChanged(monthStart(selected));
      },
      child: Text(
        monthLabel(month),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: colors.onSurface,
        ),
      ),
    );

    return Container(
      height: 42,
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Row(
        mainAxisSize: compact ? MainAxisSize.min : MainAxisSize.max,
        children: [
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 34, height: 36),
            padding: EdgeInsets.zero,
            tooltip: 'Mês anterior',
            onPressed: () => onChanged(addMonths(month, -1)),
            icon: Icon(
              Icons.chevron_left_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
          if (compact) labelWidget else Expanded(child: labelWidget),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 34, height: 36),
            padding: EdgeInsets.zero,
            tooltip: 'Próximo mês',
            onPressed: () => onChanged(addMonths(month, 1)),
            icon: Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class SummaryCard extends StatelessWidget {
  const SummaryCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
    required this.footer,
    this.highlighted = false,
    this.valueColor,
    this.badgeText,
    this.badgeColor,
    this.showFooter = true,
  });

  final String label, value, footer;
  final IconData icon;
  final Color color;
  final bool highlighted;
  final Color? valueColor;
  final String? badgeText;
  final Color? badgeColor;
  final bool showFooter;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final resolvedBadgeColor = badgeColor ?? color;

    final content = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: highlighted
                        ? SaldoBrandColors.beige50.withValues(alpha: .88)
                        : colors.onSurfaceVariant,
                  ),
                ),
              ),
              if (badgeText != null) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: highlighted
                        ? Colors.white.withValues(alpha: .16)
                        : resolvedBadgeColor.withValues(alpha: .14),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    badgeText!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: highlighted
                          ? SaldoBrandColors.white
                          : resolvedBadgeColor,
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: 10),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: SaldoTextStyles.money(
                context,
                fontSize: highlighted ? 32 : 28,
                fontWeight: highlighted ? FontWeight.w700 : FontWeight.w600,
                color: highlighted
                    ? SaldoBrandColors.white
                    : (valueColor ?? colors.onSurface),
              ),
            ),
          ),
          if (showFooter && footer.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              footer,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 13.5,
                color: highlighted
                    ? SaldoBrandColors.beige50.withValues(alpha: .82)
                    : colors.onSurfaceVariant,
                fontWeight: FontWeight.w500,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
          ],
        ],
      ),
    );

    if (highlighted) {
      return Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: dark
                ? const [Color(0xff16382B), Color(0xff23523E)]
                : const [SaldoBrandColors.forestDeep, SaldoBrandColors.moss],
          ),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: dark
                ? SaldoBrandColors.darkBorder
                : SaldoBrandColors.forest,
          ),
        ),
        child: content,
      );
    }

    return Card(child: content);
  }
}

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

class AccountMiniCard extends StatelessWidget {
  const AccountMiniCard({
    super.key,
    required this.account,
    required this.value,
    required this.available,
    required this.onTap,
    this.detail,
  });

  final FinanceAccount account;
  final double value, available;
  final VoidCallback onTap;
  final String? detail;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);
    final usedRatio = account.isCard && account.limit > 0
        ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
        : 0.45;
    final cardTheme = account.isCard
        ? resolveCardVisualTheme(
            name: account.name,
            cardStyle: account.cardStyle,
          )
        : null;

    return SizedBox(
      width: 188,
      child: Card(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    if (cardTheme != null)
                      Container(
                        width: 22,
                        height: 22,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: cardTheme.gradientColors,
                          ),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          Icons.credit_card_rounded,
                          color: cardTheme.foregroundColor,
                          size: 13,
                        ),
                      )
                    else
                      Icon(
                        Icons.account_balance_wallet_outlined,
                        color: colors.onSurfaceVariant,
                        size: 16,
                      ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        account.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const Spacer(),
                Text(
                  money(value),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: account.isCard
                        ? usedRatio
                        : (value > 0 ? 0.65 : 0.15),
                    minHeight: 5,
                    backgroundColor: dark
                        ? Colors.white.withValues(alpha: .08)
                        : SaldoBrandColors.beige200,
                    color: account.isCard && usedRatio > .85
                        ? financeColors.expense
                        : colors.primary,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class CategorySummary extends StatelessWidget {
  const CategorySummary({super.key, required this.transactions});

  final List<FinanceTransaction> transactions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final totals = <String, double>{};
    var grandTotal = 0.0;
    for (final item in transactions.where((item) => item.isExpense)) {
      totals[item.category] = (totals[item.category] ?? 0) + item.amount;
      grandTotal += item.amount;
    }
    final sorted = totals.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    final maxValue = sorted.isEmpty ? 1.0 : sorted.first.value;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Gastos por categoria',
                    style: TextStyle(
                      fontSize: 17.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (grandTotal > 0)
                  Text(
                    money(grandTotal),
                    style: SaldoTextStyles.monoMeta(context, fontSize: 13),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            if (sorted.isEmpty)
              Text(
                'Nenhuma despesa neste mês.',
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 14),
              )
            else
              ...sorted.take(5).map((entry) {
                final share = grandTotal <= 0
                    ? 0
                    : (entry.value / grandTotal * 100).round();
                return Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              entry.key,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          Text(
                            '$share% · ',
                            style: SaldoTextStyles.monoMeta(
                              context,
                              fontSize: 12.5,
                            ),
                          ),
                          Text(
                            money(entry.value),
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 7),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(99),
                        child: LinearProgressIndicator(
                          value: entry.value / maxValue,
                          minHeight: 7,
                          backgroundColor: dark
                              ? Colors.white.withValues(alpha: .08)
                              : SaldoBrandColors.beige200,
                          color: colors.primary,
                        ),
                      ),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

class TransactionTile extends StatelessWidget {
  const TransactionTile({
    super.key,
    required this.item,
    this.account,
    this.onTap,
    this.onActions,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final VoidCallback? onTap;
  final VoidCallback? onActions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final amountColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? colors.onSurface
        : financeColors.expense;
    final iconColor = item.isIncome
        ? financeColors.income
        : item.isTransfer || item.isCardPayment
        ? financeColors.transfer
        : financeColors.expense;

    return InkWell(
      onTap: onTap ?? onActions,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: iconColor.withValues(alpha: .14),
                shape: BoxShape.circle,
              ),
              child: Icon(item.icon, color: iconColor, size: 20),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Wrap(
                    spacing: 6,
                    runSpacing: 4,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      if (item.isInstallment)
                        StatusPill(
                          '${item.installmentNumber}/${item.installmentCount}',
                          colors.onSurfaceVariant,
                          compact: true,
                        ),
                      StatusPill(
                        statusLabel(item.status),
                        statusColor(context, item.status),
                        compact: true,
                      ),
                      if (account != null)
                        Text(
                          account!.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      if (item.isRecurring)
                        Icon(
                          Icons.repeat_rounded,
                          size: 14,
                          color: colors.onSurfaceVariant,
                        ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Text(
              '${item.isIncome
                  ? '+'
                  : item.isTransfer
                  ? ''
                  : '-'}${money(item.amount)}',
              style: SaldoTextStyles.money(
                context,
                color: amountColor,
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (onActions != null) ...[
              const SizedBox(width: 2),
              IconButton(
                visualDensity: VisualDensity.compact,
                constraints: const BoxConstraints.tightFor(
                  width: 28,
                  height: 28,
                ),
                padding: EdgeInsets.zero,
                tooltip: 'Ações da transação',
                onPressed: onActions,
                icon: Icon(
                  Icons.more_vert_rounded,
                  size: 17,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class StatusPill extends StatelessWidget {
  const StatusPill(this.label, this.color, {super.key, this.compact = false});

  final String label;
  final Color color;
  final bool compact;

  @override
  Widget build(BuildContext context) => Container(
    margin: compact ? EdgeInsets.zero : const EdgeInsets.only(left: 5, top: 2),
    padding: EdgeInsets.symmetric(
      horizontal: compact ? 8 : 8,
      vertical: compact ? 2.5 : 3,
    ),
    decoration: BoxDecoration(
      color: color.withValues(alpha: .14),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: color,
        fontSize: compact ? 11.5 : 12,
        fontWeight: FontWeight.w600,
      ),
    ),
  );
}

String statusLabel(String status) => status == 'paid'
    ? 'Pago'
    : status == 'pending'
    ? 'Pendente'
    : 'Previsto';

Color statusColor(BuildContext context, String status) {
  final colors = FinanceColors.of(context);
  return status == 'paid'
      ? colors.income
      : status == 'pending'
      ? colors.warning
      : colors.installment;
}

class PageHeading extends StatelessWidget {
  const PageHeading(this.title, this.subtitle, {super.key});

  final String title, subtitle;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 28,
            fontWeight: FontWeight.w700,
            letterSpacing: -.4,
            color: dark
                ? SaldoBrandColors.beige50
                : SaldoBrandColors.forestDeep,
          ),
        ),
        if (subtitle.isNotEmpty) ...[
          const SizedBox(height: 5),
          Text(
            subtitle,
            style: TextStyle(
              fontSize: 15,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ],
    );
  }
}

/// Primary desktop register button that respects the user's chosen default mode
/// (AI quick entry or manual form) while keeping the alternate mode one click away.
class QuickRegisterSplitButton extends StatelessWidget {
  const QuickRegisterSplitButton({
    super.key,
    required this.aiPrimary,
    required this.voiceEnabled,
    required this.onPrimary,
    this.onAlternative,
  });

  final bool aiPrimary;
  final bool voiceEnabled;
  final VoidCallback onPrimary;
  final VoidCallback? onAlternative;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final primaryIcon = aiPrimary
        ? (voiceEnabled ? Icons.mic_none_rounded : Icons.auto_awesome_rounded)
        : Icons.add_rounded;
    final primaryLabel = aiPrimary ? 'Lançar com IA' : 'Registrar';
    final altLabel = aiPrimary ? 'Lançamento manual' : 'Lançar com IA';
    final altIcon = aiPrimary
        ? Icons.list_alt_rounded
        : (voiceEnabled ? Icons.mic_none_rounded : Icons.auto_awesome_rounded);

    if (onAlternative == null) {
      return FilledButton.icon(
        onPressed: onPrimary,
        style: FilledButton.styleFrom(
          backgroundColor: colors.primary,
          foregroundColor: colors.onPrimary,
          minimumSize: const Size(0, 42),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        icon: Icon(primaryIcon, size: 19),
        label: Text(
          primaryLabel,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        ),
      );
    }

    return Material(
      color: colors.primary,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: SizedBox(
        height: 42,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              onTap: onPrimary,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 15),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(primaryIcon, size: 18, color: colors.onPrimary),
                    const SizedBox(width: 7),
                    Text(
                      primaryLabel,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: colors.onPrimary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Container(
              width: 1,
              height: 22,
              color: colors.onPrimary.withValues(alpha: .25),
            ),
            PopupMenuButton<String>(
              tooltip: 'Outras formas de lançar',
              position: PopupMenuPosition.under,
              offset: const Offset(0, 6),
              onSelected: (_) => onAlternative?.call(),
              itemBuilder: (_) => [
                PopupMenuItem<String>(
                  value: 'alt',
                  child: Row(
                    children: [
                      Icon(altIcon, size: 18, color: colors.primary),
                      const SizedBox(width: 10),
                      Text(
                        altLabel,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 9),
                child: Icon(
                  Icons.keyboard_arrow_down_rounded,
                  size: 20,
                  color: colors.onPrimary,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

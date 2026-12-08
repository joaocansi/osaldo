import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:core/core.dart';

import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/finance_widgets.dart';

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
    final savedAmount = totalIncome - totalExpense;
    final savingsRate = totalIncome > 0
        ? (savedAmount / totalIncome * 100)
        : 0.0;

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
    for (final tx in expenses) {
      final idx = (tx.date.weekday - 1).clamp(0, 6);
      weekdayTotals[idx] += tx.amount;
      weekdayCounts[idx] += 1;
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
                    savingsRate: savingsRate,
                    savedAmount: savedAmount,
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
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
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
                          child: _CategoryDeviationCard(deviations: deviations),
                        ),
                      ],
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
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: _WeekdaySpendCard(totals: weekdayTotals),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: _TopMerchantsCard(
                            merchants: topMerchants.take(5).toList(),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: _SavingsRateSixMonthsCard(
                            transactions: widget.transactions,
                            month: _month,
                          ),
                        ),
                      ],
                    )
                  else ...[
                    _WeekdaySpendCard(totals: weekdayTotals),
                    const SizedBox(height: 12),
                    _TopMerchantsCard(merchants: topMerchants.take(5).toList()),
                    const SizedBox(height: 12),
                    _SavingsRateSixMonthsCard(
                      transactions: widget.transactions,
                      month: _month,
                    ),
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

class _CategoryDeviationCard extends StatelessWidget {
  const _CategoryDeviationCard({required this.deviations});

  final List<({String category, double current, double avg3m, double deltaPct})>
  deviations;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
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
                'Variação vs. média de 3 meses',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Desvios automáticos',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (deviations.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                'Sem despesas neste mês para comparar com sua média trimestral.',
                style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
              ),
            )
          else
            for (var i = 0; i < deviations.take(5).length; i++) ...[
              if (i > 0)
                Divider(height: 14, color: saldoHairlineBorder(context)),
              Builder(
                builder: (context) {
                  final d = deviations[i];
                  final up = d.deltaPct > 0;
                  final badgeColor = d.avg3m <= 0
                      ? colors.onSurfaceVariant
                      : up
                      ? context.accentRed
                      : context.accentGreen;
                  final badgeLabel = d.avg3m <= 0
                      ? 'Novo'
                      : '${up ? '+' : ''}${d.deltaPct.round()}%';
                  return Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              d.category,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            Text(
                              d.avg3m > 0
                                  ? 'Média ${compactMoney(d.avg3m)} → Atual ${compactMoney(d.current)}'
                                  : 'Sem histórico nos 3 meses anteriores',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        money(d.current),
                        style: SaldoTextStyles.money(
                          context,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusPill(badgeLabel, badgeColor, compact: true),
                    ],
                  );
                },
              ),
            ],
        ],
      ),
    );
  }
}

class _WeekdaySpendCard extends StatelessWidget {
  const _WeekdaySpendCard({required this.totals});

  final List<double> totals;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const fullNames = [
      'segundas',
      'terças',
      'quartas',
      'quintas',
      'sextas',
      'sábados',
      'domingos',
    ];
    final maxVal = totals.fold(0.0, math.max);
    final peakIdx = maxVal > 0 ? totals.indexOf(maxVal) : -1;
    final avg = totals.fold(0.0, (s, v) => s + v) / 7;
    final pctAbove = avg > 0 && peakIdx >= 0
        ? (((totals[peakIdx] - avg) / avg) * 100).round()
        : 0;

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
                'Gastos por dia da semana',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              if (peakIdx >= 0)
                Text(
                  'Pico: ${labels[peakIdx]}',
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
                for (var i = 0; i < 7; i++)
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
                                heightFactor: maxVal > 0
                                    ? (totals[i] / maxVal).clamp(0.10, 1.0)
                                    : 0.10,
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: i == peakIdx
                                        ? context.accentBlue
                                        : colors.surfaceContainerHighest,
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
                            labels[i],
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: i == peakIdx
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: i == peakIdx
                                  ? context.accentBlue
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
            peakIdx >= 0 && pctAbove > 0
                ? 'Você gasta $pctAbove% acima da média às ${fullNames[peakIdx]}.'
                : 'Seus gastos semanais aparecem aqui conforme você registra.',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _TopMerchantsCard extends StatelessWidget {
  const _TopMerchantsCard({required this.merchants});

  final List<MapEntry<String, ({double total, int count, String category})>>
  merchants;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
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
                'Onde o dinheiro mais sai',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Top estabelecimentos',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (merchants.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                'Nenhuma despesa registrada no período.',
                style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
              ),
            )
          else
            for (var i = 0; i < merchants.length; i++) ...[
              if (i > 0)
                Divider(height: 14, color: saldoHairlineBorder(context)),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          merchants[i].key,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '${merchants[i].value.count} ${merchants[i].value.count == 1 ? 'lançamento' : 'lançamentos'} · ${merchants[i].value.category}',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(merchants[i].value.total),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ],
        ],
      ),
    );
  }
}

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

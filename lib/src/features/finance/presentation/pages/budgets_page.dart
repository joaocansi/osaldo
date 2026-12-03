import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../domain/models.dart';
import '../widgets/finance_widgets.dart';

class BudgetsPage extends StatelessWidget {
  const BudgetsPage({
    super.key,
    required this.budgets,
    required this.transactions,
    required this.onSave,
    required this.onDelete,
  });

  final List<FinanceBudget> budgets;
  final List<FinanceTransaction> transactions;
  final ValueChanged<FinanceBudget> onSave, onDelete;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final daysInMonth = DateTime(now.year, now.month + 1, 0).day;
    final dayRatio = (now.day / daysInMonth).clamp(0.0, 1.0);

    final totalLimit = budgets.fold(0.0, (sum, b) => sum + b.limit);
    var totalCommitted = 0.0;
    for (final budget in budgets) {
      totalCommitted += transactions
          .where(
            (item) =>
                item.isExpense &&
                item.category == budget.category &&
                sameMonth(item.dueDate, now),
          )
          .fold(0.0, (sum, item) => sum + item.amount);
    }

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1200,
          child: LayoutBuilder(
            builder: (context, box) {
              final twoCols = box.maxWidth >= 740;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: PageHeading(
                          'Orçamento',
                          'Limites mensais incluindo valores previstos.',
                        ),
                      ),
                      const SizedBox(width: 12),
                      FilledButton.icon(
                        onPressed: () => budgetDialog(context, onSave),
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: const Text('Novo'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (budgets.isEmpty)
                    _BudgetsEmptyState(
                      onCreate: () => budgetDialog(context, onSave),
                    )
                  else ...[
                    _BudgetPacingSummary(
                      totalCommitted: totalCommitted,
                      totalLimit: totalLimit,
                      dayRatio: dayRatio,
                      dayOfMonth: now.day,
                      daysInMonth: daysInMonth,
                    ),
                    const SizedBox(height: 14),
                    if (twoCols)
                      _BudgetTwoColumnGrid(
                        budgets: budgets,
                        transactions: transactions,
                        now: now,
                        dayRatio: dayRatio,
                        onSave: onSave,
                        onDelete: onDelete,
                      )
                    else
                      for (final budget in budgets)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 11),
                          child: _BudgetCard(
                            budget: budget,
                            transactions: transactions,
                            now: now,
                            dayRatio: dayRatio,
                            onSave: onSave,
                            onDelete: onDelete,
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
  }
}

class _BudgetPacingSummary extends StatelessWidget {
  const _BudgetPacingSummary({
    required this.totalCommitted,
    required this.totalLimit,
    required this.dayRatio,
    required this.dayOfMonth,
    required this.daysInMonth,
  });

  final double totalCommitted, totalLimit, dayRatio;
  final int dayOfMonth, daysInMonth;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final ratio = totalLimit <= 0
        ? 0.0
        : (totalCommitted / totalLimit).clamp(0.0, 1.0);
    final barColor = totalCommitted > totalLimit
        ? financeColors.expense
        : ratio > .8
        ? financeColors.warning
        : financeColors.income;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'RITMO DO MÊS',
                        style: SaldoTextStyles.monoMeta(context, fontSize: 10),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${money(totalCommitted)} de ${money(totalLimit)}',
                        style: SaldoTextStyles.money(context, fontSize: 19),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  'Dia $dayOfMonth/$daysInMonth',
                  colors.onSurfaceVariant,
                ),
              ],
            ),
            const SizedBox(height: 12),
            _PaceProgressBar(
              ratio: ratio,
              dayRatio: dayRatio,
              color: barColor,
              height: 8,
            ),
            const SizedBox(height: 8),
            Text(
              'O marcador vertical indica o progresso atual do mês.',
              style: TextStyle(fontSize: 11.5, color: colors.onSurfaceVariant),
            ),
          ],
        ),
      ),
    );
  }
}

class _BudgetTwoColumnGrid extends StatelessWidget {
  const _BudgetTwoColumnGrid({
    required this.budgets,
    required this.transactions,
    required this.now,
    required this.dayRatio,
    required this.onSave,
    required this.onDelete,
  });

  final List<FinanceBudget> budgets;
  final List<FinanceTransaction> transactions;
  final DateTime now;
  final double dayRatio;
  final ValueChanged<FinanceBudget> onSave, onDelete;

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < budgets.length; i += 2) {
      rows.add(
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: _BudgetCard(
                  budget: budgets[i],
                  transactions: transactions,
                  now: now,
                  dayRatio: dayRatio,
                  onSave: onSave,
                  onDelete: onDelete,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: i + 1 < budgets.length
                    ? _BudgetCard(
                        budget: budgets[i + 1],
                        transactions: transactions,
                        now: now,
                        dayRatio: dayRatio,
                        onSave: onSave,
                        onDelete: onDelete,
                      )
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard({
    required this.budget,
    required this.transactions,
    required this.now,
    required this.dayRatio,
    required this.onSave,
    required this.onDelete,
  });

  final FinanceBudget budget;
  final List<FinanceTransaction> transactions;
  final DateTime now;
  final double dayRatio;
  final ValueChanged<FinanceBudget> onSave, onDelete;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final realized = transactions
        .where(
          (item) =>
              item.isExpense &&
              item.status == 'paid' &&
              item.category == budget.category &&
              sameMonth(item.dueDate, now),
        )
        .fold(0.0, (sum, item) => sum + item.amount);
    final planned = transactions
        .where(
          (item) =>
              item.isExpense &&
              item.status != 'paid' &&
              item.category == budget.category &&
              sameMonth(item.dueDate, now),
        )
        .fold(0.0, (sum, item) => sum + item.amount);
    final total = realized + planned;
    final ratio = budget.limit <= 0
        ? 0.0
        : (total / budget.limit).clamp(0.0, 1.0).toDouble();
    final percent = budget.limit <= 0
        ? 0
        : (total / budget.limit * 100).round();
    final color = total > budget.limit
        ? financeColors.expense
        : ratio > .8
        ? financeColors.warning
        : financeColors.income;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    budget.category,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                StatusPill('$percent%', color),
                const SizedBox(width: 4),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  tooltip: 'Editar orçamento',
                  onPressed: () => budgetDialog(context, onSave, budget),
                  icon: const Icon(Icons.edit_outlined, size: 18),
                ),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  tooltip: 'Excluir orçamento',
                  onPressed: () => onDelete(budget),
                  icon: const Icon(Icons.delete_outline_rounded, size: 18),
                ),
              ],
            ),
            Text(
              '${money(realized)} realizados + ${money(planned)} previstos',
              style: TextStyle(
                fontSize: 11.5,
                color: colors.onSurfaceVariant,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
            const SizedBox(height: 10),
            _PaceProgressBar(ratio: ratio, dayRatio: dayRatio, color: color),
            const SizedBox(height: 8),
            Text(
              '${money((budget.limit - total).clamp(0, double.infinity))} disponíveis de ${money(budget.limit)}',
              style: TextStyle(
                color: color,
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PaceProgressBar extends StatelessWidget {
  const _PaceProgressBar({
    required this.ratio,
    required this.dayRatio,
    required this.color,
    this.height = 7,
  });

  final double ratio, dayRatio, height;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return LayoutBuilder(
      builder: (context, constraints) => SizedBox(
        height: height + 6,
        child: Stack(
          alignment: Alignment.centerLeft,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(99),
              child: LinearProgressIndicator(
                value: ratio,
                color: color,
                backgroundColor: colors.surfaceContainerHighest,
                minHeight: height,
              ),
            ),
            Positioned(
              left: (constraints.maxWidth * dayRatio - 1).clamp(
                0,
                constraints.maxWidth - 2,
              ),
              top: 0,
              bottom: 0,
              child: Container(
                width: 2,
                decoration: BoxDecoration(
                  color: colors.onSurface.withValues(alpha: .55),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BudgetsEmptyState extends StatelessWidget {
  const _BudgetsEmptyState({required this.onCreate});

  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
        child: Column(
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                borderRadius: BorderRadius.circular(18),
              ),
              child: Icon(
                Icons.pie_chart_outline_rounded,
                size: 28,
                color: colors.onPrimaryContainer,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Planeje antes de gastar',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleLarge
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(
              'Defina limites mensais por categoria para acompanhar o que já '
              'saiu e o que ainda está previsto.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium
                  ?.copyWith(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onCreate,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Criar primeiro orçamento'),
            ),
          ],
        ),
      ),
    );
  }
}

Future<void> budgetDialog(
  BuildContext context,
  ValueChanged<FinanceBudget> onSave, [
  FinanceBudget? editing,
]) async {
  var category = editing?.category ?? financeCategories.first;
  final limit = TextEditingController(
    text: editing == null ? '' : formatBrInputAmount(editing.limit),
  );
  await showDialog<void>(
    context: context,
    builder: (_) => StatefulBuilder(
      builder: (context, setLocal) => AlertDialog(
        title: Text(editing == null ? 'Novo orçamento' : 'Editar orçamento'),
        content: SizedBox(
          width: 360,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AppSelectField<String>(
                  value: category,
                  label: 'Categoria',
                  options: financeCategories
                      .map((item) => AppSelectOption(value: item, label: item))
                      .toList(),
                  onChanged: (item) => setLocal(() => category = item),
                ),
                const SizedBox(height: 14),
                SaldoTextField(
                  label: 'Limite mensal',
                  controller: limit,
                  hintText: '0,00',
                  prefixIcon: const Padding(
                    padding: EdgeInsets.only(right: 2),
                    child: Text(
                      'R\$',
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () {
              final value = parseBrAmount(limit.text) ?? 0;
              if (value <= 0) return;
              onSave(
                FinanceBudget(
                  id: editing?.id ?? const Uuid().v4(),
                  category: category,
                  limit: value,
                ),
              );
              Navigator.pop(context);
            },
            child: const Text('Salvar'),
          ),
        ],
      ),
    ),
  );
  limit.dispose();
}

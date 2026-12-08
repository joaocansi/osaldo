part of '../budgets_page.dart';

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
    final pct = totalLimit <= 0
        ? 0
        : (totalCommitted / totalLimit * 100).round();
    final monthPct = (dayRatio * 100).round();
    final barColor = totalCommitted > totalLimit
        ? financeColors.expense
        : ratio > .8
        ? financeColors.warning
        : financeColors.income;

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 12,
            runSpacing: 8,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'RITMO GERAL DO ORÇAMENTO',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                  const SizedBox(height: 4),
                  Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(
                          text: money(totalCommitted),
                          style: SaldoTextStyles.money(context, fontSize: 22),
                        ),
                        TextSpan(
                          text: ' de ${money(totalLimit)} ($pct%)',
                          style: TextStyle(
                            fontSize: 14,
                            color: colors.onSurfaceVariant,
                            fontWeight: FontWeight.w500,
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Text(
                  'Dia $dayOfMonth de $daysInMonth · $monthPct% do mês',
                  style: SaldoTextStyles.monoMeta(
                    context,
                    fontSize: 11.5,
                    color: colors.onSurface,
                  ),
                ),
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
            'A linha vertical marca o dia de hoje — barras muito à direita dela indicam ritmo acelerado.',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard({
    required this.budget,
    required this.transactions,
    required this.activeMonth,
    required this.dayRatio,
    required this.onSave,
    required this.onDelete,
  });

  final FinanceBudget budget;
  final List<FinanceTransaction> transactions;
  final DateTime activeMonth;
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
              sameMonth(item.dueDate, activeMonth),
        )
        .fold(0.0, (sum, item) => sum + item.amount);
    final planned = transactions
        .where(
          (item) =>
              item.isExpense &&
              item.status != 'paid' &&
              item.category == budget.category &&
              sameMonth(item.dueDate, activeMonth),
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

    return SaldoMatteCard(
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
              fontSize: 12,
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
              fontSize: 12,
              fontWeight: FontWeight.w700,
              fontFeatures: SaldoTextStyles.tabularFeatures,
            ),
          ),
        ],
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
        height: height + 8,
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
                  color: colors.onSurface.withValues(alpha: .78),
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
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
      child: Column(
        children: [
          Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              color: colors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Icon(
              Icons.donut_small_outlined,
              size: 27,
              color: context.accentBlue,
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Planeje antes de gastar',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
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
                  keyboardType: TextInputType.number,
                  inputFormatters: const [BrCurrencyInputFormatter()],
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

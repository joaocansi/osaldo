part of '../budgets_page.dart';

class _DesktopBudgetTable extends StatelessWidget {
  const _DesktopBudgetTable({
    required this.budgets,
    required this.selectedId,
    required this.activeMonth,
    required this.dayRatio,
    required this.itemsFor,
    required this.onSelect,
  });

  final List<FinanceBudget> budgets;
  final String? selectedId;
  final DateTime activeMonth;
  final double dayRatio;
  final List<FinanceTransaction> Function(String category) itemsFor;
  final ValueChanged<FinanceBudget> onSelect;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);

    return SaldoMatteCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
            child: Row(
              children: [
                Expanded(
                  flex: 4,
                  child: Text(
                    'CATEGORIA',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                SizedBox(
                  width: 96,
                  child: Text(
                    'LIMITE',
                    textAlign: TextAlign.right,
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                SizedBox(
                  width: 96,
                  child: Text(
                    'GASTO',
                    textAlign: TextAlign.right,
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                SizedBox(
                  width: 104,
                  child: Text(
                    'DISPONÍVEL',
                    textAlign: TextAlign.right,
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                const SizedBox(width: 18),
                Expanded(
                  flex: 3,
                  child: Text(
                    'RITMO',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
              ],
            ),
          ),
          Divider(height: 1, color: saldoHairlineBorder(context)),
          for (var i = 0; i < budgets.length; i++) ...[
            if (i > 0) Divider(height: 1, color: saldoHairlineBorder(context)),
            Builder(
              builder: (context) {
                final budget = budgets[i];
                final items = itemsFor(budget.category);
                final spent = items.fold(0.0, (s, t) => s + t.amount);
                final diff = budget.limit - spent;
                final ratio = budget.limit <= 0
                    ? 0.0
                    : (spent / budget.limit).clamp(0.0, 1.0);
                final barColor = spent > budget.limit
                    ? financeColors.expense
                    : ratio > dayRatio + 0.15
                    ? financeColors.warning
                    : ratio > 0.65
                    ? context.accentBlue
                    : financeColors.income;
                final selected = budget.id == selectedId;

                return InkWell(
                  onTap: () => onSelect(budget),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 13,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? (theme.brightness == Brightness.dark
                                ? SaldoBrandColors.darkSurfaceHigh
                                : SaldoBrandColors.offWhite)
                          : Colors.transparent,
                      border: selected
                          ? Border(
                              left: BorderSide(
                                color: context.accentBlue,
                                width: 3,
                              ),
                            )
                          : null,
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          flex: 4,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                budget.category,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                spent > budget.limit
                                    ? 'Limite excedido em ${money(spent - budget.limit)}'
                                    : '${items.length} ${items.length == 1 ? 'lançamento' : 'lançamentos'}',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: spent > budget.limit
                                      ? financeColors.expense
                                      : colors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(
                          width: 96,
                          child: Text(
                            money(budget.limit),
                            textAlign: TextAlign.right,
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w500,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                        ),
                        SizedBox(
                          width: 96,
                          child: Text(
                            money(spent),
                            textAlign: TextAlign.right,
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        SizedBox(
                          width: 104,
                          child: Text(
                            '${diff >= 0 ? '+' : '-'}${money(diff.abs())}',
                            textAlign: TextAlign.right,
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: diff < 0
                                  ? financeColors.expense
                                  : ratio > dayRatio + 0.15
                                  ? financeColors.warning
                                  : financeColors.income,
                            ),
                          ),
                        ),
                        const SizedBox(width: 18),
                        Expanded(
                          flex: 3,
                          child: _PaceProgressBar(
                            ratio: ratio,
                            dayRatio: dayRatio,
                            color: barColor,
                            height: 6,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        ],
      ),
    );
  }
}

class _BudgetInspectorPanel extends StatelessWidget {
  const _BudgetInspectorPanel({
    required this.budget,
    required this.items,
    required this.accounts,
    required this.dayOfMonth,
    required this.daysInMonth,
    required this.remainingDays,
    required this.limitController,
    required this.onSaveLimit,
    required this.onDelete,
  });

  final FinanceBudget budget;
  final List<FinanceTransaction> items;
  final List<FinanceAccount> accounts;
  final int dayOfMonth, daysInMonth, remainingDays;
  final TextEditingController limitController;
  final VoidCallback onSaveLimit, onDelete;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final spent = items.fold(0.0, (s, t) => s + t.amount);
    final available = budget.limit - spent;
    final perDay = available > 0 ? available / remainingDays : 0.0;
    final projected = dayOfMonth > 0 ? (spent / dayOfMonth) * daysInMonth : 0.0;
    final pct = budget.limit > 0 ? (spent / budget.limit * 100).round() : 0;
    final pillColor = spent > budget.limit
        ? context.accentRed
        : pct >= 70
        ? context.accentAmber
        : context.accentGreen;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'INSPETOR · ORÇAMENTO',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: SaldoTextStyles.monoMeta(
                  context,
                  fontSize: 11.5,
                  color: context.accentAmber,
                ),
              ),
            ),
            const SizedBox(width: 8),
            StatusPill('$pct% usado', pillColor, compact: true),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          budget.category,
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SaldoTextField(
                label: 'Limite mensal',
                controller: limitController,
                hintText: '0,00',
                prefixIcon: const Padding(
                  padding: EdgeInsets.only(right: 2),
                  child: Text(
                    'R\$',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ),
                keyboardType: TextInputType.number,
                inputFormatters: const [BrCurrencyInputFormatter()],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Text(
                    'Disponível hoje',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerRight,
                      child: Text(
                        available >= 0
                            ? '${money(available)} (${money(perDay)}/dia)'
                            : '-${money(available.abs())}',
                        style: SaldoTextStyles.money(
                          context,
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: available >= 0
                              ? context.accentGreen
                              : context.accentRed,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Projeção fim do mês',
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ),
                  Text(
                    money(projected),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: projected > budget.limit
                          ? context.accentAmber
                          : colors.onSurface,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'LANÇAMENTOS QUE COMERAM ESTE LIMITE',
          style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: items.isEmpty
              ? Text(
                  'Nenhum gasto nesta categoria neste mês.',
                  style: TextStyle(
                    fontSize: 13,
                    color: colors.onSurfaceVariant,
                  ),
                )
              : ListView.separated(
                  itemCount: items.length,
                  separatorBuilder: (_, _) =>
                      Divider(height: 1, color: saldoHairlineBorder(context)),
                  itemBuilder: (context, index) {
                    final tx = items[index];
                    final acc = accounts
                        .where((a) => a.id == tx.accountId)
                        .firstOrNull;
                    final share = spent > 0
                        ? (tx.amount / spent * 100).round()
                        : 0;
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  tx.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text(
                                  '${shortDate(tx.dueDate).substring(0, 5)}${acc != null ? ' · ${acc.name}' : ''} · $share%',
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
                            money(tx.amount),
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 10,
                  ),
                ),
                onPressed: onDelete,
                child: const Text(
                  'Excluir',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 10,
                  ),
                ),
                onPressed: onSaveLimit,
                child: const Text(
                  'Salvar limite',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

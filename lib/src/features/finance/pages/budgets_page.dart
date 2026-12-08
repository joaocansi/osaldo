import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/app_select_field.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_inputs.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/finance_widgets.dart';

class BudgetsPage extends StatefulWidget {
  const BudgetsPage({
    super.key,
    required this.budgets,
    required this.transactions,
    required this.onSave,
    required this.onDelete,
    this.accounts = const [],
    this.month,
  });

  final List<FinanceBudget> budgets;
  final List<FinanceTransaction> transactions;
  final ValueChanged<FinanceBudget> onSave, onDelete;
  final List<FinanceAccount> accounts;
  final DateTime? month;

  @override
  State<BudgetsPage> createState() => _BudgetsPageState();
}

class _BudgetsPageState extends State<BudgetsPage> {
  String? _selectedBudgetId;
  final _inlineLimitController = TextEditingController();
  String? _loadedBudgetId;

  @override
  void dispose() {
    _inlineLimitController.dispose();
    super.dispose();
  }

  void _syncInlineController(FinanceBudget? selected) {
    if (selected == null) {
      _loadedBudgetId = null;
      return;
    }
    if (_loadedBudgetId != selected.id) {
      _loadedBudgetId = selected.id;
      _inlineLimitController.text = formatBrInputAmount(selected.limit);
    }
  }

  double _spentForCategory(String category, DateTime month) => widget
      .transactions
      .where(
        (item) =>
            item.isExpense &&
            item.category == category &&
            sameMonth(item.dueDate, month),
      )
      .fold(0.0, (sum, item) => sum + item.amount);

  List<FinanceTransaction> _itemsForCategory(String category, DateTime month) =>
      widget.transactions
          .where(
            (item) =>
                item.isExpense &&
                item.category == category &&
                sameMonth(item.dueDate, month),
          )
          .toList()
        ..sort((a, b) => b.amount.compareTo(a.amount));

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final activeMonth = widget.month ?? monthStart(now);
    final isCurrentMonth = sameMonth(activeMonth, now);
    final daysInMonth = DateTime(
      activeMonth.year,
      activeMonth.month + 1,
      0,
    ).day;
    final dayOfMonth = isCurrentMonth ? now.day : daysInMonth;
    final dayRatio = (dayOfMonth / daysInMonth).clamp(0.0, 1.0);
    final remainingDays = (daysInMonth - dayOfMonth + 1).clamp(1, 31);

    final totalLimit = widget.budgets.fold(0.0, (sum, b) => sum + b.limit);
    final totalCommitted = widget.budgets.fold(
      0.0,
      (sum, b) => sum + _spentForCategory(b.category, activeMonth),
    );

    final selected = widget.budgets.isEmpty
        ? null
        : widget.budgets.firstWhere(
            (b) => b.id == _selectedBudgetId,
            orElse: () => widget.budgets.first,
          );
    _syncInlineController(selected);

    final width = MediaQuery.sizeOf(context).width;
    final useDesktopTable = width >= 840;

    final body = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1180,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: PageHeading(
                      'Orçamento · ${monthLabel(activeMonth)}',
                      'Acompanhe limites por categoria com marcador do dia atual do mês.',
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton.icon(
                    onPressed: () => budgetDialog(context, widget.onSave),
                    icon: const Icon(Icons.add_rounded, size: 18),
                    label: const Text('Novo limite'),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (widget.budgets.isEmpty)
                _BudgetsEmptyState(
                  onCreate: () => budgetDialog(context, widget.onSave),
                )
              else ...[
                _BudgetPacingSummary(
                  totalCommitted: totalCommitted,
                  totalLimit: totalLimit,
                  dayRatio: dayRatio,
                  dayOfMonth: dayOfMonth,
                  daysInMonth: daysInMonth,
                ),
                const SizedBox(height: 14),
                if (useDesktopTable)
                  _DesktopBudgetTable(
                    budgets: widget.budgets,
                    selectedId: selected?.id,
                    activeMonth: activeMonth,
                    dayRatio: dayRatio,
                    itemsFor: (category) =>
                        _itemsForCategory(category, activeMonth),
                    onSelect: (budget) => setState(() {
                      _selectedBudgetId = budget.id;
                      _loadedBudgetId = null;
                    }),
                  )
                else
                  for (final budget in widget.budgets)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 11),
                      child: _BudgetCard(
                        budget: budget,
                        transactions: widget.transactions,
                        activeMonth: activeMonth,
                        dayRatio: dayRatio,
                        onSave: widget.onSave,
                        onDelete: widget.onDelete,
                      ),
                    ),
              ],
            ],
          ),
        ),
      ],
    );

    if (selected == null) return body;

    return DesktopMasterDetailView(
      body: body,
      inspector: Padding(
        padding: const EdgeInsets.all(18),
        child: _BudgetInspectorPanel(
          budget: selected,
          items: _itemsForCategory(selected.category, activeMonth),
          accounts: widget.accounts,
          dayOfMonth: dayOfMonth,
          daysInMonth: daysInMonth,
          remainingDays: remainingDays,
          limitController: _inlineLimitController,
          onSaveLimit: () {
            final parsed = parseBrAmount(_inlineLimitController.text) ?? 0;
            if (parsed <= 0) return;
            widget.onSave(
              FinanceBudget(
                id: selected.id,
                category: selected.category,
                limit: parsed,
              ),
            );
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(
                  'Limite de ${selected.category} atualizado para ${money(parsed)}.',
                ),
              ),
            );
          },
          onDelete: () => widget.onDelete(selected),
        ),
      ),
      footerHints: const [
        (keys: '1–8', label: 'Seções'),
        (keys: 'Ctrl N', label: 'Novo lançamento'),
        (keys: 'Ctrl K', label: 'Comandos'),
      ],
      footerTrailing: 'Orçamento com Inspetor de gastos ao vivo',
    );
  }
}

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

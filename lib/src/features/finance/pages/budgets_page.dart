import 'package:flutter/material.dart';
import 'package:uuid/uuid.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/app_select_field.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_inputs.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/finance_widgets.dart';

part 'budgets/budgets_cards_and_dialog.dart';
part 'budgets/budgets_desktop_widgets.dart';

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

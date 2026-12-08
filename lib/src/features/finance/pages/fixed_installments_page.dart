import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/widgets/design_system.dart';
import '../widgets/finance_widgets.dart';
import 'fixed_installments/fixed_agenda_calendar.dart';
import 'fixed_installments/fixed_kpi_and_empty.dart';
import 'fixed_installments/fixed_list_and_bank_views.dart';
import 'fixed_installments/fixed_mobile_view.dart';
import 'fixed_installments/fixed_table_and_inspector.dart';

class FixedInstallmentsPage extends StatefulWidget {
  const FixedInstallmentsPage({
    super.key,
    required this.transactions,
    required this.accounts,
    required this.month,
    required this.onMonth,
    required this.onEdit,
    required this.onPaid,
    required this.onDelete,
    this.onNewFixed,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final DateTime month;
  final ValueChanged<DateTime> onMonth;
  final ValueChanged<FinanceTransaction> onEdit, onPaid;
  final Future<void> Function(FinanceTransaction, bool) onDelete;
  final ValueChanged<TransactionDraft?>? onNewFixed;

  @override
  State<FixedInstallmentsPage> createState() => _FixedInstallmentsPageState();
}

class _FixedInstallmentsPageState extends State<FixedInstallmentsPage> {
  FixedViewMode? _mode;
  String _kindFilter = 'all';
  String? _selectedId;
  int? _selectedDay;

  FixedViewMode _effectiveMode(bool isMobile) =>
      _mode ?? (isMobile ? FixedViewMode.agenda : FixedViewMode.list);

  FinanceAccount? _accountFor(String accountId) =>
      widget.accounts.where((a) => a.id == accountId).firstOrNull;

  VoidCallback? _newFixedAction() => widget.onNewFixed == null
      ? null
      : () => widget.onNewFixed!(
          TransactionDraft.template(
            type: 'expense',
            mode: 'recurring',
            accountId: widget.accounts.firstOrNull?.id ?? '',
          ),
        );

  @override
  Widget build(BuildContext context) {
    final isMobile = MediaQuery.sizeOf(context).width < 760;
    final mode = _effectiveMode(isMobile);

    final monthCommitted =
        widget.transactions
            .where(
              (t) =>
                  sameMonth(t.dueDate, widget.month) &&
                  t.isExpense &&
                  (t.isRecurring || t.isInstallment),
            )
            .toList()
          ..sort((a, b) => a.dueDate.day.compareTo(b.dueDate.day));

    final fixedItems = monthCommitted
        .where((t) => t.isRecurring && !t.isInstallment)
        .toList(growable: false);
    final installmentItems = monthCommitted
        .where((t) => t.isInstallment)
        .toList(growable: false);

    final fixedTotal = fixedItems.fold(0.0, (sum, t) => sum + t.amount);
    final installmentTotal = installmentItems.fold(
      0.0,
      (sum, t) => sum + t.amount,
    );
    final totalCommitted = fixedTotal + installmentTotal;
    final annualFixedCost = fixedTotal * 12;

    final finishingSoon = installmentItems
        .where((t) => (t.installmentCount - t.installmentNumber) <= 1)
        .toList(growable: false);
    final freeingSoonAmount = finishingSoon.fold(
      0.0,
      (sum, t) => sum + t.amount,
    );

    final filtered = monthCommitted
        .where((t) {
          if (_kindFilter == 'recurring') {
            return t.isRecurring && !t.isInstallment;
          }
          if (_kindFilter == 'installment') return t.isInstallment;
          if (_kindFilter == 'pending') return t.status != 'paid';
          return true;
        })
        .toList(growable: false);

    final selected = monthCommitted.isEmpty
        ? null
        : monthCommitted.firstWhere(
            (item) => item.id == _selectedId,
            orElse: () =>
                (filtered.isNotEmpty ? filtered : monthCommitted).first,
          );

    if (isMobile) {
      return FixedMobileView(
        month: widget.month,
        mode: mode,
        selectedDay: _selectedDay,
        monthCommitted: monthCommitted,
        fixedTotal: fixedTotal,
        installmentTotal: installmentTotal,
        totalCommitted: totalCommitted,
        freeingSoonAmount: freeingSoonAmount,
        accountFor: _accountFor,
        onMonth: (m) {
          setState(() => _selectedDay = null);
          widget.onMonth(m);
        },
        onModeChanged: (next) => setState(() {
          _mode = next;
          _selectedDay = null;
        }),
        onSelectDay: (day) => setState(() => _selectedDay = day),
        onSelectItem: (id) => setState(() => _selectedId = id),
        onPaid: widget.onPaid,
        onEdit: widget.onEdit,
        onCreateFirst: _newFixedAction(),
      );
    }

    final body = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1180,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Wrap(
                spacing: 12,
                runSpacing: 10,
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  const PageHeading(
                    'Fixos & Parcelas',
                    'Veja tudo que sai automaticamente, onde cobra e quando libera caixa.',
                  ),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      SegmentedPillToggle<FixedViewMode>(
                        value: mode,
                        options: const [
                          (
                            value: FixedViewMode.list,
                            label: 'Lista',
                            icon: Icons.view_list_rounded,
                          ),
                          (
                            value: FixedViewMode.byBank,
                            label: 'Por banco',
                            icon: Icons.account_balance_outlined,
                          ),
                          (
                            value: FixedViewMode.agenda,
                            label: 'Agenda',
                            icon: Icons.calendar_month_outlined,
                          ),
                        ],
                        onChanged: (next) => setState(() {
                          _mode = next;
                          _selectedDay = null;
                        }),
                      ),
                      MonthSelector(
                        month: widget.month,
                        compact: true,
                        onChanged: (m) {
                          setState(() => _selectedDay = null);
                          widget.onMonth(m);
                        },
                      ),
                      if (widget.onNewFixed != null)
                        FilledButton.icon(
                          onPressed: _newFixedAction(),
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label: const Text('Novo fixo'),
                        ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 16),
              FixedKpiStrip(
                fixedTotal: fixedTotal,
                fixedCount: fixedItems.length,
                installmentTotal: installmentTotal,
                installmentCount: installmentItems.length,
                totalCommitted: totalCommitted,
                annualFixedCost: annualFixedCost,
                freeingSoonAmount: freeingSoonAmount,
              ),
              const SizedBox(height: 16),
              if (monthCommitted.isEmpty)
                FixedEmptyState(onCreate: _newFixedAction())
              else if (mode == FixedViewMode.list)
                FixedListView(
                  items: filtered,
                  kindFilter: _kindFilter,
                  selected: selected,
                  accountFor: _accountFor,
                  onFilterChanged: (f) => setState(() => _kindFilter = f),
                  onSelect: (id) => setState(() => _selectedId = id),
                  onEdit: widget.onEdit,
                )
              else if (mode == FixedViewMode.byBank)
                FixedByBankView(
                  items: monthCommitted,
                  totalCommitted: totalCommitted,
                  selected: selected,
                  accountFor: _accountFor,
                  onSelect: (id) => setState(() => _selectedId = id),
                )
              else
                FixedDesktopAgendaView(
                  month: widget.month,
                  items: monthCommitted,
                  selectedDay: _selectedDay,
                  selected: selected,
                  accountFor: _accountFor,
                  onSelectDay: (day, firstItemId) => setState(() {
                    _selectedDay = day;
                    if (firstItemId != null) _selectedId = firstItemId;
                  }),
                  onSelectItem: (id) => setState(() => _selectedId = id),
                  onEdit: widget.onEdit,
                ),
            ],
          ),
        ),
      ],
    );

    return DesktopMasterDetailView(
      body: body,
      inspector: selected == null
          ? null
          : Padding(
              padding: const EdgeInsets.all(18),
              child: FixedInspectorPanel(
                item: selected,
                account: _accountFor(selected.accountId),
                onPaid: () => widget.onPaid(selected),
                onEdit: () => widget.onEdit(selected),
                onDeleteSingle: () => widget.onDelete(selected, false),
                onDeleteFuture: () => widget.onDelete(selected, true),
              ),
            ),
      footerHints: const [
        (keys: '1–8', label: 'Seções'),
        (keys: 'Ctrl N', label: 'Novo lançamento'),
        (keys: 'Ctrl K', label: 'Comandos'),
      ],
      footerTrailing: 'Recorrências e parcelas consolidadas',
    );
  }
}

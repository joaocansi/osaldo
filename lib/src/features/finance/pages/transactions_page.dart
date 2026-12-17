import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/app_select_field.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/primitives.dart';
import '../../../ui/widgets/saldo_inputs.dart';
import '../../ai/inline_voice_capture.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

part 'transactions/transactions_calendar_view.dart';
part 'transactions/transactions_header_and_filters.dart';
part 'transactions/transactions_tabular_ledger.dart';
part 'transactions/transactions_traditional_list.dart';

enum TransactionsViewMode { traditional, tabular, calendar }

class TransactionsPage extends StatefulWidget {
  const TransactionsPage({
    super.key,
    required this.transactions,
    required this.accounts,
    required this.onEdit,
    required this.onDelete,
    required this.onPaid,
    this.transactionsForMonth,
    this.viewMode,
    this.onViewModeChanged,
    this.selectedCalendarDate,
    this.onCalendarDateSelected,
    this.onNewTransactionForDate,
    this.onNewTransaction,
    this.onAlternativeNewTransaction,
    this.aiQuickEntry = false,
    this.voiceEnabled = true,
    this.voiceState = const InlineVoiceSnapshot(),
    this.onVoiceToggle,
    this.onVoiceCancel,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final ValueChanged<FinanceTransaction> onEdit, onPaid;
  final Future<void> Function(FinanceTransaction, bool) onDelete;
  final List<FinanceTransaction> Function(DateTime month)? transactionsForMonth;
  final TransactionsViewMode? viewMode;
  final ValueChanged<TransactionsViewMode>? onViewModeChanged;
  final DateTime? selectedCalendarDate;
  final ValueChanged<DateTime?>? onCalendarDateSelected;
  final ValueChanged<DateTime>? onNewTransactionForDate;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final InlineVoiceSnapshot voiceState;
  final VoidCallback? onVoiceToggle;
  final VoidCallback? onVoiceCancel;

  @override
  State<TransactionsPage> createState() => _TransactionsPageState();
}

class _TransactionsPageState extends State<TransactionsPage> {
  final search = TextEditingController();
  late TransactionsFilter _filter = TransactionsFilter(
    month: monthStart(widget.selectedCalendarDate ?? DateTime.now()),
  );
  late TransactionsViewMode _viewMode =
      widget.viewMode ?? TransactionsViewMode.traditional;

  TransactionsViewMode get _effectiveViewMode => widget.viewMode ?? _viewMode;

  @override
  void didUpdateWidget(covariant TransactionsPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.viewMode != null && widget.viewMode != _viewMode) {
      _viewMode = widget.viewMode!;
    }
  }

  @override
  void dispose() {
    search.dispose();
    super.dispose();
  }

  void _setFilter(TransactionsFilter next) => setState(() => _filter = next);

  void _setViewMode(TransactionsViewMode next) {
    setState(() => _viewMode = next);
    widget.onViewModeChanged?.call(next);
  }

  @override
  Widget build(BuildContext context) {
    final source =
        widget.transactionsForMonth?.call(_filter.month) ?? widget.transactions;
    final summary = TransactionsSummary.compute(
      source: source,
      accounts: widget.accounts,
      filter: _filter,
    );

    final listContent = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1220,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 720;
              final isNarrow = box.maxWidth < 420;

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 12,
                children: [
                  _TransactionsHeader(
                    wide: wide,
                    month: _filter.month,
                    viewMode: _effectiveViewMode,
                    aiQuickEntry: widget.aiQuickEntry,
                    voiceEnabled: widget.voiceEnabled,
                    voiceState: widget.voiceState,
                    onVoiceToggle: widget.onVoiceToggle,
                    onVoiceCancel: widget.onVoiceCancel,
                    onMonth: (next) {
                      _setFilter(_filter.copyWith(month: next));
                      if (widget.selectedCalendarDate != null &&
                          !sameMonth(widget.selectedCalendarDate!, next)) {
                        widget.onCalendarDateSelected?.call(null);
                      }
                    },
                    onViewMode: _setViewMode,
                    onNewTransaction: widget.onNewTransaction,
                    onAlternativeNewTransaction:
                        widget.onAlternativeNewTransaction,
                  ),
                  _TransactionsFilterBar(
                    wide: wide,
                    searchController: search,
                    filter: _filter,
                    accounts: widget.accounts,
                    hasCards: summary.hasCards,
                    onFilterChanged: _setFilter,
                  ),
                  _TransactionsTotalsStrip(summary: summary),
                  if (_effectiveViewMode == TransactionsViewMode.calendar)
                    _TransactionsCalendarView(
                      month: _filter.month,
                      summary: summary,
                      wide: wide,
                      selectedDate: widget.selectedCalendarDate,
                      onDateSelected: widget.onCalendarDateSelected,
                      onNewForDate: widget.onNewTransactionForDate,
                      onEdit: widget.onEdit,
                      onPaid: widget.onPaid,
                      onActions: (item) => transactionActions(context, item),
                    )
                  else if (summary.isEmpty)
                    SaldoMatteCard(
                      padding: const EdgeInsets.all(28),
                      child: Center(
                        child: Text(
                          'Nenhuma transação encontrada.',
                          style: TextStyle(
                            color: Theme.of(context)
                                .colorScheme
                                .onSurfaceVariant,
                            fontSize: 13.5,
                          ),
                        ),
                      ),
                    )
                  else if (_effectiveViewMode == TransactionsViewMode.tabular)
                    _TabularTransactionsLedger(
                      summary: summary,
                      compact: isNarrow,
                      onEdit: widget.onEdit,
                      onPaid: widget.onPaid,
                      onActions: (item) => transactionActions(context, item),
                    )
                  else
                    _TransactionsTraditionalList(
                      summary: summary,
                      onEdit: widget.onEdit,
                      onPaid: widget.onPaid,
                      onActions: (item) => transactionActions(context, item),
                    ),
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
          Expanded(child: listContent),
          const DesktopKeyboardFooter(
            hints: [
              (keys: '1–8', label: 'Seções'),
              (keys: 'Ctrl N', label: 'Novo lançamento'),
              (keys: 'Ctrl K', label: 'Comandos'),
            ],
            trailingText: 'Alternância Tradicional / Tabular instantânea',
          ),
        ],
      );
    }
    return listContent;
  }

  void transactionActions(BuildContext context, FinanceTransaction item) =>
      showModalBottomSheet<void>(
        context: context,
        showDragHandle: true,
        builder: (sheetContext) => SafeArea(
          child: Wrap(
            children: [
              if (item.status != 'paid' && !item.isCardPayment)
                ListTile(
                  leading: const Icon(Icons.check_circle_outline_rounded),
                  title: const Text('Marcar como pago'),
                  onTap: () {
                    Navigator.pop(sheetContext);
                    widget.onPaid(item);
                  },
                ),
              ListTile(
                leading: const Icon(Icons.edit_outlined),
                title: Text(item.isCardPayment ? 'Editar pagamento' : 'Editar'),
                onTap: () {
                  Navigator.pop(sheetContext);
                  widget.onEdit(item);
                },
              ),
              ListTile(
                leading: const Icon(Icons.delete_outline_rounded),
                title: Text(
                  item.isCardPayment
                      ? 'Estornar pagamento'
                      : 'Excluir somente esta',
                ),
                onTap: () {
                  Navigator.pop(sheetContext);
                  widget.onDelete(item, false);
                },
              ),
              if (item.isInstallment || item.isRecurring)
                ListTile(
                  leading: const Icon(Icons.delete_sweep_outlined),
                  title: const Text('Excluir esta e as futuras'),
                  onTap: () {
                    Navigator.pop(sheetContext);
                    widget.onDelete(item, true);
                  },
                ),
            ],
          ),
        ),
      );
}

import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../domain/models.dart';
import '../widgets/finance_widgets.dart';

class TransactionsPage extends StatefulWidget {
  const TransactionsPage({
    super.key,
    required this.transactions,
    required this.accounts,
    required this.onEdit,
    required this.onDelete,
    required this.onPaid,
    this.transactionsForMonth,
    this.onNewTransaction,
    this.onAlternativeNewTransaction,
    this.aiQuickEntry = false,
    this.voiceEnabled = true,
  });

  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final ValueChanged<FinanceTransaction> onEdit, onPaid;
  final Future<void> Function(FinanceTransaction, bool) onDelete;
  final List<FinanceTransaction> Function(DateTime month)? transactionsForMonth;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final bool aiQuickEntry;
  final bool voiceEnabled;

  @override
  State<TransactionsPage> createState() => _TransactionsPageState();
}

class _TransactionsPageState extends State<TransactionsPage> {
  final search = TextEditingController();
  String accountId = 'all';
  String status = 'all';
  bool onlyCards = false;
  DateTime month = monthStart(DateTime.now());

  @override
  void dispose() {
    search.dispose();
    super.dispose();
  }

  DateTime _itemDate(FinanceTransaction item) =>
      item.isCardPayment ? item.date : item.dueDate;

  String _dateGroupLabel(DateTime date) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final target = DateTime(date.year, date.month, date.day);
    final diff = today.difference(target).inDays;
    if (diff == 0) return 'HOJE';
    if (diff == 1) return 'ONTEM';
    if (diff == -1) return 'AMANHÃ';
    return shortDate(target);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final cardIds = widget.accounts
        .where((account) => account.isCard)
        .map((account) => account.id)
        .toSet();
    final source =
        widget.transactionsForMonth?.call(month) ?? widget.transactions;
    final filtered =
        source
            .where(
              (item) =>
                  sameMonth(_itemDate(item), month) &&
                  (!onlyCards || cardIds.contains(item.accountId)) &&
                  (accountId == 'all' ||
                      item.accountId == accountId ||
                      item.targetAccountId == accountId) &&
                  (status == 'all' || item.status == status) &&
                  (search.text.isEmpty ||
                      '${item.name} ${item.category} ${item.notes}'
                          .toLowerCase()
                          .contains(search.text.toLowerCase())),
            )
            .toList()
          ..sort((a, b) => _itemDate(b).compareTo(_itemDate(a)));

    final totalIncome = filtered
        .where((item) => item.isIncome)
        .fold(0.0, (sum, item) => sum + item.amount);
    final totalExpense = filtered
        .where((item) => item.isExpense)
        .fold(0.0, (sum, item) => sum + item.amount);

    final grouped = <DateTime, List<FinanceTransaction>>{};
    for (final item in filtered) {
      final raw = _itemDate(item);
      final day = DateTime(raw.year, raw.month, raw.day);
      (grouped[day] ??= []).add(item);
    }

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1120,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 720;
              final searchField = SaldoTextField(
                controller: search,
                hintText: 'Buscar por nome, categoria ou nota…',
                prefixIcon: const Icon(Icons.search_rounded),
                suffix: search.text.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Limpar busca',
                        visualDensity: VisualDensity.compact,
                        constraints: const BoxConstraints.tightFor(
                          width: 28,
                          height: 28,
                        ),
                        padding: EdgeInsets.zero,
                        onPressed: () {
                          search.clear();
                          setState(() {});
                        },
                        icon: const Icon(Icons.close_rounded, size: 17),
                      ),
                onChanged: (_) => setState(() {}),
              );
              final accountField = AppSelectField<String>(
                value: accountId,
                label: 'Conta/cartão',
                showLabel: false,
                options: [
                  const AppSelectOption(value: 'all', label: 'Todas as contas'),
                  ...widget.accounts.map(
                    (account) =>
                        AppSelectOption(value: account.id, label: account.name),
                  ),
                ],
                onChanged: (value) => setState(() {
                  accountId = value;
                  if (value != 'all') onlyCards = false;
                }),
              );

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (wide)
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(
                          child: Text(
                            'Transações',
                            style: TextStyle(
                              fontFamily: 'Georgia',
                              fontSize: 28,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -.4,
                              color:
                                  Theme.of(context).brightness ==
                                      Brightness.dark
                                  ? const Color(0xffF7F4EC)
                                  : const Color(0xff16382B),
                            ),
                          ),
                        ),
                        MonthSelector(
                          month: month,
                          compact: true,
                          onChanged: (value) => setState(() => month = value),
                        ),
                        if (widget.onNewTransaction != null) ...[
                          const SizedBox(width: 10),
                          QuickRegisterSplitButton(
                            aiPrimary: widget.aiQuickEntry,
                            voiceEnabled: widget.voiceEnabled,
                            onPrimary: widget.onNewTransaction!,
                            onAlternative: widget.onAlternativeNewTransaction,
                          ),
                        ],
                      ],
                    )
                  else if (box.maxWidth >= 400)
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Transações',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontFamily: 'Georgia',
                              fontSize: 26,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -.4,
                              color:
                                  Theme.of(context).brightness ==
                                      Brightness.dark
                                  ? const Color(0xffF7F4EC)
                                  : const Color(0xff16382B),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        MonthSelector(
                          month: month,
                          compact: true,
                          onChanged: (value) => setState(() => month = value),
                        ),
                      ],
                    )
                  else ...[
                    Text(
                      'Transações',
                      style: TextStyle(
                        fontFamily: 'Georgia',
                        fontSize: 25,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -.4,
                        color: Theme.of(context).brightness == Brightness.dark
                            ? const Color(0xffF7F4EC)
                            : const Color(0xff16382B),
                      ),
                    ),
                    const SizedBox(height: 10),
                    MonthSelector(
                      month: month,
                      onChanged: (value) => setState(() => month = value),
                    ),
                  ],
                  const SizedBox(height: 14),
                  if (wide)
                    Row(
                      children: [
                        Expanded(flex: 6, child: searchField),
                        const SizedBox(width: 10),
                        Expanded(flex: 3, child: accountField),
                      ],
                    )
                  else
                    searchField,
                  const SizedBox(height: 12),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _FilterPill(
                          label: 'Todos',
                          selected:
                              status == 'all' &&
                              !onlyCards &&
                              accountId == 'all',
                          onTap: () => setState(() {
                            status = 'all';
                            onlyCards = false;
                            accountId = 'all';
                          }),
                        ),
                        if (cardIds.isNotEmpty)
                          _FilterPill(
                            label: 'Cartão',
                            selected: onlyCards,
                            onTap: () => setState(() {
                              onlyCards = !onlyCards;
                              if (onlyCards) accountId = 'all';
                            }),
                          ),
                        _FilterPill(
                          label: 'Pendentes',
                          selected: status == 'pending',
                          onTap: () => setState(
                            () => status = status == 'pending'
                                ? 'all'
                                : 'pending',
                          ),
                        ),
                        _FilterPill(
                          label: 'Previsto',
                          selected: status == 'planned',
                          onTap: () => setState(
                            () => status = status == 'planned'
                                ? 'all'
                                : 'planned',
                          ),
                        ),
                        _FilterPill(
                          label: 'Pago',
                          selected: status == 'paid',
                          onTap: () => setState(
                            () => status = status == 'paid' ? 'all' : 'paid',
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (!wide && widget.accounts.length > 1) ...[
                    const SizedBox(height: 10),
                    accountField,
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Text(
                        '${filtered.length} ${filtered.length == 1 ? 'lançamento' : 'lançamentos'}',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: colors.onSurfaceVariant,
                          fontFeatures: SaldoTextStyles.tabularFeatures,
                        ),
                      ),
                      const Spacer(),
                      if (totalIncome > 0) ...[
                        Text(
                          '+${money(totalIncome)}',
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: financeColors.income,
                          ),
                        ),
                        const SizedBox(width: 10),
                      ],
                      if (totalExpense > 0)
                        Text(
                          '-${money(totalExpense)}',
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: financeColors.expense,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (filtered.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(28),
                        child: Center(
                          child: Text(
                            'Nenhuma transação encontrada.',
                            style: TextStyle(
                              color: colors.onSurfaceVariant,
                              fontSize: 13.5,
                            ),
                          ),
                        ),
                      ),
                    )
                  else
                    for (
                      var groupIndex = 0;
                      groupIndex < grouped.entries.length;
                      groupIndex++
                    ) ...[
                      if (groupIndex > 0) const SizedBox(height: 16),
                      Padding(
                        padding: const EdgeInsets.fromLTRB(4, 0, 4, 8),
                        child: Text(
                          _dateGroupLabel(
                            grouped.entries.elementAt(groupIndex).key,
                          ),
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.9,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ),
                      Card(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            for (
                              var itemIndex = 0;
                              itemIndex <
                                  grouped.entries
                                      .elementAt(groupIndex)
                                      .value
                                      .length;
                              itemIndex++
                            ) ...[
                              if (itemIndex > 0)
                                Divider(
                                  height: 1,
                                  indent: 64,
                                  color: saldoHairlineBorder(context),
                                ),
                              Builder(
                                builder: (context) {
                                  final item = grouped.entries
                                      .elementAt(groupIndex)
                                      .value[itemIndex];
                                  final account = widget.accounts
                                      .where((acc) => acc.id == item.accountId)
                                      .firstOrNull;
                                  return GestureDetector(
                                    onLongPress: () =>
                                        transactionActions(context, item),
                                    child: TransactionTile(
                                      item: item,
                                      account: account,
                                      onTap: () => widget.onEdit(item),
                                      onActions: () =>
                                          transactionActions(context, item),
                                    ),
                                  );
                                },
                              ),
                            ],
                          ],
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

class _FilterPill extends StatelessWidget {
  const _FilterPill({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final activeBg = colors.primary;
    final activeFg = colors.onPrimary;

    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: Material(
        color: selected ? activeBg : colors.surface,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: selected ? activeBg : saldoHairlineBorder(context),
              ),
            ),
            child: Text(
              label,
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: selected ? activeFg : colors.onSurfaceVariant,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

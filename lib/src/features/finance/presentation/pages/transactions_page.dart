import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../domain/models.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

enum _TransactionsViewMode { traditional, tabular }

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
  bool onlyFixed = false;
  _TransactionsViewMode _viewMode = _TransactionsViewMode.traditional;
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
                  (!onlyFixed || (item.isRecurring || item.isInstallment)) &&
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

    final viewToggle = SegmentedPillToggle<_TransactionsViewMode>(
      value: _viewMode,
      options: const [
        (
          value: _TransactionsViewMode.traditional,
          label: 'Tradicional',
          icon: Icons.view_agenda_outlined,
        ),
        (
          value: _TransactionsViewMode.tabular,
          label: 'Tabular',
          icon: Icons.table_rows_outlined,
        ),
      ],
      onChanged: (next) => setState(() => _viewMode = next),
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
                        const Expanded(
                          child: PageHeading('Transações', ''),
                        ),
                        viewToggle,
                        const SizedBox(width: 10),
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
                  else ...[
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Extrato',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.headlineSmall,
                          ),
                        ),
                        const SizedBox(width: 8),
                        SegmentedPillToggle<_TransactionsViewMode>(
                          value: _viewMode,
                          options: const [
                            (
                              value: _TransactionsViewMode.traditional,
                              label: 'Lista',
                              icon: null,
                            ),
                            (
                              value: _TransactionsViewMode.tabular,
                              label: 'Tabela',
                              icon: null,
                            ),
                          ],
                          onChanged: (next) => setState(() => _viewMode = next),
                        ),
                      ],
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
                              !onlyFixed &&
                              accountId == 'all',
                          onTap: () => setState(() {
                            status = 'all';
                            onlyCards = false;
                            onlyFixed = false;
                            accountId = 'all';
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
                          label: 'Fixos',
                          selected: onlyFixed,
                          onTap: () => setState(() => onlyFixed = !onlyFixed),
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
                          fontSize: 12,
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
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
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
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: financeColors.expense,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (filtered.isEmpty)
                    SaldoMatteCard(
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
                    )
                  else if (_viewMode == _TransactionsViewMode.tabular)
                    _TabularTransactionsLedger(
                      items: filtered,
                      accounts: widget.accounts,
                      compact: isNarrow,
                      onEdit: widget.onEdit,
                      onPaid: widget.onPaid,
                      onActions: (item) => transactionActions(context, item),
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
                          style: SaldoTextStyles.monoMeta(
                            context,
                            fontSize: 11.5,
                            letterSpacing: 0.8,
                          ),
                        ),
                      ),
                      SaldoMatteCard(
                        padding: EdgeInsets.zero,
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
                                  final tile = GestureDetector(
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
                                  if (item.status == 'paid' ||
                                      item.isCardPayment) {
                                    return tile;
                                  }
                                  return Dismissible(
                                    key: ValueKey('tx-pay-${item.id}'),
                                    direction: DismissDirection.startToEnd,
                                    confirmDismiss: (_) async {
                                      widget.onPaid(item);
                                      return false;
                                    },
                                    background: Container(
                                      alignment: Alignment.centerLeft,
                                      padding: const EdgeInsets.only(left: 18),
                                      color: context.accentGreen.withValues(
                                        alpha: .14,
                                      ),
                                      child: Row(
                                        children: [
                                          Icon(
                                            Icons.check_circle_rounded,
                                            color: context.accentGreen,
                                            size: 20,
                                          ),
                                          const SizedBox(width: 8),
                                          Text(
                                            'Marcar como pago',
                                            style: TextStyle(
                                              color: context.accentGreen,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    child: tile,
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

class _TabularTransactionsLedger extends StatelessWidget {
  const _TabularTransactionsLedger({
    required this.items,
    required this.accounts,
    required this.compact,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
  });

  final List<FinanceTransaction> items;
  final List<FinanceAccount> accounts;
  final bool compact;
  final ValueChanged<FinanceTransaction> onEdit, onPaid, onActions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final accountsById = {for (final a in accounts) a.id: a};

    return SaldoMatteCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 11, 14, 9),
            child: Row(
              children: [
                SizedBox(
                  width: compact ? 48 : 62,
                  child: Text(
                    'DATA',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                Expanded(
                  flex: 4,
                  child: Text(
                    'DESCRIÇÃO',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
                if (!compact) ...[
                  Expanded(
                    flex: 2,
                    child: Text(
                      'CATEGORIA',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                    ),
                  ),
                  Expanded(
                    flex: 2,
                    child: Text(
                      'CONTA',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                    ),
                  ),
                  SizedBox(
                    width: 88,
                    child: Text(
                      'STATUS',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                    ),
                  ),
                ],
                SizedBox(
                  width: compact ? 86 : 112,
                  child: Text(
                    'VALOR',
                    textAlign: TextAlign.right,
                    style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                  ),
                ),
              ],
            ),
          ),
          Divider(height: 1, color: saldoHairlineBorder(context)),
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0) Divider(height: 1, color: saldoHairlineBorder(context)),
            Builder(
              builder: (context) {
                final item = items[i];
                final acc = accountsById[item.accountId];
                final date = item.isCardPayment ? item.date : item.dueDate;
                final sign = item.isIncome
                    ? '+'
                    : item.isTransfer
                    ? ''
                    : '-';
                final valueColor = item.isIncome
                    ? financeColors.income
                    : item.isTransfer || item.isCardPayment
                    ? financeColors.transfer
                    : colors.onSurface;
                final dotColor = acc == null
                    ? colors.onSurfaceVariant
                    : resolveAccountDotColor(
                        name: acc.name,
                        isCard: acc.isCard,
                        cardStyle: acc.cardStyle,
                        brightness: theme.brightness,
                      );

                return InkWell(
                  onTap: () => onEdit(item),
                  onLongPress: () => onActions(item),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    child: Row(
                      children: [
                        SizedBox(
                          width: compact ? 48 : 62,
                          child: Text(
                            shortDate(date).substring(0, 5),
                            style: SaldoTextStyles.monoMeta(
                              context,
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        Expanded(
                          flex: 4,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              if (compact)
                                Text(
                                  '${item.category}${acc != null ? ' · ${acc.name}' : ''}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: colors.onSurfaceVariant,
                                  ),
                                ),
                            ],
                          ),
                        ),
                        if (!compact) ...[
                          Expanded(
                            flex: 2,
                            child: Text(
                              item.category,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 12.5,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ),
                          Expanded(
                            flex: 2,
                            child: Row(
                              children: [
                                Container(
                                  width: 6,
                                  height: 6,
                                  decoration: BoxDecoration(
                                    color: dotColor,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    acc?.name ?? '—',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      color: colors.onSurfaceVariant,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          SizedBox(
                            width: 88,
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: item.status != 'paid' && !item.isCardPayment
                                  ? InkWell(
                                      onTap: () => onPaid(item),
                                      borderRadius: BorderRadius.circular(20),
                                      child: StatusPill(
                                        statusLabel(item.status),
                                        statusColor(context, item.status),
                                        compact: true,
                                      ),
                                    )
                                  : StatusPill(
                                      statusLabel(item.status),
                                      statusColor(context, item.status),
                                      compact: true,
                                    ),
                            ),
                          ),
                        ],
                        SizedBox(
                          width: compact ? 86 : 112,
                          child: Text(
                            '$sign${money(item.amount)}',
                            textAlign: TextAlign.right,
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: valueColor,
                            ),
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
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: selected ? activeBg : saldoHairlineBorder(context),
              ),
            ),
            child: Text(
              label,
              style: TextStyle(
                fontSize: 13,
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

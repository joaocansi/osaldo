part of '../transactions_page.dart';

class _TransactionsHeader extends StatelessWidget {
  const _TransactionsHeader({
    required this.wide,
    required this.month,
    required this.viewMode,
    required this.aiQuickEntry,
    required this.voiceEnabled,
    required this.voiceState,
    required this.onMonth,
    required this.onViewMode,
    this.onNewTransaction,
    this.onAlternativeNewTransaction,
    this.onVoiceToggle,
    this.onVoiceCancel,
  });

  final bool wide;
  final DateTime month;
  final _TransactionsViewMode viewMode;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final InlineVoiceSnapshot voiceState;
  final ValueChanged<DateTime> onMonth;
  final ValueChanged<_TransactionsViewMode> onViewMode;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final VoidCallback? onVoiceToggle;
  final VoidCallback? onVoiceCancel;

  @override
  Widget build(BuildContext context) {
    if (wide) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        spacing: 10,
        children: [
          const Expanded(child: PageHeading('Transações', '')),
          SegmentedPillToggle<_TransactionsViewMode>(
            value: viewMode,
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
              (
                value: _TransactionsViewMode.calendar,
                label: 'Agenda',
                icon: Icons.calendar_month_outlined,
              ),
            ],
            onChanged: onViewMode,
          ),
          MonthSelector(month: month, compact: true, onChanged: onMonth),
          if (onNewTransaction != null)
            QuickRegisterSplitButton(
              aiPrimary: aiQuickEntry,
              voiceEnabled: voiceEnabled,
              onPrimary: onNewTransaction!,
              onAlternative: onAlternativeNewTransaction,
              voiceState: voiceState,
              onVoiceToggle: onVoiceToggle,
              onVoiceCancel: onVoiceCancel,
            ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              'Extrato',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerRight,
              child: SegmentedPillToggle<_TransactionsViewMode>(
                value: viewMode,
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
                  (
                    value: _TransactionsViewMode.calendar,
                    label: 'Agenda',
                    icon: null,
                  ),
                ],
                onChanged: onViewMode,
              ),
            ),
          ],
        ),
        MonthSelector(month: month, onChanged: onMonth),
      ],
    );
  }
}

class _TransactionsFilterBar extends StatelessWidget {
  const _TransactionsFilterBar({
    required this.wide,
    required this.searchController,
    required this.filter,
    required this.accounts,
    required this.hasCards,
    required this.onFilterChanged,
  });

  final bool wide;
  final TextEditingController searchController;
  final TransactionsFilter filter;
  final List<FinanceAccount> accounts;
  final bool hasCards;
  final ValueChanged<TransactionsFilter> onFilterChanged;

  @override
  Widget build(BuildContext context) {
    final searchField = SaldoTextField(
      controller: searchController,
      hintText: 'Buscar por nome, categoria ou nota…',
      prefixIcon: const Icon(Icons.search_rounded),
      suffix: filter.query.isEmpty
          ? null
          : IconButton(
              tooltip: 'Limpar busca',
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              onPressed: () {
                searchController.clear();
                onFilterChanged(filter.copyWith(query: ''));
              },
              icon: const Icon(Icons.close_rounded, size: 17),
            ),
      onChanged: (text) => onFilterChanged(filter.copyWith(query: text)),
    );

    final accountField = AppSelectField<String>(
      value: filter.accountId,
      label: 'Conta/cartão',
      showLabel: false,
      options: [
        const AppSelectOption(value: 'all', label: 'Todas as contas'),
        for (final account in accounts)
          AppSelectOption(value: account.id, label: account.name),
      ],
      onChanged: (value) => onFilterChanged(filter.selectAccount(value)),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (wide)
          Row(
            spacing: 10,
            children: [
              Expanded(flex: 6, child: searchField),
              Expanded(flex: 3, child: accountField),
            ],
          )
        else
          searchField,
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            spacing: 8,
            children: [
              SaldoFilterPill(
                label: 'Todos',
                selected: filter.isDefaultPills,
                onTap: () => onFilterChanged(filter.resetPills()),
              ),
              SaldoFilterPill(
                label: 'Pendentes',
                selected: filter.status == 'pending',
                onTap: () => onFilterChanged(filter.toggleStatus('pending')),
              ),
              SaldoFilterPill(
                label: 'Fixos',
                selected: filter.onlyFixed,
                onTap: () => onFilterChanged(filter.toggleOnlyFixed()),
              ),
              if (hasCards)
                SaldoFilterPill(
                  label: 'Cartão',
                  selected: filter.onlyCards,
                  onTap: () => onFilterChanged(filter.toggleOnlyCards()),
                ),
              SaldoFilterPill(
                label: 'Previsto',
                selected: filter.status == 'planned',
                onTap: () => onFilterChanged(filter.toggleStatus('planned')),
              ),
              SaldoFilterPill(
                label: 'Pago',
                selected: filter.status == 'paid',
                onTap: () => onFilterChanged(filter.toggleStatus('paid')),
              ),
            ],
          ),
        ),
        if (!wide && accounts.length > 1) accountField,
      ],
    );
  }
}

class _TransactionsTotalsStrip extends StatelessWidget {
  const _TransactionsTotalsStrip({required this.summary});

  final TransactionsSummary summary;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);

    return Wrap(
      spacing: 10,
      runSpacing: 4,
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          summary.countLabel,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: colors.onSurfaceVariant,
            fontFeatures: SaldoTextStyles.tabularFeatures,
          ),
        ),
        if (summary.totalIncome > 0 || summary.totalExpense > 0)
          Wrap(
            spacing: 10,
            runSpacing: 2,
            children: [
              if (summary.totalIncome > 0)
                Text(
                  '+${money(summary.totalIncome)}',
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: financeColors.income,
                  ),
                ),
              if (summary.totalExpense > 0)
                Text(
                  '-${money(summary.totalExpense)}',
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: financeColors.expense,
                  ),
                ),
            ],
          ),
      ],
    );
  }
}

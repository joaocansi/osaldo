import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

enum _FixedViewMode { list, byBank, agenda }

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
  _FixedViewMode? _mode;
  String _kindFilter = 'all'; // all, recurring, installment, pending
  String? _selectedId;
  int? _selectedDay;

  _FixedViewMode _effectiveMode(bool isMobile) =>
      _mode ?? (isMobile ? _FixedViewMode.agenda : _FixedViewMode.list);

  FinanceAccount? _accountFor(String accountId) =>
      widget.accounts.where((a) => a.id == accountId).firstOrNull;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isMobile = width < 760;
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

    // Installments finishing in the next 60 days ("caixa liberado em breve")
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
      return _buildMobileView(
        context,
        mode: mode,
        monthCommitted: monthCommitted,
        filtered: filtered,
        fixedTotal: fixedTotal,
        installmentTotal: installmentTotal,
        totalCommitted: totalCommitted,
        freeingSoonAmount: freeingSoonAmount,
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
                      SegmentedPillToggle<_FixedViewMode>(
                        value: mode,
                        options: const [
                          (
                            value: _FixedViewMode.list,
                            label: 'Lista',
                            icon: Icons.view_list_rounded,
                          ),
                          (
                            value: _FixedViewMode.byBank,
                            label: 'Por banco',
                            icon: Icons.account_balance_outlined,
                          ),
                          (
                            value: _FixedViewMode.agenda,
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
                          onPressed: () => widget.onNewFixed!(
                            TransactionDraft.template(
                              type: 'expense',
                              mode: 'recurring',
                              accountId: widget.accounts.firstOrNull?.id ?? '',
                            ),
                          ),
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label: const Text('Novo fixo'),
                        ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _FixedKpiStrip(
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
                _FixedEmptyState(
                  onCreate: widget.onNewFixed == null
                      ? null
                      : () => widget.onNewFixed!(
                          TransactionDraft.template(
                            type: 'expense',
                            mode: 'recurring',
                            accountId: widget.accounts.firstOrNull?.id ?? '',
                          ),
                        ),
                )
              else if (mode == _FixedViewMode.list)
                _buildListMode(context, filtered, selected)
              else if (mode == _FixedViewMode.byBank)
                _buildByBankMode(
                  context,
                  monthCommitted,
                  totalCommitted,
                  selected,
                )
              else
                _buildDesktopAgendaMode(context, monthCommitted, selected),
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
              child: _FixedInspectorPanel(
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

  Widget _buildListMode(
    BuildContext context,
    List<FinanceTransaction> items,
    FinanceTransaction? selected,
  ) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _MiniFilterChip(
              label: 'Todos',
              selected: _kindFilter == 'all',
              onTap: () => setState(() => _kindFilter = 'all'),
            ),
            _MiniFilterChip(
              label: 'Fixos',
              selected: _kindFilter == 'recurring',
              onTap: () => setState(() => _kindFilter = 'recurring'),
            ),
            _MiniFilterChip(
              label: 'Parcelas',
              selected: _kindFilter == 'installment',
              onTap: () => setState(() => _kindFilter = 'installment'),
            ),
            _MiniFilterChip(
              label: 'A vencer',
              selected: _kindFilter == 'pending',
              onTap: () => setState(() => _kindFilter = 'pending'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SaldoMatteCard(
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
                        'CONTA / SERVIÇO',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 3,
                      child: Text(
                        'ONDE COBRA',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 82,
                      child: Text(
                        'VENC.',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 96,
                      child: Text(
                        'STATUS',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 110,
                      child: Text(
                        'VALOR',
                        textAlign: TextAlign.right,
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Divider(height: 1, color: saldoHairlineBorder(context)),
              if (items.isEmpty)
                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    'Nenhum item com este filtro neste mês.',
                    style: TextStyle(color: colors.onSurfaceVariant),
                  ),
                )
              else
                for (var i = 0; i < items.length; i++) ...[
                  if (i > 0)
                    Divider(height: 1, color: saldoHairlineBorder(context)),
                  _FixedTableRow(
                    item: items[i],
                    account: _accountFor(items[i].accountId),
                    selected: selected?.id == items[i].id,
                    onTap: () => setState(() => _selectedId = items[i].id),
                    onDoubleTap: () => widget.onEdit(items[i]),
                  ),
                ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildByBankMode(
    BuildContext context,
    List<FinanceTransaction> items,
    double totalCommitted,
    FinanceTransaction? selected,
  ) {
    final grouped = <String, List<FinanceTransaction>>{};
    for (final item in items) {
      (grouped[item.accountId] ??= []).add(item);
    }
    final entries = grouped.entries.toList()
      ..sort((a, b) {
        final sumA = a.value.fold(0.0, (s, i) => s + i.amount);
        final sumB = b.value.fold(0.0, (s, i) => s + i.amount);
        return sumB.compareTo(sumA);
      });

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var idx = 0; idx < entries.length; idx++) ...[
          if (idx > 0) const SizedBox(height: 12),
          Builder(
            builder: (context) {
              final account = _accountFor(entries[idx].key);
              final groupItems = entries[idx].value;
              final subtotal = groupItems.fold(0.0, (s, i) => s + i.amount);
              final share = totalCommitted > 0
                  ? (subtotal / totalCommitted).clamp(0.0, 1.0)
                  : 0.0;
              final theme = Theme.of(context);
              final dotColor = account == null
                  ? context.accentBlue
                  : resolveAccountDotColor(
                      name: account.name,
                      isCard: account.isCard,
                      cardStyle: account.cardStyle,
                      brightness: theme.brightness,
                    );

              return SaldoMatteCard(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 10,
                          height: 10,
                          decoration: BoxDecoration(
                            color: dotColor,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                account?.name ?? 'Conta removida',
                                style: const TextStyle(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                '${account?.isCard == true ? 'Cartão de crédito' : 'Conta / débito'} · ${groupItems.length} ${groupItems.length == 1 ? 'cobrança' : 'cobranças'} (${(share * 100).round()}%)',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          money(subtotal),
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(99),
                      child: LinearProgressIndicator(
                        value: share,
                        minHeight: 5,
                        backgroundColor:
                            theme.colorScheme.surfaceContainerHighest,
                        color: dotColor,
                      ),
                    ),
                    const SizedBox(height: 10),
                    for (var i = 0; i < groupItems.length; i++) ...[
                      if (i > 0)
                        Divider(height: 1, color: saldoHairlineBorder(context)),
                      InkWell(
                        onTap: () =>
                            setState(() => _selectedId = groupItems[i].id),
                        borderRadius: BorderRadius.circular(8),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            vertical: 9,
                            horizontal: 6,
                          ),
                          decoration: selected?.id == groupItems[i].id
                              ? BoxDecoration(
                                  color: theme.colorScheme.surfaceContainerLow,
                                  borderRadius: BorderRadius.circular(8),
                                )
                              : null,
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  '${groupItems[i].name}${groupItems[i].isInstallment ? ' · ${groupItems[i].installmentNumber}/${groupItems[i].installmentCount}' : ''}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Dia ${groupItems[i].dueDate.day.toString().padLeft(2, '0')}',
                                style: SaldoTextStyles.monoMeta(
                                  context,
                                  fontSize: 12,
                                ),
                              ),
                              const SizedBox(width: 12),
                              StatusPill(
                                statusLabel(groupItems[i].status),
                                statusColor(context, groupItems[i].status),
                                compact: true,
                              ),
                              const SizedBox(width: 12),
                              Text(
                                money(groupItems[i].amount),
                                style: SaldoTextStyles.money(
                                  context,
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              );
            },
          ),
        ],
      ],
    );
  }

  Widget _buildDesktopAgendaMode(
    BuildContext context,
    List<FinanceTransaction> items,
    FinanceTransaction? selected,
  ) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final daysInMonth = DateTime(
      widget.month.year,
      widget.month.month + 1,
      0,
    ).day;
    final firstWeekday =
        DateTime(widget.month.year, widget.month.month, 1).weekday %
        7; // 0 = Sun
    final today = DateTime.now();
    final isCurrentMonth =
        today.year == widget.month.year && today.month == widget.month.month;

    final byDay = <int, List<FinanceTransaction>>{};
    for (final item in items) {
      (byDay[item.dueDate.day] ??= []).add(item);
    }

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    final totalCells = ((firstWeekday + daysInMonth + 6) ~/ 7) * 7;
    final rowsCount = totalCells ~/ 7;

    final dayItems = _selectedDay == null
        ? const <FinanceTransaction>[]
        : (byDay[_selectedDay!] ?? const <FinanceTransaction>[]);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SaldoMatteCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              Row(
                children: [
                  for (final label in weekdays)
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Text(
                          label.toUpperCase(),
                          textAlign: TextAlign.center,
                          style: SaldoTextStyles.monoMeta(
                            context,
                            fontSize: 11.5,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              for (var r = 0; r < rowsCount; r++)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (var c = 0; c < 7; c++)
                      Expanded(
                        child: Builder(
                          builder: (context) {
                            final day = r * 7 + c - firstWeekday + 1;
                            if (day < 1 || day > daysInMonth) {
                              return const SizedBox(height: 82);
                            }
                            final entries = byDay[day] ?? const [];
                            final isToday = isCurrentMonth && day == today.day;
                            final isSelected = _selectedDay == day;
                            return InkWell(
                              onTap: () => setState(() {
                                _selectedDay = isSelected ? null : day;
                                if (entries.isNotEmpty) {
                                  _selectedId = entries.first.id;
                                }
                              }),
                              borderRadius: BorderRadius.circular(8),
                              child: Container(
                                height: 82,
                                margin: const EdgeInsets.all(2),
                                padding: const EdgeInsets.all(6),
                                decoration: BoxDecoration(
                                  color: isSelected
                                      ? context.accentBlue.withValues(
                                          alpha: .12,
                                        )
                                      : colors.surfaceContainerLow,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(
                                    color: isToday || isSelected
                                        ? context.accentBlue
                                        : saldoHairlineBorder(context),
                                    width: isToday || isSelected ? 1.3 : 1,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Text(
                                          '$day',
                                          style: SaldoTextStyles.monoMeta(
                                            context,
                                            fontSize: 11.5,
                                            color: isToday
                                                ? context.accentBlue
                                                : colors.onSurfaceVariant,
                                          ),
                                        ),
                                        if (entries.isNotEmpty) ...[
                                          const SizedBox(width: 4),
                                          Expanded(
                                            child: FittedBox(
                                              fit: BoxFit.scaleDown,
                                              alignment: Alignment.centerRight,
                                              child: Text(
                                                compactMoney(
                                                  entries.fold(
                                                    0.0,
                                                    (s, i) => s + i.amount,
                                                  ),
                                                ),
                                                style: SaldoTextStyles.monoMeta(
                                                  context,
                                                  fontSize: 11.5,
                                                  color: colors.onSurface,
                                                ),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    for (final e in entries.take(2))
                                      Container(
                                        margin: const EdgeInsets.only(
                                          bottom: 2,
                                        ),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 4,
                                          vertical: 1.5,
                                        ),
                                        decoration: BoxDecoration(
                                          color: statusColor(
                                            context,
                                            e.status,
                                          ).withValues(alpha: .14),
                                          borderRadius: BorderRadius.circular(
                                            4,
                                          ),
                                        ),
                                        child: Text(
                                          e.name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 10,
                                            fontWeight: FontWeight.w600,
                                            color: colors.onSurface,
                                          ),
                                        ),
                                      ),
                                    if (entries.length > 2)
                                      Text(
                                        '+${entries.length - 2} mais',
                                        style: TextStyle(
                                          fontSize: 9.5,
                                          color: colors.onSurfaceVariant,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
        if (_selectedDay != null) ...[
          const SizedBox(height: 12),
          SaldoMatteCard(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Vencimentos do dia ${_selectedDay.toString().padLeft(2, '0')}',
                  style: const TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                if (dayItems.isEmpty)
                  Text(
                    'Nenhum débito previsto para este dia.',
                    style: TextStyle(
                      fontSize: 13,
                      color: colors.onSurfaceVariant,
                    ),
                  )
                else
                  for (final item in dayItems)
                    _FixedTableRow(
                      item: item,
                      account: _accountFor(item.accountId),
                      selected: selected?.id == item.id,
                      onTap: () => setState(() => _selectedId = item.id),
                      onDoubleTap: () => widget.onEdit(item),
                    ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // MOBILE NATIVE — Horizontal Week-Strip Agenda Timeline + Swipe-to-Pay
  // ---------------------------------------------------------------------------
  Widget _buildMobileView(
    BuildContext context, {
    required _FixedViewMode mode,
    required List<FinanceTransaction> monthCommitted,
    required List<FinanceTransaction> filtered,
    required double fixedTotal,
    required double installmentTotal,
    required double totalCommitted,
    required double freeingSoonAmount,
  }) {
    final colors = Theme.of(context).colorScheme;
    final daysInMonth = DateTime(
      widget.month.year,
      widget.month.month + 1,
      0,
    ).day;
    final today = DateTime.now();
    final isCurrentMonth =
        today.year == widget.month.year && today.month == widget.month.month;

    final byDay = <int, List<FinanceTransaction>>{};
    for (final item in monthCommitted) {
      (byDay[item.dueDate.day] ??= []).add(item);
    }

    final visibleTimeline = _selectedDay == null
        ? monthCommitted
        : (byDay[_selectedDay!] ?? const <FinanceTransaction>[]);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 112),
      children: [
        Text(
          'Agenda & Fixos',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 10),
        MonthSelector(
          month: widget.month,
          onChanged: (m) {
            setState(() => _selectedDay = null);
            widget.onMonth(m);
          },
        ),
        const SizedBox(height: 12),
        SaldoMatteCard(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'COMPROMETIDO NO MÊS',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      money(totalCommitted),
                      style: SaldoTextStyles.money(context, fontSize: 21),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    'Fixos ${compactMoney(fixedTotal)}',
                    style: TextStyle(
                      fontSize: 12,
                      color: colors.onSurfaceVariant,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    'Parcelas ${compactMoney(installmentTotal)}',
                    style: TextStyle(
                      fontSize: 12,
                      color: context.accentBlue,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Center(
          child: SegmentedPillToggle<_FixedViewMode>(
            value: mode,
            options: const [
              (value: _FixedViewMode.agenda, label: 'Agenda', icon: null),
              (value: _FixedViewMode.byBank, label: 'Por banco', icon: null),
              (value: _FixedViewMode.list, label: 'Lista', icon: null),
            ],
            onChanged: (next) => setState(() {
              _mode = next;
              _selectedDay = null;
            }),
          ),
        ),
        const SizedBox(height: 14),
        if (monthCommitted.isEmpty)
          _FixedEmptyState(
            onCreate: widget.onNewFixed == null
                ? null
                : () => widget.onNewFixed!(
                    TransactionDraft.template(
                      type: 'expense',
                      mode: 'recurring',
                      accountId: widget.accounts.firstOrNull?.id ?? '',
                    ),
                  ),
          )
        else if (mode == _FixedViewMode.byBank)
          _buildByBankMode(context, monthCommitted, totalCommitted, null)
        else ...[
          if (mode == _FixedViewMode.agenda) ...[
            // Horizontal day strip (thumb-friendly week/month strip)
            SizedBox(
              height: 66,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: daysInMonth,
                separatorBuilder: (_, _) => const SizedBox(width: 6),
                itemBuilder: (context, index) {
                  final day = index + 1;
                  final date = DateTime(
                    widget.month.year,
                    widget.month.month,
                    day,
                  );
                  const wd = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
                  final weekdayLetter = wd[date.weekday - 1];
                  final hasItems = byDay.containsKey(day);
                  final isToday = isCurrentMonth && day == today.day;
                  final isSelected = _selectedDay == day;

                  return InkWell(
                    onTap: () =>
                        setState(() => _selectedDay = isSelected ? null : day),
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      width: 46,
                      decoration: BoxDecoration(
                        color: isSelected
                            ? colors.primary
                            : (isToday
                                  ? context.accentBlue.withValues(alpha: .14)
                                  : colors.surface),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: isToday || isSelected
                              ? (isSelected
                                    ? colors.primary
                                    : context.accentBlue)
                              : saldoHairlineBorder(context),
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            weekdayLetter,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: isSelected
                                  ? colors.onPrimary.withValues(alpha: .8)
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '$day',
                            style: SaldoTextStyles.money(
                              context,
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: isSelected
                                  ? colors.onPrimary
                                  : colors.onSurface,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Container(
                            width: 5,
                            height: 5,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: hasItems
                                  ? (isSelected
                                        ? colors.onPrimary
                                        : context.accentBlue)
                                  : Colors.transparent,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            if (_selectedDay != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    Text(
                      'Dia ${_selectedDay.toString().padLeft(2, '0')} · ${visibleTimeline.length} ${visibleTimeline.length == 1 ? 'item' : 'itens'}',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 12),
                    ),
                    const Spacer(),
                    TextButton(
                      onPressed: () => setState(() => _selectedDay = null),
                      child: const Text('Ver mês todo'),
                    ),
                  ],
                ),
              ),
          ],
          if (visibleTimeline.isEmpty)
            SaldoMatteCard(
              child: Text(
                'Nenhum vencimento neste dia.',
                style: TextStyle(color: colors.onSurfaceVariant),
              ),
            )
          else
            for (final item in visibleTimeline)
              Padding(
                padding: const EdgeInsets.only(bottom: 9),
                child: _MobileSwipeableFixedTile(
                  item: item,
                  account: _accountFor(item.accountId),
                  onPaid: () => widget.onPaid(item),
                  onTap: () => widget.onEdit(item),
                ),
              ),
          if (freeingSoonAmount > 0) ...[
            const SizedBox(height: 6),
            SurfacePanel(
              child: Row(
                children: [
                  Icon(
                    Icons.trending_up_rounded,
                    size: 18,
                    color: context.accentGreen,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Parcelas terminando em breve liberam ${money(freeingSoonAmount)}/mês no seu caixa.',
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ],
    );
  }
}

class _FixedKpiStrip extends StatelessWidget {
  const _FixedKpiStrip({
    required this.fixedTotal,
    required this.fixedCount,
    required this.installmentTotal,
    required this.installmentCount,
    required this.totalCommitted,
    required this.annualFixedCost,
    required this.freeingSoonAmount,
  });

  final double fixedTotal,
      installmentTotal,
      totalCommitted,
      annualFixedCost,
      freeingSoonAmount;
  final int fixedCount, installmentCount;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final items = [
      (
        label: 'FIXOS NO MÊS',
        value: money(fixedTotal),
        sub: '$fixedCount ${fixedCount == 1 ? 'recorrente' : 'recorrentes'}',
        color: colors.onSurface,
      ),
      (
        label: 'PARCELAS NO MÊS',
        value: money(installmentTotal),
        sub:
            '$installmentCount ${installmentCount == 1 ? 'parcela ativa' : 'parcelas ativas'}',
        color: context.accentBlue,
      ),
      (
        label: 'TOTAL COMPROMETIDO',
        value: money(totalCommitted),
        sub: 'sai todo mês',
        color: colors.onSurface,
      ),
      (
        label: freeingSoonAmount > 0 ? 'LIBERA EM BREVE' : 'CUSTO ANUAL FIXOS',
        value: freeingSoonAmount > 0
            ? '+${money(freeingSoonAmount)}/mês'
            : money(annualFixedCost),
        sub: freeingSoonAmount > 0 ? 'últimas parcelas' : 'projeção 12 meses',
        color: freeingSoonAmount > 0
            ? context.accentGreen
            : colors.onSurfaceVariant,
      ),
    ];

    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 15),
      child: LayoutBuilder(
        builder: (context, box) {
          if (box.maxWidth < 680) {
            return Wrap(
              spacing: 24,
              runSpacing: 14,
              children: [
                for (final item in items)
                  _KpiBlock(
                    label: item.label,
                    value: item.value,
                    sub: item.sub,
                    color: item.color,
                  ),
              ],
            );
          }
          return Row(
            children: [
              for (var i = 0; i < items.length; i++) ...[
                if (i > 0)
                  Container(
                    width: 1,
                    height: 44,
                    margin: const EdgeInsets.symmetric(horizontal: 16),
                    color: saldoHairlineBorder(context),
                  ),
                Expanded(
                  child: _KpiBlock(
                    label: items[i].label,
                    value: items[i].value,
                    sub: items[i].sub,
                    color: items[i].color,
                  ),
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _KpiBlock extends StatelessWidget {
  const _KpiBlock({
    required this.label,
    required this.value,
    required this.sub,
    required this.color,
  });

  final String label, value, sub;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 11.5)),
        const SizedBox(height: 4),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          sub,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(fontSize: 11.5, color: colors.onSurfaceVariant),
        ),
      ],
    );
  }
}

class _FixedTableRow extends StatelessWidget {
  const _FixedTableRow({
    required this.item,
    required this.account,
    required this.selected,
    required this.onTap,
    required this.onDoubleTap,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final bool selected;
  final VoidCallback onTap, onDoubleTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dotColor = account == null
        ? context.accentBlue
        : resolveAccountDotColor(
            name: account!.name,
            isCard: account!.isCard,
            cardStyle: account!.cardStyle,
            brightness: theme.brightness,
          );
    return InkWell(
      onTap: onTap,
      onDoubleTap: onDoubleTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: selected
              ? (theme.brightness == Brightness.dark
                    ? SaldoBrandColors.darkSurfaceHigh
                    : SaldoBrandColors.offWhite)
              : Colors.transparent,
          border: selected
              ? Border(left: BorderSide(color: context.accentBlue, width: 3))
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
                    item.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    item.isInstallment
                        ? '${item.category} · Parcela ${item.installmentNumber}/${item.installmentCount}'
                        : '${item.category} · Fixo mensal',
                    style: TextStyle(
                      fontSize: 11.5,
                      color: item.isInstallment
                          ? context.accentBlue
                          : colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              flex: 3,
              child: Row(
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: dotColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      account?.name ?? 'Sem conta',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 13,
                        color: colors.onSurfaceVariant,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(
              width: 82,
              child: Text(
                'Dia ${item.dueDate.day.toString().padLeft(2, '0')}',
                style: SaldoTextStyles.monoMeta(context, fontSize: 12.5),
              ),
            ),
            SizedBox(
              width: 96,
              child: Align(
                alignment: Alignment.centerLeft,
                child: StatusPill(
                  statusLabel(item.status),
                  statusColor(context, item.status),
                  compact: true,
                ),
              ),
            ),
            SizedBox(
              width: 110,
              child: Text(
                money(item.amount),
                textAlign: TextAlign.right,
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FixedInspectorPanel extends StatelessWidget {
  const _FixedInspectorPanel({
    required this.item,
    required this.account,
    required this.onPaid,
    required this.onEdit,
    required this.onDeleteSingle,
    required this.onDeleteFuture,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final VoidCallback onPaid, onEdit, onDeleteSingle, onDeleteFuture;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final remainingInstallments = item.isInstallment
        ? (item.installmentCount - item.installmentNumber).clamp(0, 999)
        : 0;
    final progress = item.isInstallment && item.installmentCount > 0
        ? (item.installmentNumber / item.installmentCount).clamp(0.0, 1.0)
        : 0.0;
    final finishMonth = item.isInstallment
        ? addMonths(monthStart(item.dueDate), remainingInstallments)
        : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                item.isInstallment ? 'INSPETOR · PARCELA' : 'INSPETOR · FIXO',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: SaldoTextStyles.monoMeta(
                  context,
                  fontSize: 11.5,
                  color: context.accentBlue,
                ),
              ),
            ),
            const SizedBox(width: 8),
            StatusPill(
              statusLabel(item.status),
              statusColor(context, item.status),
              compact: true,
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          item.name,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 2),
        Text(
          item.category,
          style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            children: [
              _InspectorRow('Valor mensal', money(item.amount)),
              const SizedBox(height: 8),
              _InspectorRow('Onde cobra', account?.name ?? 'Não vinculada'),
              const SizedBox(height: 8),
              _InspectorRow('Vencimento', shortDate(item.dueDate)),
              const Divider(height: 16),
              if (item.isInstallment) ...[
                _InspectorRow(
                  'Progresso',
                  '${item.installmentNumber} de ${item.installmentCount}',
                  valueColor: context.accentBlue,
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 7,
                    backgroundColor: colors.surfaceContainerHighest,
                    color: context.accentBlue,
                  ),
                ),
                const SizedBox(height: 8),
                _InspectorRow(
                  'Restante',
                  '${money(item.amount * remainingInstallments)} ($remainingInstallments×)',
                ),
                if (finishMonth != null) ...[
                  const SizedBox(height: 6),
                  _InspectorRow(
                    'Libera caixa em',
                    monthLabel(finishMonth),
                    valueColor: context.accentGreen,
                  ),
                ],
              ] else
                _InspectorRow('Custo anual (12m)', money(item.amount * 12)),
            ],
          ),
        ),
        if (item.notes.trim().isNotEmpty) ...[
          const SizedBox(height: 14),
          Text(
            'OBSERVAÇÕES',
            style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
          ),
          const SizedBox(height: 4),
          Text(
            item.notes,
            style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
          ),
        ],
        const Spacer(),
        const SizedBox(height: 16),
        if (item.status != 'paid') ...[
          FilledButton.icon(
            onPressed: onPaid,
            icon: const Icon(Icons.check_rounded, size: 18),
            label: const Text('Marcar como pago'),
          ),
          const SizedBox(height: 8),
        ],
        OutlinedButton.icon(
          onPressed: onEdit,
          icon: const Icon(Icons.edit_outlined, size: 17),
          label: const Text('Editar'),
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            Expanded(
              child: TextButton(
                onPressed: onDeleteSingle,
                style: TextButton.styleFrom(foregroundColor: context.accentRed),
                child: const Text('Excluir mês'),
              ),
            ),
            Expanded(
              child: TextButton(
                onPressed: onDeleteFuture,
                style: TextButton.styleFrom(foregroundColor: context.accentRed),
                child: const Text('Encerrar série'),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _InspectorRow extends StatelessWidget {
  const _InspectorRow(this.label, this.value, {this.valueColor});

  final String label, value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          value,
          style: SaldoTextStyles.money(
            context,
            fontSize: 13.5,
            fontWeight: FontWeight.w700,
            color: valueColor ?? colors.onSurface,
          ),
        ),
      ],
    );
  }
}

class _MobileSwipeableFixedTile extends StatelessWidget {
  const _MobileSwipeableFixedTile({
    required this.item,
    required this.account,
    required this.onPaid,
    required this.onTap,
  });

  final FinanceTransaction item;
  final FinanceAccount? account;
  final VoidCallback onPaid, onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final canPay = item.status != 'paid';
    final dotColor = account == null
        ? context.accentBlue
        : resolveAccountDotColor(
            name: account!.name,
            isCard: account!.isCard,
            cardStyle: account!.cardStyle,
            brightness: theme.brightness,
          );

    final card = SaldoMatteCard(
      onTap: onTap,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: colors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  item.dueDate.day.toString().padLeft(2, '0'),
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: dotColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Expanded(
                      child: Text(
                        '${account?.name ?? 'Sem conta'}${item.isInstallment ? ' · ${item.installmentNumber}/${item.installmentCount}' : ' · Fixo'}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                money(item.amount),
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              StatusPill(
                statusLabel(item.status),
                statusColor(context, item.status),
                compact: true,
              ),
            ],
          ),
        ],
      ),
    );

    if (!canPay) return card;

    return Dismissible(
      key: ValueKey('swipe-fixed-${item.id}'),
      direction: DismissDirection.startToEnd,
      confirmDismiss: (_) async {
        onPaid();
        return false;
      },
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 18),
        decoration: BoxDecoration(
          color: context.accentGreen.withValues(alpha: .16),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: context.accentGreen.withValues(alpha: .4)),
        ),
        child: Row(
          children: [
            Icon(Icons.check_circle_rounded, color: context.accentGreen),
            const SizedBox(width: 8),
            Text(
              'Pagar agora',
              style: TextStyle(
                color: context.accentGreen,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
      child: card,
    );
  }
}

class _MiniFilterChip extends StatelessWidget {
  const _MiniFilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: selected ? colors.primary : colors.surface,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: selected ? colors.primary : saldoHairlineBorder(context),
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected ? colors.onPrimary : colors.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class _FixedEmptyState extends StatelessWidget {
  const _FixedEmptyState({this.onCreate});

  final VoidCallback? onCreate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: colors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Icon(
              Icons.calendar_today_outlined,
              size: 25,
              color: context.accentBlue,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Nenhum gasto fixo ou parcelado neste mês',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            'Cadastre assinaturas, aluguel, contas recorrentes ou compras parceladas para ver onde cada débito cai e acompanhar na agenda.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: colors.onSurfaceVariant),
          ),
          if (onCreate != null) ...[
            const SizedBox(height: 18),
            FilledButton.icon(
              onPressed: onCreate,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Cadastrar primeiro gasto fixo'),
            ),
          ],
        ],
      ),
    );
  }
}

part of '../transactions_page.dart';

/// Google Calendar–style monthly grid for transactions: shows every day of the
/// month with transaction counts, compact income/expense pills, and an
/// interactive daily detail panel when a day is selected.
class _TransactionsCalendarView extends StatefulWidget {
  const _TransactionsCalendarView({
    required this.month,
    required this.summary,
    required this.wide,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
    this.selectedDate,
    this.onDateSelected,
    this.onNewForDate,
  });

  final DateTime month;
  final TransactionsSummary summary;
  final bool wide;
  final ValueChanged<FinanceTransaction> onEdit;
  final ValueChanged<FinanceTransaction> onPaid;
  final ValueChanged<FinanceTransaction> onActions;
  final DateTime? selectedDate;
  final ValueChanged<DateTime?>? onDateSelected;
  final ValueChanged<DateTime>? onNewForDate;

  @override
  State<_TransactionsCalendarView> createState() =>
      _TransactionsCalendarViewState();
}

class _TransactionsCalendarViewState extends State<_TransactionsCalendarView> {
  late int? _selectedDay =
      widget.selectedDate != null &&
          sameMonth(widget.selectedDate!, widget.month)
      ? widget.selectedDate!.day
      : null;

  @override
  void didUpdateWidget(covariant _TransactionsCalendarView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!sameMonth(oldWidget.month, widget.month)) {
      _selectedDay =
          widget.selectedDate != null &&
              sameMonth(widget.selectedDate!, widget.month)
          ? widget.selectedDate!.day
          : null;
    } else if (widget.selectedDate != oldWidget.selectedDate &&
        widget.selectedDate != null &&
        sameMonth(widget.selectedDate!, widget.month)) {
      _selectedDay = widget.selectedDate!.day;
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final dark = context.isDarkMode;
    final firstDay = DateTime(widget.month.year, widget.month.month, 1);
    final daysInMonth = DateTime(
      widget.month.year,
      widget.month.month + 1,
      0,
    ).day;
    // Sunday-first grid (0 = Dom .. 6 = Sáb)
    final leadingBlanks = firstDay.weekday % 7;
    final totalCells = ((leadingBlanks + daysInMonth + 6) ~/ 7) * 7;
    final now = DateTime.now();
    final isCurrentMonth = sameMonth(widget.month, now);

    // Group filtered transactions by day of month
    final byDay = <int, List<FinanceTransaction>>{};
    for (final tx in widget.summary.items) {
      byDay.putIfAbsent(tx.date.day, () => []).add(tx);
    }

    // Default selected day: today if it has items (or current month), else first busy day
    final activeDay =
        _selectedDay ??
        (isCurrentMonth && byDay.containsKey(now.day)
            ? now.day
            : (byDay.keys.toList()..sort()).firstOrNull);
    final selectedItems = activeDay == null
        ? const <FinanceTransaction>[]
        : (byDay[activeDay] ?? const <FinanceTransaction>[]);

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    final border = saldoHairlineBorder(context);
    final cellHeight = widget.wide ? 102.0 : 62.0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        SaldoMatteCard(
          padding: EdgeInsets.zero,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Weekday header bar
              Container(
                padding: const EdgeInsets.symmetric(vertical: 9),
                decoration: BoxDecoration(
                  color: dark
                      ? const Color(0xff0F1218)
                      : const Color(0xffF6F7F9),
                  border: Border(bottom: BorderSide(color: border)),
                ),
                child: Row(
                  children: [
                    for (final dayName in weekdays)
                      Expanded(
                        child: Text(
                          dayName.toUpperCase(),
                          textAlign: TextAlign.center,
                          style: SaldoTextStyles.kicker(context, fontSize: 10),
                        ),
                      ),
                  ],
                ),
              ),
              // Month weeks grid
              for (var weekStart = 0; weekStart < totalCells; weekStart += 7)
                Container(
                  decoration: BoxDecoration(
                    border: weekStart + 7 < totalCells
                        ? Border(bottom: BorderSide(color: border))
                        : null,
                  ),
                  child: Row(
                    children: [
                      for (var col = 0; col < 7; col++)
                        Expanded(
                          child: _buildDayCell(
                            context: context,
                            cellIndex: weekStart + col,
                            col: col,
                            leadingBlanks: leadingBlanks,
                            daysInMonth: daysInMonth,
                            isCurrentMonth: isCurrentMonth,
                            todayDay: now.day,
                            activeDay: activeDay,
                            byDay: byDay,
                            cellHeight: cellHeight,
                            border: border,
                            colors: colors,
                            financeColors: financeColors,
                          ),
                        ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        if (activeDay != null)
          _CalendarDayDetailCard(
            month: widget.month,
            day: activeDay,
            items: selectedItems,
            accountFor: widget.summary.accountFor,
            onNewForDate: widget.onNewForDate == null
                ? null
                : () => widget.onNewForDate!(
                    DateTime(widget.month.year, widget.month.month, activeDay),
                  ),
            onEdit: widget.onEdit,
            onPaid: widget.onPaid,
            onActions: widget.onActions,
          ),
      ],
    );
  }

  Widget _buildDayCell({
    required BuildContext context,
    required int cellIndex,
    required int col,
    required int leadingBlanks,
    required int daysInMonth,
    required bool isCurrentMonth,
    required int todayDay,
    required int? activeDay,
    required Map<int, List<FinanceTransaction>> byDay,
    required double cellHeight,
    required Color border,
    required ColorScheme colors,
    required FinanceColors financeColors,
  }) {
    final day = cellIndex - leadingBlanks + 1;
    final inMonth = day >= 1 && day <= daysInMonth;
    final items = inMonth
        ? (byDay[day] ?? const <FinanceTransaction>[])
        : const <FinanceTransaction>[];
    final isToday = inMonth && isCurrentMonth && day == todayDay;
    final isSelected = inMonth && day == activeDay;

    var dayIncome = 0.0;
    var dayExpense = 0.0;
    for (final tx in items) {
      if (tx.isIncome) dayIncome += tx.amount;
      if (tx.isExpense) dayExpense += tx.amount;
    }

    final cellDecoration = BoxDecoration(
      color: isSelected
          ? context.accentBlue.withValues(alpha: context.isDarkMode ? .14 : .08)
          : (!inMonth
                ? colors.surfaceContainerLow.withValues(alpha: .45)
                : Colors.transparent),
      border: Border(
        right: col < 6 ? BorderSide(color: border) : BorderSide.none,
      ),
    );

    if (!inMonth) {
      return Container(height: cellHeight, decoration: cellDecoration);
    }

    return InkWell(
      onTap: () {
        setState(() => _selectedDay = day);
        widget.onDateSelected?.call(
          DateTime(widget.month.year, widget.month.month, day),
        );
      },
      child: Container(
        height: cellHeight,
        padding: EdgeInsets.all(widget.wide ? 6 : 4),
        decoration: cellDecoration,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  width: 22,
                  height: 22,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: isToday
                        ? context.accentBlue
                        : (isSelected
                              ? colors.primary.withValues(alpha: .14)
                              : Colors.transparent),
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    '$day',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: isToday || isSelected
                          ? FontWeight.w800
                          : FontWeight.w600,
                      color: isToday
                          ? Colors.white
                          : (isSelected
                                ? context.accentBlue
                                : colors.onSurface),
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ),
                if (items.isNotEmpty)
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: widget.wide ? 6 : 4,
                      vertical: 1.5,
                    ),
                    decoration: BoxDecoration(
                      color: isSelected
                          ? context.accentBlue
                          : colors.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      widget.wide ? '${items.length} lanç.' : '${items.length}',
                      style: TextStyle(
                        fontSize: widget.wide ? 10 : 9.5,
                        fontWeight: FontWeight.w700,
                        color: isSelected
                            ? Colors.white
                            : colors.onSurfaceVariant,
                        fontFeatures: SaldoTextStyles.tabularFeatures,
                      ),
                    ),
                  ),
              ],
            ),
            const Spacer(),
            if (items.isNotEmpty && widget.wide) ...[
              if (dayIncome > 0)
                _CalendarMicroPill(
                  text: '+${compactMoney(dayIncome)}',
                  color: financeColors.income,
                ),
              if (dayExpense > 0) ...[
                if (dayIncome > 0) const SizedBox(height: 3),
                _CalendarMicroPill(
                  text: '-${compactMoney(dayExpense)}',
                  color: financeColors.expense,
                ),
              ],
              if (dayIncome == 0 && dayExpense == 0)
                _CalendarMicroPill(
                  text: items.first.name,
                  color: context.accentBlue,
                ),
            ] else if (items.isNotEmpty)
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: 3,
                children: [
                  if (dayIncome > 0)
                    SaldoColorDot(color: financeColors.income, size: 5.5),
                  if (dayExpense > 0)
                    SaldoColorDot(color: financeColors.expense, size: 5.5),
                  if (dayIncome == 0 && dayExpense == 0)
                    SaldoColorDot(color: context.accentBlue, size: 5.5),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _CalendarMicroPill extends StatelessWidget {
  const _CalendarMicroPill({required this.text, required this.color});

  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
    decoration: BoxDecoration(
      color: color.withValues(alpha: context.isDarkMode ? .16 : .11),
      borderRadius: BorderRadius.circular(5),
    ),
    child: Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(
        fontSize: 10.5,
        fontWeight: FontWeight.w700,
        color: color,
        fontFeatures: SaldoTextStyles.tabularFeatures,
      ),
    ),
  );
}

class _CalendarDayDetailCard extends StatelessWidget {
  const _CalendarDayDetailCard({
    required this.month,
    required this.day,
    required this.items,
    required this.accountFor,
    required this.onEdit,
    required this.onPaid,
    required this.onActions,
    this.onNewForDate,
  });

  final DateTime month;
  final int day;
  final List<FinanceTransaction> items;
  final FinanceAccount? Function(FinanceTransaction) accountFor;
  final ValueChanged<FinanceTransaction> onEdit;
  final ValueChanged<FinanceTransaction> onPaid;
  final ValueChanged<FinanceTransaction> onActions;
  final VoidCallback? onNewForDate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final totalIncome = items
        .where((t) => t.isIncome)
        .fold(0.0, (s, t) => s + t.amount);
    final totalExpense = items
        .where((t) => t.isExpense)
        .fold(0.0, (s, t) => s + t.amount);
    final countText = items.isEmpty
        ? 'Nenhum lançamento neste dia'
        : items.length == 1
        ? '1 lançamento'
        : '${items.length} lançamentos';

    return SaldoMatteCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Row(
            spacing: 10,
            children: [
              SaldoDayBadge(day: day),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 1,
                  children: [
                    Text(
                      '$day de ${monthLabel(month)}',
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      countText,
                      style: TextStyle(
                        fontSize: 12,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              if (totalIncome > 0)
                Text(
                  '+${money(totalIncome)}',
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: financeColors.income,
                  ),
                ),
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
              if (onNewForDate != null)
                FilledButton.tonalIcon(
                  onPressed: onNewForDate,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(0, 32),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 0,
                    ),
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  icon: const Icon(Icons.add_rounded, size: 16),
                  label: const Text(
                    'Lançar',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                ),
            ],
          ),
          if (items.isNotEmpty)
            SaldoDividedList(
              dividerHeight: 1,
              children: [
                for (final tx in items)
                  _CalendarTxTile(
                    tx: tx,
                    account: accountFor(tx),
                    onTap: () => onEdit(tx),
                    onPaid: tx.status == 'paid' ? null : () => onPaid(tx),
                    onMore: () => onActions(tx),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

class _CalendarTxTile extends StatelessWidget {
  const _CalendarTxTile({
    required this.tx,
    required this.account,
    required this.onTap,
    required this.onMore,
    this.onPaid,
  });

  final FinanceTransaction tx;
  final FinanceAccount? account;
  final VoidCallback onTap;
  final VoidCallback? onPaid;
  final VoidCallback onMore;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final amountColor = tx.isIncome
        ? financeColors.income
        : (tx.isExpense ? financeColors.expense : colors.onSurface);
    final prefix = tx.isIncome ? '+' : (tx.isExpense ? '-' : '');
    final meta = [
      tx.category,
      if (account != null) account!.name,
      if (tx.status != 'paid') 'Pendente',
    ].join(' · ');

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        child: Row(
          spacing: 10,
          children: [
            SaldoColorDot(color: amountColor, size: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 2,
                children: [
                  Text(
                    tx.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    meta,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            Text(
              '$prefix${money(tx.amount)}',
              style: SaldoTextStyles.money(
                context,
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: amountColor,
              ),
            ),
            if (onPaid != null)
              IconButton(
                tooltip: 'Marcar como pago',
                visualDensity: VisualDensity.compact,
                constraints: const BoxConstraints.tightFor(
                  width: 30,
                  height: 30,
                ),
                padding: EdgeInsets.zero,
                onPressed: onPaid,
                icon: Icon(
                  Icons.check_circle_outline_rounded,
                  size: 18,
                  color: financeColors.income,
                ),
              ),
            IconButton(
              tooltip: 'Ações',
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              onPressed: onMore,
              icon: Icon(
                Icons.more_vert_rounded,
                size: 17,
                color: colors.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../widgets/finance_widgets.dart';
import 'fixed_table_and_inspector.dart';

class FixedDesktopAgendaView extends StatelessWidget {
  const FixedDesktopAgendaView({
    super.key,
    required this.month,
    required this.items,
    required this.selectedDay,
    required this.selected,
    required this.accountFor,
    required this.onSelectDay,
    required this.onSelectItem,
    required this.onEdit,
  });

  final DateTime month;
  final List<FinanceTransaction> items;
  final int? selectedDay;
  final FinanceTransaction? selected;
  final FinanceAccount? Function(String accountId) accountFor;
  final void Function(int? day, String? firstItemId) onSelectDay;
  final ValueChanged<String> onSelectItem;
  final ValueChanged<FinanceTransaction> onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final daysInMonth = DateTime(month.year, month.month + 1, 0).day;
    final firstWeekday = DateTime(month.year, month.month, 1).weekday % 7;
    final today = DateTime.now();
    final isCurrentMonth =
        today.year == month.year && today.month == month.month;

    final byDay = <int, List<FinanceTransaction>>{};
    for (final item in items) {
      (byDay[item.dueDate.day] ??= []).add(item);
    }

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    final totalCells = ((firstWeekday + daysInMonth + 6) ~/ 7) * 7;
    final rowsCount = totalCells ~/ 7;

    final dayItems = selectedDay == null
        ? const <FinanceTransaction>[]
        : (byDay[selectedDay!] ?? const <FinanceTransaction>[]);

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
                            final isSelected = selectedDay == day;
                            return InkWell(
                              onTap: () => onSelectDay(
                                isSelected ? null : day,
                                entries.firstOrNull?.id,
                              ),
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
        if (selectedDay != null) ...[
          const SizedBox(height: 12),
          SaldoMatteCard(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Vencimentos do dia ${selectedDay.toString().padLeft(2, '0')}',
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
                    FixedTableRow(
                      item: item,
                      account: accountFor(item.accountId),
                      selected: selected?.id == item.id,
                      onTap: () => onSelectItem(item.id),
                      onDoubleTap: () => onEdit(item),
                    ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

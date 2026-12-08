import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';
import 'fixed_kpi_and_empty.dart';
import 'fixed_list_and_bank_views.dart';

enum FixedViewMode { list, byBank, agenda }

class FixedMobileView extends StatelessWidget {
  const FixedMobileView({
    super.key,
    required this.month,
    required this.mode,
    required this.selectedDay,
    required this.monthCommitted,
    required this.fixedTotal,
    required this.installmentTotal,
    required this.totalCommitted,
    required this.freeingSoonAmount,
    required this.accountFor,
    required this.onMonth,
    required this.onModeChanged,
    required this.onSelectDay,
    required this.onSelectItem,
    required this.onPaid,
    required this.onEdit,
    this.onCreateFirst,
  });

  final DateTime month;
  final FixedViewMode mode;
  final int? selectedDay;
  final List<FinanceTransaction> monthCommitted;
  final double fixedTotal, installmentTotal, totalCommitted, freeingSoonAmount;
  final FinanceAccount? Function(String accountId) accountFor;
  final ValueChanged<DateTime> onMonth;
  final ValueChanged<FixedViewMode> onModeChanged;
  final ValueChanged<int?> onSelectDay;
  final ValueChanged<String> onSelectItem;
  final ValueChanged<FinanceTransaction> onPaid, onEdit;
  final VoidCallback? onCreateFirst;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final daysInMonth = DateTime(month.year, month.month + 1, 0).day;
    final today = DateTime.now();
    final isCurrentMonth =
        today.year == month.year && today.month == month.month;

    final byDay = <int, List<FinanceTransaction>>{};
    for (final item in monthCommitted) {
      (byDay[item.dueDate.day] ??= []).add(item);
    }

    final visibleTimeline = selectedDay == null
        ? monthCommitted
        : (byDay[selectedDay!] ?? const <FinanceTransaction>[]);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 112),
      children: [
        Text(
          'Agenda & Fixos',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 10),
        MonthSelector(month: month, onChanged: onMonth),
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
          child: SegmentedPillToggle<FixedViewMode>(
            value: mode,
            options: const [
              (value: FixedViewMode.agenda, label: 'Agenda', icon: null),
              (value: FixedViewMode.byBank, label: 'Por banco', icon: null),
              (value: FixedViewMode.list, label: 'Lista', icon: null),
            ],
            onChanged: onModeChanged,
          ),
        ),
        const SizedBox(height: 14),
        if (monthCommitted.isEmpty)
          FixedEmptyState(onCreate: onCreateFirst)
        else if (mode == FixedViewMode.byBank)
          FixedByBankView(
            items: monthCommitted,
            totalCommitted: totalCommitted,
            selected: null,
            accountFor: accountFor,
            onSelect: onSelectItem,
          )
        else ...[
          if (mode == FixedViewMode.agenda) ...[
            SizedBox(
              height: 66,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: daysInMonth,
                separatorBuilder: (_, _) => const SizedBox(width: 6),
                itemBuilder: (context, index) {
                  final day = index + 1;
                  final date = DateTime(month.year, month.month, day);
                  const wd = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
                  final weekdayLetter = wd[date.weekday - 1];
                  final hasItems = byDay.containsKey(day);
                  final isToday = isCurrentMonth && day == today.day;
                  final isSelected = selectedDay == day;

                  return InkWell(
                    onTap: () => onSelectDay(isSelected ? null : day),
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
            if (selectedDay != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    Text(
                      'Dia ${selectedDay.toString().padLeft(2, '0')} · ${visibleTimeline.length} ${visibleTimeline.length == 1 ? 'item' : 'itens'}',
                      style: SaldoTextStyles.monoMeta(context, fontSize: 12),
                    ),
                    const Spacer(),
                    TextButton(
                      onPressed: () => onSelectDay(null),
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
                child: MobileSwipeableFixedTile(
                  item: item,
                  account: accountFor(item.accountId),
                  onPaid: () => onPaid(item),
                  onTap: () => onEdit(item),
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

class MobileSwipeableFixedTile extends StatelessWidget {
  const MobileSwipeableFixedTile({
    super.key,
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

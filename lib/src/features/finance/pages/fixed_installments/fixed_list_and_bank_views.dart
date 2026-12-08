import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';
import 'fixed_kpi_and_empty.dart';
import 'fixed_table_and_inspector.dart';

class FixedListView extends StatelessWidget {
  const FixedListView({
    super.key,
    required this.items,
    required this.kindFilter,
    required this.selected,
    required this.accountFor,
    required this.onFilterChanged,
    required this.onSelect,
    required this.onEdit,
  });

  final List<FinanceTransaction> items;
  final String kindFilter;
  final FinanceTransaction? selected;
  final FinanceAccount? Function(String accountId) accountFor;
  final ValueChanged<String> onFilterChanged;
  final ValueChanged<String> onSelect;
  final ValueChanged<FinanceTransaction> onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            MiniFilterChip(
              label: 'Todos',
              selected: kindFilter == 'all',
              onTap: () => onFilterChanged('all'),
            ),
            MiniFilterChip(
              label: 'Fixos',
              selected: kindFilter == 'recurring',
              onTap: () => onFilterChanged('recurring'),
            ),
            MiniFilterChip(
              label: 'Parcelas',
              selected: kindFilter == 'installment',
              onTap: () => onFilterChanged('installment'),
            ),
            MiniFilterChip(
              label: 'A vencer',
              selected: kindFilter == 'pending',
              onTap: () => onFilterChanged('pending'),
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
                  FixedTableRow(
                    item: items[i],
                    account: accountFor(items[i].accountId),
                    selected: selected?.id == items[i].id,
                    onTap: () => onSelect(items[i].id),
                    onDoubleTap: () => onEdit(items[i]),
                  ),
                ],
            ],
          ),
        ),
      ],
    );
  }
}

class FixedByBankView extends StatelessWidget {
  const FixedByBankView({
    super.key,
    required this.items,
    required this.totalCommitted,
    required this.selected,
    required this.accountFor,
    required this.onSelect,
  });

  final List<FinanceTransaction> items;
  final double totalCommitted;
  final FinanceTransaction? selected;
  final FinanceAccount? Function(String accountId) accountFor;
  final ValueChanged<String> onSelect;

  @override
  Widget build(BuildContext context) {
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
              final account = accountFor(entries[idx].key);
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
                        onTap: () => onSelect(groupItems[i].id),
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
}

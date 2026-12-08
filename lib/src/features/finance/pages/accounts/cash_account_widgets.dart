import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../widgets/card_visual_themes.dart';

class SelectableCashAccountTile extends StatelessWidget {
  const SelectableCashAccountTile({
    super.key,
    required this.account,
    required this.balance,
    required this.recurringCount,
    required this.selected,
    required this.onTap,
    required this.onOpen,
  });

  final FinanceAccount account;
  final double balance;
  final int recurringCount;
  final bool selected;
  final VoidCallback onTap;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dotColor = resolveAccountDotColor(
      name: account.name,
      isCard: false,
      cardStyle: account.cardStyle,
      brightness: theme.brightness,
    );
    final kindBadge = account.kind == 'cash' ? 'Dinheiro' : 'Conta';

    return SaldoMatteCard(
      selected: selected,
      onTap: onTap,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 9,
                height: 9,
                decoration: BoxDecoration(
                  color: dotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Text(
                  kindBadge,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            account.name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 2),
          Text(
            recurringCount > 0
                ? '$recurringCount ${recurringCount == 1 ? 'débito recorrente' : 'débitos recorrentes'}'
                : (account.kind == 'cash' ? 'Espécie' : 'Saldo em conta'),
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              money(balance),
              style: SaldoTextStyles.money(
                context,
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: balance < 0 ? context.accentRed : colors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class CashAccountCard extends StatelessWidget {
  const CashAccountCard({
    super.key,
    required this.account,
    required this.balance,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
  });

  final FinanceAccount account;
  final double balance;
  final VoidCallback onOpen;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final isCash = account.kind == 'cash';
    final dotColor = resolveAccountDotColor(
      name: account.name,
      isCard: false,
      cardStyle: account.cardStyle,
      brightness: theme.brightness,
    );

    return SaldoMatteCard(
      onTap: onOpen,
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Icon(
                  isCash
                      ? Icons.payments_outlined
                      : Icons.account_balance_rounded,
                  size: 20,
                  color: dotColor,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      account.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      isCash ? 'Carteira em espécie' : 'Conta bancária',
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              if (onEdit != null)
                IconButton(
                  tooltip: 'Editar ${account.name}',
                  onPressed: onEdit,
                  icon: Icon(
                    Icons.edit_outlined,
                    size: 19,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              PopupMenuButton<String>(
                tooltip: 'Ações de ${account.name}',
                position: PopupMenuPosition.under,
                onSelected: (action) {
                  if (action == 'edit') onEdit?.call();
                  if (action == 'delete') onDelete();
                },
                itemBuilder: (context) => [
                  if (onEdit != null)
                    const PopupMenuItem(
                      value: 'edit',
                      child: Row(
                        children: [
                          Icon(Icons.edit_outlined, size: 18),
                          SizedBox(width: 10),
                          Text('Editar conta'),
                        ],
                      ),
                    ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(
                          Icons.delete_outline_rounded,
                          color: colors.error,
                          size: 18,
                        ),
                        const SizedBox(width: 10),
                        const Text('Excluir conta'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            'SALDO ATUAL',
            style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              money(balance),
              style: SaldoTextStyles.money(
                context,
                fontSize: 24,
                fontWeight: FontWeight.w800,
                color: balance < 0 ? financeColors.expense : colors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

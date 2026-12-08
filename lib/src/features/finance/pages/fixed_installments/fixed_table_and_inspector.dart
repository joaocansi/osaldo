import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../../../ui/widgets/saldo_mark.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';

class FixedTableRow extends StatelessWidget {
  const FixedTableRow({
    super.key,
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

class FixedInspectorPanel extends StatelessWidget {
  const FixedInspectorPanel({
    super.key,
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
    final colors = Theme.of(context).colorScheme;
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

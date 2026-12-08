import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';

class AccountInspectorContent extends StatelessWidget {
  const AccountInspectorContent({
    super.key,
    required this.account,
    required this.balance,
    required this.plannedOutflow,
    required this.recurringItems,
    required this.month,
    required this.onDelete,
    this.onEdit,
    this.onNewTransaction,
    this.expandToBottom = true,
  });

  final FinanceAccount account;
  final double balance;
  final double plannedOutflow;
  final List<FinanceTransaction> recurringItems;
  final DateTime month;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onNewTransaction;
  final bool expandToBottom;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final projected = balance - plannedOutflow;
    return Column(
      mainAxisSize: expandToBottom ? MainAxisSize.max : MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'INSPETOR · CONTA',
          style: SaldoTextStyles.monoMeta(
            context,
            fontSize: 11.5,
            color: context.accentBlue,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          account.name,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            children: [
              _InspectorMetricRow(label: 'Saldo atual', value: money(balance)),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label:
                    'Saídas previstas (${monthLabel(month).substring(0, 3)})',
                value: plannedOutflow > 0
                    ? '-${money(plannedOutflow)}'
                    : 'R\$ 0,00',
                valueColor: plannedOutflow > 0 ? context.accentRed : null,
              ),
              const Divider(height: 16),
              _InspectorMetricRow(
                label: 'Saldo projetado',
                value: money(projected),
                valueColor: projected >= 0
                    ? context.accentGreen
                    : context.accentRed,
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'DÉBITOS RECORRENTES NESTA CONTA',
          style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
        ),
        const SizedBox(height: 8),
        if (recurringItems.isEmpty)
          Text(
            'Nenhum débito fixo ou parcelado vinculado a esta conta neste mês.',
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          )
        else
          for (final item in recurringItems.take(6))
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      '${item.name} · Dia ${item.dueDate.day}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(item.amount),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
        if (expandToBottom) const Spacer(),
        const SizedBox(height: 16),
        Row(
          children: [
            if (onEdit != null)
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 10,
                    ),
                  ),
                  onPressed: onEdit,
                  child: const Text(
                    'Editar conta',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
            if (onEdit != null && onNewTransaction != null)
              const SizedBox(width: 8),
            if (onNewTransaction != null)
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 10,
                    ),
                  ),
                  onPressed: onNewTransaction,
                  child: const Text(
                    '+ Lançar',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        TextButton.icon(
          onPressed: onDelete,
          style: TextButton.styleFrom(foregroundColor: context.accentRed),
          icon: const Icon(Icons.delete_outline_rounded, size: 17),
          label: const Text('Excluir conta'),
        ),
      ],
    );
  }
}

class CardInspectorContent extends StatelessWidget {
  const CardInspectorContent({
    super.key,
    required this.card,
    required this.invoice,
    required this.available,
    required this.charges,
    required this.onOpenInvoice,
    this.onEdit,
    this.onNewCharge,
  });

  final FinanceAccount card;
  final CardInvoiceSummary invoice;
  final double available;
  final List<FinanceTransaction> charges;
  final VoidCallback onOpenInvoice;
  final VoidCallback? onEdit;
  final VoidCallback? onNewCharge;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final usedPct = card.limit > 0
        ? (((card.limit - available) / card.limit).clamp(0.0, 1.0) * 100)
              .round()
        : 0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'INSPETOR · CARTÃO',
          style: SaldoTextStyles.monoMeta(
            context,
            fontSize: 11.5,
            color: context.accentBlue,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          card.name,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            children: [
              _InspectorMetricRow(
                label: 'Fatura atual',
                value: money(invoice.remaining),
              ),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label: 'Limite disponível',
                value: money(available),
                valueColor: context.accentGreen,
              ),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label: 'Uso do limite',
                value: '$usedPct% de ${money(card.limit)}',
              ),
              const Divider(height: 16),
              _InspectorMetricRow(
                label: 'Ciclo',
                value:
                    'Fecha dia ${card.closingDay} · Vence dia ${card.dueDay}',
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'MAIORES LANÇAMENTOS NA FATURA',
          style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
        ),
        const SizedBox(height: 8),
        if (charges.isEmpty)
          Text(
            'Nenhuma compra lançada nesta fatura.',
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          )
        else
          for (final item in charges.take(6))
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        Text(
                          '${item.category}${item.isInstallment ? ' · ${item.installmentNumber}/${item.installmentCount}' : ''}',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(item.amount),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
        const Spacer(),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: onOpenInvoice,
          icon: const Icon(Icons.receipt_long_rounded, size: 17),
          label: const Text('Abrir fatura / Pagar'),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            if (onEdit != null)
              Expanded(
                child: OutlinedButton(
                  onPressed: onEdit,
                  child: const Text('Editar'),
                ),
              ),
            if (onEdit != null && onNewCharge != null) const SizedBox(width: 8),
            if (onNewCharge != null)
              Expanded(
                child: OutlinedButton(
                  onPressed: onNewCharge,
                  child: const Text('+ Compra'),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _InspectorMetricRow extends StatelessWidget {
  const _InspectorMetricRow({
    required this.label,
    required this.value,
    this.valueColor,
  });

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

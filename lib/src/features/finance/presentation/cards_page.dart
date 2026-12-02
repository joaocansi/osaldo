import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../../../core/format/formatters.dart';
import '../domain/finance_models.dart';
import 'widgets/finance_dialogs.dart';

class CardsPage extends StatelessWidget {
  const CardsPage({super.key, required this.controller});

  final AppController controller;

  @override
  Widget build(BuildContext context) {
    final cards = controller.cards;
    final totalDebt = cards.fold<int>(0, (sum, c) => sum + c.currentBalanceCents);
    final totalLimit = cards.fold<int>(0, (sum, c) => sum + c.creditLimitCents);

    return ListView(
      padding: const EdgeInsets.all(24),
      children: <Widget>[
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Wrap(
              spacing: 16,
              runSpacing: 12,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      'Fatura somada (${cards.length} cartão${cards.length == 1 ? '' : 'ões'})',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${formatCents(totalDebt)} de ${formatCents(totalLimit)}',
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: OsaldoColors.green900,
                        fontFeatures: tabularNumbers,
                      ),
                    ),
                  ],
                ),
                FilledButton.icon(
                  onPressed: () => showCreateCardDialog(context, controller),
                  icon: const Icon(Icons.add),
                  label: const Text('Novo cartão'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        if (cards.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 24),
              child: Column(
                children: <Widget>[
                  const Icon(Icons.credit_card_outlined, size: 48, color: OsaldoColors.green800),
                  const SizedBox(height: 12),
                  Text('Nenhum cartão cadastrado', style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: 6),
                  const Text(
                    'Cadastre seus cartões para acompanhar limite, fatura e compras organizadas por mês.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: OsaldoColors.muted),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: () => showCreateCardDialog(context, controller),
                    icon: const Icon(Icons.add),
                    label: const Text('Criar primeiro cartão'),
                  ),
                ],
              ),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, constraints) {
              final twoCol = constraints.maxWidth >= 780;
              return Wrap(
                spacing: 18,
                runSpacing: 18,
                children: cards.map((card) {
                  final width = twoCol
                      ? (constraints.maxWidth - 18) / 2
                      : constraints.maxWidth;
                  final usagePct = (card.usageRatio * 100).round();
                  return SizedBox(
                    width: width,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: <Widget>[
                            Container(
                              padding: const EdgeInsets.all(20),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(16),
                                gradient: const LinearGradient(
                                  colors: <Color>[OsaldoColors.beige100, OsaldoColors.beige200],
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                border: Border.all(color: OsaldoColors.beige300),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: <Widget>[
                                      const OsaldoBadge(
                                        label: 'Cartão Local',
                                        backgroundColor: OsaldoColors.white,
                                        borderColor: OsaldoColors.beige300,
                                        textColor: OsaldoColors.green900,
                                      ),
                                      Text(
                                        '${card.brand.label}${card.lastFourDigits != null ? ' · •••• ${card.lastFourDigits}' : ''}',
                                        style: const TextStyle(
                                          color: OsaldoColors.green900,
                                          fontWeight: FontWeight.w600,
                                          fontSize: 14.5,
                                          fontFeatures: tabularNumbers,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 14),
                                  Text(
                                    card.name,
                                    style: const TextStyle(
                                      color: OsaldoColors.green900,
                                      fontSize: 21,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  Text(
                                    card.institutionName,
                                    style: const TextStyle(color: OsaldoColors.muted, fontSize: 15),
                                  ),
                                  const SizedBox(height: 16),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: <Widget>[
                                      Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: <Widget>[
                                          const Text(
                                            'Fatura atual',
                                            style: TextStyle(
                                              color: OsaldoColors.muted,
                                              fontSize: 14,
                                            ),
                                          ),
                                          Text(
                                            formatCents(card.currentBalanceCents),
                                            style: const TextStyle(
                                              color: OsaldoColors.green900,
                                              fontSize: 25,
                                              fontWeight: FontWeight.w700,
                                              fontFeatures: tabularNumbers,
                                            ),
                                          ),
                                        ],
                                      ),
                                      Column(
                                        crossAxisAlignment: CrossAxisAlignment.end,
                                        children: <Widget>[
                                          const Text(
                                            'Limite disponível',
                                            style: TextStyle(
                                              color: OsaldoColors.muted,
                                              fontSize: 14,
                                            ),
                                          ),
                                          Text(
                                            formatCents(card.availableLimitCents),
                                            style: const TextStyle(
                                              color: OsaldoColors.green800,
                                              fontSize: 18,
                                              fontWeight: FontWeight.w700,
                                              fontFeatures: tabularNumbers,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 14),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: <Widget>[
                                Text(
                                  'Uso do limite ($usagePct%)',
                                  style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                                ),
                                Text(
                                  'Limite: ${formatCents(card.creditLimitCents)}',
                                  style: const TextStyle(
                                    color: OsaldoColors.muted,
                                    fontSize: 14,
                                    fontFeatures: tabularNumbers,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: LinearProgressIndicator(
                                value: card.usageRatio,
                                minHeight: 10,
                                backgroundColor: OsaldoColors.gray100,
                                color: usagePct >= 80
                                    ? OsaldoColors.expense
                                    : OsaldoColors.green700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: <Widget>[
                                Text(
                                  card.closingDay != null
                                      ? 'Fecha dia ${card.closingDay}'
                                      : 'Fechamento não definido',
                                  style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                                ),
                                Text(
                                  card.dueDay != null
                                      ? 'Vence dia ${card.dueDay}'
                                      : 'Vencimento não definido',
                                  style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                                ),
                              ],
                            ),
                            const SizedBox(height: 14),
                            Wrap(
                              spacing: 10,
                              runSpacing: 8,
                              alignment: WrapAlignment.spaceBetween,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: <Widget>[
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 8,
                                  children: <Widget>[
                                    FilledButton.icon(
                                      onPressed: () =>
                                          showCardTransactionsDialog(context, controller, card),
                                      icon: const Icon(Icons.list_alt_outlined, size: 18),
                                      label: const Text('Ver transações'),
                                    ),
                                    OutlinedButton.icon(
                                      onPressed: () => showCreateTransactionDialog(
                                        context,
                                        controller,
                                        initialTargetType: TransactionTargetType.card,
                                        initialTargetId: card.id,
                                      ),
                                      icon: const Icon(Icons.add, size: 18),
                                      label: const Text('Lançar compra'),
                                    ),
                                  ],
                                ),
                                IconButton(
                                  tooltip: 'Excluir cartão',
                                  icon: const Icon(
                                    Icons.delete_outline,
                                    color: OsaldoColors.expense,
                                  ),
                                  onPressed: () async {
                                    final confirmed = await showDialog<bool>(
                                      context: context,
                                      builder: (ctx) => AlertDialog(
                                        title: const Text('Excluir cartão?'),
                                        content: Text(
                                          'Deseja excluir "${card.name}" e todas as compras dele?',
                                        ),
                                        actions: <Widget>[
                                          OutlinedButton(
                                            onPressed: () => Navigator.of(ctx).pop(false),
                                            child: const Text('Cancelar'),
                                          ),
                                          FilledButton(
                                            style: FilledButton.styleFrom(
                                              backgroundColor: OsaldoColors.expense,
                                            ),
                                            onPressed: () => Navigator.of(ctx).pop(true),
                                            child: const Text('Excluir'),
                                          ),
                                        ],
                                      ),
                                    );
                                    if (confirmed == true) {
                                      await controller.deleteCard(card.id);
                                    }
                                  },
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
      ],
    );
  }
}

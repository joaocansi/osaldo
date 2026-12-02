import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../../../core/format/formatters.dart';
import '../domain/finance_models.dart';
import 'widgets/finance_dialogs.dart';

class AccountsPage extends StatelessWidget {
  const AccountsPage({super.key, required this.controller});

  final AppController controller;

  @override
  Widget build(BuildContext context) {
    final accounts = controller.accounts;
    final total = accounts.fold<int>(0, (sum, a) => sum + a.balanceCents);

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
                      'Saldo total (${accounts.length} conta${accounts.length == 1 ? '' : 's'})',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      formatCents(total),
                      style: const TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w700,
                        color: OsaldoColors.green900,
                        fontFeatures: tabularNumbers,
                      ),
                    ),
                  ],
                ),
                FilledButton.icon(
                  onPressed: () => showCreateAccountDialog(context, controller),
                  icon: const Icon(Icons.add),
                  label: const Text('Nova conta'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        if (accounts.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 24),
              child: Column(
                children: <Widget>[
                  const Icon(
                    Icons.account_balance_wallet_outlined,
                    size: 48,
                    color: OsaldoColors.green800,
                  ),
                  const SizedBox(height: 12),
                  Text('Nenhuma conta cadastrada', style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: 6),
                  const Text(
                    'Crie uma conta ou diga ao Assistente de Voz: "Cria uma carteira com saldo de 500 reais".',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: OsaldoColors.muted),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: () => showCreateAccountDialog(context, controller),
                    icon: const Icon(Icons.add),
                    label: const Text('Criar primeira conta'),
                  ),
                ],
              ),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, constraints) {
              final twoCol = constraints.maxWidth >= 740;
              return Wrap(
                spacing: 18,
                runSpacing: 18,
                children: accounts.map((acc) {
                  final width = twoCol
                      ? (constraints.maxWidth - 18) / 2
                      : constraints.maxWidth;
                  return SizedBox(
                    width: width,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: <Widget>[
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color: OsaldoColors.beige100,
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(color: OsaldoColors.beige300),
                                  ),
                                  child: Text(
                                    acc.kind.label,
                                    style: const TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w600,
                                      color: OsaldoColors.green900,
                                    ),
                                  ),
                                ),
                                IconButton(
                                  tooltip: 'Excluir conta',
                                  icon: const Icon(
                                    Icons.delete_outline,
                                    color: OsaldoColors.expense,
                                  ),
                                  onPressed: () async {
                                    final confirmed = await showDialog<bool>(
                                      context: context,
                                      builder: (ctx) => AlertDialog(
                                        title: const Text('Excluir conta?'),
                                        content: Text(
                                          'Deseja excluir "${acc.name}" e seus lançamentos?',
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
                                      await controller.deleteAccount(acc.id);
                                    }
                                  },
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(acc.name, style: Theme.of(context).textTheme.titleLarge),
                            Text(acc.institutionName, style: Theme.of(context).textTheme.bodySmall),
                            const SizedBox(height: 14),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: OsaldoColors.green50,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: OsaldoColors.green200),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  const Text(
                                    'Saldo atual',
                                    style: TextStyle(fontSize: 14, color: OsaldoColors.muted),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    formatCents(acc.balanceCents, currencyCode: acc.currencyCode),
                                    style: TextStyle(
                                      fontSize: 24,
                                      fontWeight: FontWeight.w700,
                                      fontFeatures: tabularNumbers,
                                      color: acc.balanceCents < 0
                                          ? OsaldoColors.expense
                                          : OsaldoColors.green900,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 14),
                            Align(
                              alignment: Alignment.centerRight,
                              child: OutlinedButton.icon(
                                onPressed: () => showCreateTransactionDialog(
                                  context,
                                  controller,
                                  initialTargetType: TransactionTargetType.account,
                                  initialTargetId: acc.id,
                                ),
                                icon: const Icon(Icons.add, size: 18),
                                label: const Text('Lançar transação'),
                              ),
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

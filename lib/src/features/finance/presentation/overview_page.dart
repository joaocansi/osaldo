import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../../../core/format/formatters.dart';
import '../domain/finance_models.dart';
import 'widgets/finance_dialogs.dart';
import 'widgets/month_navigator.dart';

class OverviewPage extends StatelessWidget {
  const OverviewPage({
    super.key,
    required this.controller,
    required this.onOpenVoiceAssistant,
    required this.onOpenTransactions,
    required this.onOpenSettings,
  });

  final AppController controller;
  final VoidCallback onOpenVoiceAssistant;
  final VoidCallback onOpenTransactions;
  final VoidCallback onOpenSettings;

  @override
  Widget build(BuildContext context) {
    final summary = controller.summary;
    if (summary == null) {
      return const Center(child: CircularProgressIndicator());
    }

    final isEmpty = summary.accountsCount == 0 && summary.cardsCount == 0;
    final monthLabel = formatMonthLabel(controller.overviewMonth);

    return ListView(
      padding: const EdgeInsets.all(24),
      children: <Widget>[
        if (isEmpty) ...<Widget>[
          _WelcomeBanner(
            controller: controller,
            onOpenVoiceAssistant: onOpenVoiceAssistant,
            onOpenSettings: onOpenSettings,
          ),
          const SizedBox(height: 20),
        ] else ...<Widget>[
          MonthNavigator(
            selectedMonth: controller.overviewMonth,
            availableMonths: controller.availableMonths,
            label: 'Mês da visão geral',
            onChanged: controller.setOverviewMonth,
          ),
          const SizedBox(height: 20),
        ],

        // Cards de métricas responsivos
        LayoutBuilder(
          builder: (context, constraints) {
            final crossCount = constraints.maxWidth >= 980
                ? 4
                : constraints.maxWidth >= 600
                    ? 2
                    : 1;
            return GridView.count(
              crossAxisCount: crossCount,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 16,
              crossAxisSpacing: 16,
              childAspectRatio: crossCount == 1 ? 2.6 : 1.75,
              children: <Widget>[
                _HighlightMetricCard(
                  icon: Icons.account_balance_wallet_outlined,
                  label: 'Saldo em contas',
                  value: formatCents(summary.totalBalanceCents),
                  meta: '${summary.accountsCount} conta(s) ativa(s)',
                ),
                _MetricCard(
                  icon: Icons.credit_card_outlined,
                  iconColor: OsaldoColors.green800,
                  label: 'Faturas em cartões',
                  value: formatCents(summary.totalCardDebtCents),
                  valueColor: OsaldoColors.green900,
                  meta: 'Disponível: ${formatCents(summary.totalCardAvailableCents)}',
                ),
                _MetricCard(
                  icon: Icons.south_west_rounded,
                  iconColor: OsaldoColors.income,
                  label: 'Entradas ($monthLabel)',
                  value: formatCents(summary.monthlyIncomeCents),
                  valueColor: OsaldoColors.income,
                  meta: '${summary.cardsCount} cartão(ões) cadastrado(s)',
                ),
                _MetricCard(
                  icon: Icons.north_east_rounded,
                  iconColor: OsaldoColors.expense,
                  label: 'Saídas ($monthLabel)',
                  value: formatCents(summary.monthlyExpenseCents),
                  valueColor: OsaldoColors.expense,
                  meta:
                      'Balanço: ${summary.monthlyNetCents >= 0 ? '+' : ''}${formatCents(summary.monthlyNetCents)}',
                ),
              ],
            );
          },
        ),
        const SizedBox(height: 20),

        // Destaque rápido do Assistente de Voz
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: OsaldoColors.beige100,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: OsaldoColors.beige200),
          ),
          child: Wrap(
            spacing: 16,
            runSpacing: 14,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: <Widget>[
              Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: OsaldoColors.green800,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.mic_rounded, color: OsaldoColors.white, size: 26),
                  ),
                  const SizedBox(width: 14),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 520),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        const Text(
                          'Registre por voz em segundos',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w700,
                            color: OsaldoColors.green900,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          controller.aiConfig.isReady
                              ? 'Diga "Gastei 45 reais no almoço no cartão" e a IA (${controller.aiConfig.model}) lança automaticamente.'
                              : 'Configure sua própria chave OpenRouter nas Configurações para lançar gastos falando.',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              FilledButton.icon(
                onPressed: controller.aiConfig.isReady ? onOpenVoiceAssistant : onOpenSettings,
                icon: Icon(controller.aiConfig.isReady ? Icons.mic : Icons.settings),
                label: Text(controller.aiConfig.isReady ? 'Falar com IA' : 'Configurar IA'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),

        // Últimas movimentações + Gastos por categoria
        LayoutBuilder(
          builder: (context, constraints) {
            final twoCol = constraints.maxWidth >= 900;
            final recentCard = _RecentTransactionsCard(
              monthLabel: monthLabel,
              transactions: summary.monthTransactions.take(8).toList(),
              onAddManual: () => showCreateTransactionDialog(context, controller),
              onSeeAll: onOpenTransactions,
            );
            final catCard = _CategoriesCard(
              monthLabel: monthLabel,
              categories: summary.topExpenseCategories,
            );

            if (twoCol) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Expanded(flex: 13, child: recentCard),
                  const SizedBox(width: 20),
                  Expanded(flex: 10, child: catCard),
                ],
              );
            }
            return Column(
              children: <Widget>[
                recentCard,
                const SizedBox(height: 18),
                catCard,
              ],
            );
          },
        ),
      ],
    );
  }
}

class _WelcomeBanner extends StatelessWidget {
  const _WelcomeBanner({
    required this.controller,
    required this.onOpenVoiceAssistant,
    required this.onOpenSettings,
  });

  final AppController controller;
  final VoidCallback onOpenVoiceAssistant;
  final VoidCallback onOpenSettings;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: OsaldoColors.beige100,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: OsaldoColors.beige300),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            'Bem-vindo ao O Saldo',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 8),
          const Text(
            'Suas finanças 100% locais e privadas no seu computador ou celular — com lançamentos por voz usando sua própria chave OpenRouter e sincronização criptografada opcional no Google Drive.',
            style: TextStyle(fontSize: 16, color: OsaldoColors.muted),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 12,
            runSpacing: 10,
            children: <Widget>[
              FilledButton.icon(
                onPressed: () => showCreateAccountDialog(context, controller),
                icon: const Icon(Icons.add),
                label: const Text('Criar primeira conta'),
              ),
              OutlinedButton.icon(
                onPressed: () async {
                  await controller.seedDemoData();
                },
                icon: const Icon(Icons.auto_awesome_outlined),
                label: const Text('Carregar dados de exemplo'),
              ),
              OutlinedButton.icon(
                onPressed: onOpenSettings,
                icon: const Icon(Icons.tune),
                label: const Text('Configurar IA e Drive'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _HighlightMetricCard extends StatelessWidget {
  const _HighlightMetricCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.meta,
  });

  final IconData icon;
  final String label;
  final String value;
  final String meta;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        boxShadow: osaldoElevatedShadow,
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: <Color>[OsaldoColors.green900, OsaldoColors.green700],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(icon, color: Colors.white70, size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  label,
                  style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
          Text(
            value,
            style: const TextStyle(
              color: OsaldoColors.white,
              fontSize: 26,
              fontWeight: FontWeight.w700,
              fontFeatures: tabularNumbers,
            ),
          ),
          Text(meta, style: const TextStyle(color: Colors.white70, fontSize: 14)),
        ],
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.icon,
    required this.iconColor,
    required this.label,
    required this.value,
    required this.valueColor,
    required this.meta,
  });

  final IconData icon;
  final Color iconColor;
  final String label;
  final String value;
  final Color valueColor;
  final String meta;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(icon, color: iconColor, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: OsaldoColors.muted,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            Text(
              value,
              style: TextStyle(
                color: valueColor,
                fontSize: 25,
                fontWeight: FontWeight.w700,
                fontFeatures: tabularNumbers,
              ),
            ),
            Text(
              meta,
              style: const TextStyle(
                color: OsaldoColors.muted,
                fontSize: 14,
                fontFeatures: tabularNumbers,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RecentTransactionsCard extends StatelessWidget {
  const _RecentTransactionsCard({
    required this.monthLabel,
    required this.transactions,
    required this.onAddManual,
    required this.onSeeAll,
  });

  final String monthLabel;
  final List<FinanceTransaction> transactions;
  final VoidCallback onAddManual;
  final VoidCallback onSeeAll;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Wrap(
              spacing: 12,
              runSpacing: 10,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                Text('Movimentações de $monthLabel', style: Theme.of(context).textTheme.titleLarge),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    OutlinedButton.icon(
                      onPressed: onAddManual,
                      icon: const Icon(Icons.add, size: 18),
                      label: const Text('Lançar'),
                    ),
                    const SizedBox(width: 8),
                    TextButton(onPressed: onSeeAll, child: const Text('Ver extrato')),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (transactions.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 28),
                child: Center(
                  child: Text(
                    'Nenhuma movimentação registrada neste mês.',
                    style: TextStyle(color: OsaldoColors.muted, fontSize: 15),
                  ),
                ),
              )
            else
              ...transactions.map(
                (tx) => Column(
                  children: <Widget>[
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: CircleAvatar(
                        backgroundColor: tx.direction == TransactionDirection.income
                            ? OsaldoColors.incomeBg
                            : OsaldoColors.beige100,
                        child: Icon(
                          tx.direction == TransactionDirection.income
                              ? Icons.south_west_rounded
                              : Icons.north_east_rounded,
                          color: tx.direction == TransactionDirection.income
                              ? OsaldoColors.income
                              : OsaldoColors.green900,
                          size: 20,
                        ),
                      ),
                      title: Text(
                        tx.description,
                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.5),
                      ),
                      subtitle: Text(
                        '${formatDateShort(tx.date)} · ${tx.targetType == TransactionTargetType.card ? 'Cartão: ' : ''}${tx.targetName} · ${tx.category}${tx.isFromVoiceAi ? ' · Voz IA' : ''}',
                        style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                      ),
                      trailing: Text(
                        '${tx.direction == TransactionDirection.income ? '+' : '-'} ${formatCents(tx.amountCents)}',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 16,
                          fontFeatures: tabularNumbers,
                          color: tx.direction == TransactionDirection.income
                              ? OsaldoColors.income
                              : OsaldoColors.expense,
                        ),
                      ),
                    ),
                    const Divider(height: 1),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _CategoriesCard extends StatelessWidget {
  const _CategoriesCard({
    required this.monthLabel,
    required this.categories,
  });

  final String monthLabel;
  final List<CategoryBreakdown> categories;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text('Gastos por categoria ($monthLabel)', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 14),
            if (categories.isEmpty)
              const Text(
                'Ainda não há despesas registradas neste mês.',
                style: TextStyle(color: OsaldoColors.muted, fontSize: 15),
              )
            else
              ...categories.map(
                (cat) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Text(
                            '${cat.category} (${cat.count})',
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                          ),
                          Text(
                            '${formatCents(cat.totalCents)} · ${cat.percentage}%',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: OsaldoColors.green900,
                              fontFeatures: tabularNumbers,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: LinearProgressIndicator(
                          value: (cat.percentage / 100.0).clamp(0.03, 1.0),
                          minHeight: 10,
                          backgroundColor: OsaldoColors.gray100,
                          color: OsaldoColors.green700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

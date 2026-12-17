import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/primitives.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../../ai/inline_voice_capture.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

part 'dashboard/dashboard_bento_cards.dart';
part 'dashboard/dashboard_header_and_hero.dart';

class DashboardPage extends StatelessWidget {
  const DashboardPage({
    super.key,
    required this.displayName,
    required this.month,
    required this.transactions,
    required this.accounts,
    required this.budgets,
    required this.cashFlowProjections,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onMonth,
    required this.onTransactions,
    required this.onAccount,
    this.onNewTransaction,
    this.onAlternativeNewTransaction,
    this.onMarkPaid,
    this.onOpenFixed,
    this.onOpenCards,
    this.aiQuickEntry = false,
    this.voiceEnabled = true,
    this.voiceState = const InlineVoiceSnapshot(),
    this.onVoiceToggle,
    this.onVoiceCancel,
  });

  final String displayName;
  final DateTime month;
  final List<FinanceTransaction> transactions;
  final List<FinanceAccount> accounts;
  final List<FinanceBudget> budgets;
  final List<CashFlowProjection> cashFlowProjections;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<DateTime> onMonth;
  final ValueChanged<FinanceAccount> onAccount;
  final VoidCallback onTransactions;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final ValueChanged<FinanceTransaction>? onMarkPaid;
  final VoidCallback? onOpenFixed;
  final VoidCallback? onOpenCards;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final InlineVoiceSnapshot voiceState;
  final VoidCallback? onVoiceToggle;
  final VoidCallback? onVoiceCancel;

  @override
  Widget build(BuildContext context) {
    final summary = DashboardSummary.compute(
      displayName: displayName,
      month: month,
      transactions: transactions,
      accounts: accounts,
      balanceFor: balanceFor,
      invoiceSummaryFor: invoiceSummaryFor,
      availableFor: availableFor,
    );

    final listContent = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1260,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 820;
              final medium = box.maxWidth >= 640;
              final gap = medium ? 14.0 : 12.0;

              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: gap,
                children: [
                  _DashboardHeader(
                    firstName: summary.firstName,
                    month: month,
                    onMonth: onMonth,
                    onNewTransaction: onNewTransaction,
                    onAlternativeNewTransaction: onAlternativeNewTransaction,
                    aiQuickEntry: aiQuickEntry,
                    voiceEnabled: voiceEnabled,
                    voiceState: voiceState,
                    onVoiceToggle: onVoiceToggle,
                    onVoiceCancel: onVoiceCancel,
                    wide: medium,
                  ),
                  if (medium)
                    _DesktopSummaryRow(summary: summary)
                  else
                    _MobileHeroBalanceCard(summary: summary),
                  if (summary.upcomingPending.isNotEmpty)
                    _UpcomingBillsCard(
                      summary: summary,
                      onMarkPaid: onMarkPaid,
                      onOpenAll: onOpenFixed ?? onTransactions,
                    ),
                  if (wide)
                    _WideBentoSection(
                      summary: summary,
                      cashFlowProjections: cashFlowProjections,
                      onAccount: onAccount,
                      onTransactions: onTransactions,
                    )
                  else
                    _CompactBentoSection(
                      summary: summary,
                      cashFlowProjections: cashFlowProjections,
                      onAccount: onAccount,
                      onTransactions: onTransactions,
                    ),
                  CategorySummary(transactions: summary.monthItems),
                ],
              );
            },
          ),
        ),
      ],
    );

    if (MediaQuery.sizeOf(context).width >= 920) {
      return Column(
        children: [
          Expanded(child: listContent),
          const DesktopKeyboardFooter(
            hints: [
              (keys: '1–8', label: 'Seções'),
              (keys: 'Ctrl N', label: 'Novo lançamento'),
              (keys: 'Ctrl K', label: 'Comandos'),
            ],
            trailingText: 'Cockpit financeiro · dados 100% locais',
          ),
        ],
      );
    }
    return listContent;
  }
}

class _DesktopSummaryRow extends StatelessWidget {
  const _DesktopSummaryRow({required this.summary});

  final DashboardSummary summary;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final badgeColor = summary.isPositiveMonth
        ? financeColors.income
        : financeColors.expense;

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          Expanded(
            flex: 5,
            child: SummaryCard(
              label: 'Livre para gastar',
              value: money(summary.freeToSpend),
              icon: Icons.account_balance_wallet_rounded,
              color: financeColors.income,
              footer:
                  'Contas ${compactMoney(summary.cashBalance)} − Pendentes ${compactMoney(summary.pendingCashExpenses)} − Faturas ${compactMoney(summary.openInvoices)}',
              highlighted: true,
              badgeText: summary.balanceBadgeText,
              badgeColor: badgeColor,
              showFooter: true,
            ),
          ),
          Expanded(
            flex: 3,
            child: SummaryCard(
              label: 'Entradas',
              value: money(summary.income),
              icon: Icons.south_west_rounded,
              color: financeColors.income,
              valueColor: financeColors.income,
              footer: 'no mês',
              showFooter: true,
            ),
          ),
          Expanded(
            flex: 3,
            child: SummaryCard(
              label: 'Saídas',
              value: money(summary.expense),
              icon: Icons.north_east_rounded,
              color: financeColors.expense,
              valueColor: financeColors.expense,
              footer: 'no mês',
              showFooter: true,
            ),
          ),
        ],
      ),
    );
  }
}

class _WideBentoSection extends StatelessWidget {
  const _WideBentoSection({
    required this.summary,
    required this.cashFlowProjections,
    required this.onAccount,
    required this.onTransactions,
  });

  final DashboardSummary summary;
  final List<CashFlowProjection> cashFlowProjections;
  final ValueChanged<FinanceAccount> onAccount;
  final VoidCallback onTransactions;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 14,
      children: [
        Expanded(
          flex: 5,
          child: CashFlowProjectionCard(
            projections: cashFlowProjections,
            title: 'Evolução do caixa',
            chartHeight: 270,
          ),
        ),
        Expanded(
          flex: 5,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 14,
            children: [
              _AccountsBentoCard(
                snapshots: summary.accountSnapshots,
                onAccount: onAccount,
              ),
              _CompactRecentTransactionsCard(
                items: summary.recentItems,
                onTransactions: onTransactions,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _CompactBentoSection extends StatelessWidget {
  const _CompactBentoSection({
    required this.summary,
    required this.cashFlowProjections,
    required this.onAccount,
    required this.onTransactions,
  });

  final DashboardSummary summary;
  final List<CashFlowProjection> cashFlowProjections;
  final ValueChanged<FinanceAccount> onAccount;
  final VoidCallback onTransactions;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        CashFlowProjectionCard(
          projections: cashFlowProjections,
          title: 'Fluxo de caixa',
          chartHeight: 148,
          compact: true,
        ),
        if (summary.accountSnapshots.isNotEmpty)
          SizedBox(
            height: 92,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: summary.accountSnapshots.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (_, index) {
                final snapshot = summary.accountSnapshots[index];
                return AccountMiniCard(
                  account: snapshot.account,
                  value: snapshot.value,
                  available: snapshot.available,
                  onTap: () => onAccount(snapshot.account),
                );
              },
            ),
          )
        else
          SaldoMatteCard(
            padding: const EdgeInsets.all(14),
            child: Text(
              'Nenhuma conta ou cartão de crédito registrado.',
              style: TextStyle(
                fontSize: 13,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ),
        _CompactRecentTransactionsCard(
          items: summary.recentItems,
          onTransactions: onTransactions,
        ),
      ],
    );
  }
}

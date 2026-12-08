import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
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

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final monthItems = transactions
        .where((item) => sameMonth(item.dueDate, month))
        .toList();
    final income = monthItems
        .where((item) => item.isIncome)
        .fold(0.0, (sum, item) => sum + item.amount);
    final expense = monthItems
        .where((item) => item.isExpense)
        .fold(0.0, (sum, item) => sum + item.amount);
    final cashBalance = accounts
        .where((item) => !item.isCard)
        .fold(0.0, (sum, item) => sum + balanceFor(item));
    final openInvoices = accounts
        .where((item) => item.isCard)
        .fold(
          0.0,
          (sum, card) => sum + invoiceSummaryFor(card, month).remaining,
        );
    final pendingCashExpenses = monthItems
        .where(
          (item) =>
              item.isExpense &&
              item.status != 'paid' &&
              accounts
                  .where((a) => a.id == item.accountId && !a.isCard)
                  .isNotEmpty,
        )
        .fold(0.0, (sum, item) => sum + item.amount);
    final freeToSpend = cashBalance - pendingCashExpenses - openInvoices;
    final upcomingPending =
        monthItems
            .where((item) => item.isExpense && item.status != 'paid')
            .toList()
          ..sort((a, b) => a.dueDate.compareTo(b.dueDate));

    final firstName = displayName.split(RegExp(r'\s+')).first;
    final netMonth = income - expense;
    final badgeText = _balanceBadgeText(cashBalance, netMonth, income, expense);
    final badgeColor = netMonth >= 0
        ? financeColors.income
        : financeColors.expense;

    final listContent = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1260,
          child: LayoutBuilder(
            builder: (context, box) {
              final wide = box.maxWidth >= 820;
              final medium = box.maxWidth >= 640;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _DashboardHeader(
                    firstName: firstName,
                    month: month,
                    onMonth: onMonth,
                    onNewTransaction: onNewTransaction,
                    onAlternativeNewTransaction: onAlternativeNewTransaction,
                    aiQuickEntry: aiQuickEntry,
                    voiceEnabled: voiceEnabled,
                    wide: medium,
                  ),
                  SizedBox(height: medium ? 16 : 12),
                  if (medium)
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 5,
                          child: SummaryCard(
                            label: 'Livre para gastar',
                            value: money(freeToSpend),
                            icon: Icons.account_balance_wallet_rounded,
                            color: financeColors.income,
                            footer:
                                'Contas ${compactMoney(cashBalance)} − Pendentes ${compactMoney(pendingCashExpenses)} − Faturas ${compactMoney(openInvoices)}',
                            highlighted: true,
                            badgeText: badgeText,
                            badgeColor: badgeColor,
                            showFooter: true,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 3,
                          child: SummaryCard(
                            label: 'Entradas',
                            value: money(income),
                            icon: Icons.south_west_rounded,
                            color: financeColors.income,
                            valueColor: financeColors.income,
                            footer: 'no mês',
                            showFooter: true,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 3,
                          child: SummaryCard(
                            label: 'Saídas',
                            value: money(expense),
                            icon: Icons.north_east_rounded,
                            color: financeColors.expense,
                            valueColor: financeColors.expense,
                            footer: 'no mês',
                            showFooter: true,
                          ),
                        ),
                      ],
                    )
                  else
                    _MobileHeroBalanceCard(
                      freeToSpend: freeToSpend,
                      cashBalance: cashBalance,
                      income: income,
                      expense: expense,
                      pendingTotal: pendingCashExpenses + openInvoices,
                    ),
                  SizedBox(height: medium ? 14 : 12),
                  if (upcomingPending.isNotEmpty) ...[
                    _UpcomingBillsCard(
                      items: upcomingPending.take(4).toList(),
                      accounts: accounts,
                      onMarkPaid: onMarkPaid,
                      onOpenAll: onOpenFixed ?? onTransactions,
                    ),
                    SizedBox(height: medium ? 14 : 12),
                  ],
                  if (wide) ...[
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 5,
                          child: CashFlowProjectionCard(
                            projections: cashFlowProjections,
                            title: 'Evolução do caixa',
                            chartHeight: 270,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          flex: 5,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              _AccountsBentoCard(
                                accounts: accounts,
                                month: month,
                                balanceFor: balanceFor,
                                invoiceSummaryFor: invoiceSummaryFor,
                                availableFor: availableFor,
                                onAccount: onAccount,
                              ),
                              const SizedBox(height: 14),
                              _CompactRecentTransactionsCard(
                                items: monthItems,
                                onTransactions: onTransactions,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    CategorySummary(transactions: monthItems),
                  ] else ...[
                    CashFlowProjectionCard(
                      projections: cashFlowProjections,
                      title: 'Fluxo de caixa',
                      chartHeight: 148,
                      compact: true,
                    ),
                    const SizedBox(height: 12),
                    if (accounts.isNotEmpty)
                      SizedBox(
                        height: 92,
                        child: ListView(
                          scrollDirection: Axis.horizontal,
                          children: accounts.map((account) {
                            final invoice = account.isCard
                                ? invoiceSummaryFor(account, month)
                                : null;
                            final value =
                                invoice?.remaining ?? balanceFor(account);
                            final available = account.isCard
                                ? availableFor(account)
                                : value;
                            return Padding(
                              padding: const EdgeInsets.only(right: 10),
                              child: AccountMiniCard(
                                account: account,
                                value: value,
                                available: available,
                                onTap: () => onAccount(account),
                              ),
                            );
                          }).toList(),
                        ),
                      )
                    else
                      SaldoMatteCard(
                        padding: const EdgeInsets.all(14),
                        child: Text(
                          'Nenhuma conta ou cartão de crédito registrado.',
                          style: TextStyle(
                            fontSize: 13,
                            color: Theme.of(context)
                                .colorScheme
                                .onSurfaceVariant,
                          ),
                        ),
                      ),
                    const SizedBox(height: 12),
                    _CompactRecentTransactionsCard(
                      items: monthItems,
                      onTransactions: onTransactions,
                    ),
                    const SizedBox(height: 12),
                    CategorySummary(transactions: monthItems),
                  ],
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

  String? _balanceBadgeText(
    double balance,
    double netMonth,
    double income,
    double expense,
  ) {
    if (income == 0 && expense == 0) return null;
    if (balance.abs() > 1) {
      final base = balance - netMonth;
      if (base.abs() > 1) {
        final pct = (netMonth / base.abs()) * 100;
        if (pct.abs() <= 999) {
          final sign = pct >= 0 ? '+' : '';
          return '$sign${pct.toStringAsFixed(1).replaceAll('.', ',')}% este mês';
        }
      }
    }
    final sign = netMonth >= 0 ? '+' : '-';
    return '$sign${money(netMonth.abs())} este mês';
  }
}

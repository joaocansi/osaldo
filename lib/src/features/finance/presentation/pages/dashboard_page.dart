import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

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
    final firstName = displayName.split(RegExp(r'\s+')).first;
    final netMonth = income - expense;
    final badgeText = _balanceBadgeText(cashBalance, netMonth, income, expense);
    final badgeColor = netMonth >= 0
        ? financeColors.income
        : financeColors.expense;

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1240,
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
                  SizedBox(height: medium ? 18 : 12),
                  if (medium)
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 5,
                          child: SummaryCard(
                            label: 'Saldo disponível',
                            value: money(cashBalance),
                            icon: Icons.account_balance_wallet_rounded,
                            color: financeColors.income,
                            footer: '',
                            highlighted: true,
                            badgeText: badgeText,
                            badgeColor: badgeColor,
                            showFooter: false,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          flex: 3,
                          child: SummaryCard(
                            label: 'Entradas',
                            value: money(income),
                            icon: Icons.south_west_rounded,
                            color: financeColors.income,
                            valueColor: financeColors.income,
                            footer: '',
                            showFooter: false,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          flex: 3,
                          child: SummaryCard(
                            label: 'Saídas',
                            value: money(expense),
                            icon: Icons.north_east_rounded,
                            color: financeColors.expense,
                            valueColor: financeColors.expense,
                            footer: '',
                            showFooter: false,
                          ),
                        ),
                      ],
                    )
                  else
                    _MobileHeroBalanceCard(
                      cashBalance: cashBalance,
                      income: income,
                      expense: expense,
                    ),
                  SizedBox(height: medium ? 16 : 12),
                  if (wide) ...[
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 5,
                          child: CashFlowProjectionCard(
                            projections: cashFlowProjections,
                            title: 'Evolução do caixa',
                            chartHeight: 280,
                          ),
                        ),
                        const SizedBox(width: 16),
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
                              const SizedBox(height: 16),
                              _CompactRecentTransactionsCard(
                                items: monthItems,
                                onTransactions: onTransactions,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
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
                      Card(
                        child: Padding(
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

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({
    required this.firstName,
    required this.month,
    required this.onMonth,
    required this.onNewTransaction,
    required this.onAlternativeNewTransaction,
    required this.aiQuickEntry,
    required this.voiceEnabled,
    required this.wide,
  });

  final String firstName;
  final DateTime month;
  final ValueChanged<DateTime> onMonth;
  final VoidCallback? onNewTransaction;
  final VoidCallback? onAlternativeNewTransaction;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    if (!wide) {
      return Row(
        children: [
          Expanded(
            child: Text(
              'Olá, $firstName',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: colors.onSurfaceVariant,
              ),
            ),
          ),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 30, height: 30),
            padding: EdgeInsets.zero,
            tooltip: 'Mês anterior',
            onPressed: () => onMonth(addMonths(month, -1)),
            icon: Icon(
              Icons.chevron_left_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 30, height: 30),
            padding: EdgeInsets.zero,
            tooltip: 'Próximo mês',
            onPressed: () => onMonth(addMonths(month, 1)),
            icon: Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
      );
    }

    return Row(
      children: [
        MonthSelector(month: month, onChanged: onMonth, compact: true),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            'Olá, $firstName',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w500,
              color: colors.onSurfaceVariant,
            ),
          ),
        ),
        if (onNewTransaction != null)
          QuickRegisterSplitButton(
            aiPrimary: aiQuickEntry,
            voiceEnabled: voiceEnabled,
            onPrimary: onNewTransaction!,
            onAlternative: onAlternativeNewTransaction,
          ),
      ],
    );
  }
}

class _MobileHeroBalanceCard extends StatelessWidget {
  const _MobileHeroBalanceCard({
    required this.cashBalance,
    required this.income,
    required this.expense,
  });

  final double cashBalance, income, expense;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;

    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: dark
              ? const [Color(0xff16382B), Color(0xff23523E)]
              : const [SaldoBrandColors.forestDeep, SaldoBrandColors.moss],
        ),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: dark ? SaldoBrandColors.darkBorder : SaldoBrandColors.forest,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Saldo disponível',
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: SaldoBrandColors.beige50.withValues(alpha: .88),
              ),
            ),
            const SizedBox(height: 6),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                money(cashBalance),
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 30,
                  fontWeight: FontWeight.w700,
                  color: SaldoBrandColors.white,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: _HeroStatTile(
                    label: 'Entradas',
                    value: money(income),
                    background: Colors.white.withValues(alpha: .14),
                    labelColor: SaldoBrandColors.sageBorder,
                    valueColor: SaldoBrandColors.white,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _HeroStatTile(
                    label: 'Saídas',
                    value: money(expense),
                    background: Colors.white.withValues(alpha: .14),
                    labelColor: const Color(0xffFADBD8),
                    valueColor: SaldoBrandColors.white,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _HeroStatTile extends StatelessWidget {
  const _HeroStatTile({
    required this.label,
    required this.value,
    required this.background,
    required this.labelColor,
    required this.valueColor,
  });

  final String label, value;
  final Color background, labelColor, valueColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
    decoration: BoxDecoration(
      color: background,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
            color: labelColor,
          ),
        ),
        const SizedBox(height: 4),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: valueColor,
            ),
          ),
        ),
      ],
    ),
  );
}

class _AccountsBentoCard extends StatelessWidget {
  const _AccountsBentoCard({
    required this.accounts,
    required this.month,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onAccount,
  });

  final List<FinanceAccount> accounts;
  final DateTime month;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onAccount;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Contas e cartões',
              style: TextStyle(fontSize: 17.5, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 14),
            if (accounts.isEmpty)
              Text(
                'Nenhuma conta ou cartão de crédito registrado.',
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 14),
              )
            else
              for (var i = 0; i < accounts.length; i++) ...[
                if (i > 0)
                  Divider(height: 12, color: saldoHairlineBorder(context)),
                Builder(
                  builder: (context) {
                    final account = accounts[i];
                    final invoice = account.isCard
                        ? invoiceSummaryFor(account, month)
                        : null;
                    final value = invoice?.remaining ?? balanceFor(account);
                    final available = account.isCard
                        ? availableFor(account)
                        : value;
                    final usedRatio = account.isCard && account.limit > 0
                        ? ((account.limit - available) / account.limit).clamp(
                            0.0,
                            1.0,
                          )
                        : 0.0;
                    final cardTheme = account.isCard
                        ? resolveCardVisualTheme(
                            name: account.name,
                            cardStyle: account.cardStyle,
                          )
                        : null;
                    final cardMeta = [
                      if (account.cardBrandDisplay.isNotEmpty)
                        account.cardBrandDisplay,
                      if (account.lastFourDigits != null)
                        '•••• ${account.lastFourDigits!}',
                    ].join(' · ');

                    return InkWell(
                      onTap: () => onAccount(account),
                      borderRadius: BorderRadius.circular(12),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                        child: Column(
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(
                                    gradient: cardTheme != null
                                        ? LinearGradient(
                                            begin: Alignment.topLeft,
                                            end: Alignment.bottomRight,
                                            colors: cardTheme.gradientColors,
                                          )
                                        : null,
                                    color: cardTheme != null
                                        ? null
                                        : (dark
                                              ? Colors.white.withValues(
                                                  alpha: .07,
                                                )
                                              : SaldoBrandColors.beige100),
                                    shape: BoxShape.circle,
                                  ),
                                  child: Icon(
                                    account.isCard
                                        ? Icons.credit_card_rounded
                                        : Icons.account_balance_wallet_outlined,
                                    color: cardTheme != null
                                        ? cardTheme.foregroundColor
                                        : colors.onSurfaceVariant,
                                    size: 18,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        account.name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 15,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      if (account.isCard &&
                                          cardMeta.isNotEmpty)
                                        Text(
                                          cardMeta,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 12.5,
                                            color: colors.onSurfaceVariant,
                                            fontFeatures:
                                                SaldoTextStyles.tabularFeatures,
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Text(
                                  money(value),
                                  style: SaldoTextStyles.money(
                                    context,
                                    fontSize: 15.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                            if (account.isCard && account.limit > 0) ...[
                              const SizedBox(height: 8),
                              Padding(
                                padding: const EdgeInsets.only(left: 48),
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(99),
                                  child: LinearProgressIndicator(
                                    value: usedRatio,
                                    minHeight: 6,
                                    backgroundColor: dark
                                        ? Colors.white.withValues(alpha: .08)
                                        : SaldoBrandColors.beige200,
                                    color: usedRatio > .85
                                        ? financeColors.expense
                                        : colors.primary,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ],
          ],
        ),
      ),
    );
  }
}

class _CompactRecentTransactionsCard extends StatelessWidget {
  const _CompactRecentTransactionsCard({
    required this.items,
    required this.onTransactions,
  });

  final List<FinanceTransaction> items;
  final VoidCallback onTransactions;

  static const _shortMonths = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ];

  String _dayMonth(DateTime date) =>
      '${date.day.toString().padLeft(2, '0')} ${_shortMonths[date.month - 1]}';

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final recent = items.take(5).toList();

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Transações recentes',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                ),
                TextButton(
                  style: TextButton.styleFrom(
                    minimumSize: Size.zero,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  onPressed: onTransactions,
                  child: Text(
                    'Ver todas',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (recent.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: Text(
                  'Nenhum lançamento registrado neste mês.',
                  style: TextStyle(
                    color: colors.onSurfaceVariant,
                    fontSize: 13,
                  ),
                ),
              )
            else
              for (var i = 0; i < recent.length; i++) ...[
                if (i > 0)
                  Divider(height: 16, color: saldoHairlineBorder(context)),
                Builder(
                  builder: (context) {
                    final item = recent[i];
                    final dotColor = item.isIncome
                        ? financeColors.income
                        : item.isTransfer || item.isCardPayment
                        ? financeColors.transfer
                        : financeColors.expense;
                    final sign = item.isIncome
                        ? '+ '
                        : item.isTransfer
                        ? ''
                        : '- ';

                    return InkWell(
                      onTap: onTransactions,
                      borderRadius: BorderRadius.circular(8),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 2),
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
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                item.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              _dayMonth(item.dueDate),
                              style: TextStyle(
                                fontSize: 11.5,
                                color: colors.onSurfaceVariant,
                                fontFeatures: SaldoTextStyles.tabularFeatures,
                              ),
                            ),
                            const SizedBox(width: 8),
                            StatusPill(
                              statusLabel(item.status),
                              statusColor(context, item.status),
                              compact: true,
                            ),
                            const SizedBox(width: 10),
                            Text(
                              '$sign${money(item.amount)}',
                              style: SaldoTextStyles.money(
                                context,
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: dotColor,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ],
          ],
        ),
      ),
    );
  }
}

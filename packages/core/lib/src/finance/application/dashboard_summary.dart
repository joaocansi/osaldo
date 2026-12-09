import '../../utils/finance_formatters.dart';
import '../domain/entities/card_invoice.dart';
import '../domain/entities/finance_account.dart';
import '../domain/entities/finance_transaction.dart';

/// Precomputed per-account display metrics for the Dashboard.
class DashboardAccountSnapshot {
  const DashboardAccountSnapshot({
    required this.account,
    required this.value,
    required this.available,
    required this.usedRatio,
    required this.cardMeta,
  });

  final FinanceAccount account;
  final double value;
  final double available;
  final double usedRatio;
  final String cardMeta;

  bool get showLimitProgress => account.isCard && account.limit > 0;
  bool get isLimitCritical => usedRatio > .85;
}

/// Pure-Dart read model aggregating all financial metrics needed by the
/// Dashboard screen so Flutter `build()` stays strictly declarative.
class DashboardSummary {
  const DashboardSummary({
    required this.firstName,
    required this.monthItems,
    required this.recentItems,
    required this.upcomingPending,
    required this.accountsById,
    required this.accountSnapshots,
    required this.income,
    required this.expense,
    required this.cashBalance,
    required this.openInvoices,
    required this.pendingCashExpenses,
    required this.balanceBadgeText,
  });

  factory DashboardSummary.compute({
    required String displayName,
    required DateTime month,
    required List<FinanceTransaction> transactions,
    required List<FinanceAccount> accounts,
    required double Function(FinanceAccount) balanceFor,
    required CardInvoiceSummary Function(FinanceAccount, DateTime)
    invoiceSummaryFor,
    required double Function(FinanceAccount) availableFor,
  }) {
    final accountsById = {for (final account in accounts) account.id: account};
    final monthItems = transactions
        .where((item) => sameMonth(item.dueDate, month))
        .toList();

    var income = 0.0;
    var expense = 0.0;
    var pendingCashExpenses = 0.0;
    final upcomingPending = <FinanceTransaction>[];

    for (final item in monthItems) {
      if (item.isIncome) {
        income += item.amount;
      } else if (item.isExpense) {
        expense += item.amount;
        if (item.status != 'paid') {
          upcomingPending.add(item);
          final account = accountsById[item.accountId];
          if (account != null && !account.isCard) {
            pendingCashExpenses += item.amount;
          }
        }
      }
    }
    upcomingPending.sort((a, b) => a.dueDate.compareTo(b.dueDate));

    var cashBalance = 0.0;
    var openInvoices = 0.0;
    final snapshots = <DashboardAccountSnapshot>[];

    for (final account in accounts) {
      final invoice = account.isCard ? invoiceSummaryFor(account, month) : null;
      final value = invoice?.remaining ?? balanceFor(account);
      final available = account.isCard ? availableFor(account) : value;
      final usedRatio = account.isCard && account.limit > 0
          ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
          : 0.0;

      if (account.isCard) {
        openInvoices += value;
      } else {
        cashBalance += value;
      }

      final metaParts = [
        if (account.cardBrandDisplay.isNotEmpty) account.cardBrandDisplay,
        if (account.lastFourDigits != null) '•••• ${account.lastFourDigits!}',
      ];

      snapshots.add(
        DashboardAccountSnapshot(
          account: account,
          value: value,
          available: available,
          usedRatio: usedRatio,
          cardMeta: metaParts.join(' · '),
        ),
      );
    }

    final netMonth = income - expense;
    final firstName = displayName.trim().split(RegExp(r'\s+')).first;

    return DashboardSummary(
      firstName: firstName,
      monthItems: monthItems,
      recentItems: monthItems.take(5).toList(),
      upcomingPending: upcomingPending,
      accountsById: accountsById,
      accountSnapshots: snapshots,
      income: income,
      expense: expense,
      cashBalance: cashBalance,
      openInvoices: openInvoices,
      pendingCashExpenses: pendingCashExpenses,
      balanceBadgeText: _computeBalanceBadgeText(
        balance: cashBalance,
        netMonth: netMonth,
        income: income,
        expense: expense,
      ),
    );
  }

  final String firstName;
  final List<FinanceTransaction> monthItems;
  final List<FinanceTransaction> recentItems;
  final List<FinanceTransaction> upcomingPending;
  final Map<String, FinanceAccount> accountsById;
  final List<DashboardAccountSnapshot> accountSnapshots;
  final double income;
  final double expense;
  final double cashBalance;
  final double openInvoices;
  final double pendingCashExpenses;
  final String? balanceBadgeText;

  double get netMonth => income - expense;
  bool get isPositiveMonth => netMonth >= 0;
  double get pendingTotal => pendingCashExpenses + openInvoices;
  double get freeToSpend => cashBalance - pendingCashExpenses - openInvoices;

  List<FinanceTransaction> get upcomingPreview =>
      upcomingPending.take(4).toList();

  String accountLabelFor(FinanceTransaction item) =>
      accountsById[item.accountId]?.name ?? item.category;

  static String? _computeBalanceBadgeText({
    required double balance,
    required double netMonth,
    required double income,
    required double expense,
  }) {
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

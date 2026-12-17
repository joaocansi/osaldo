import '../../utils/finance_formatters.dart';
import '../domain/entities/finance_account.dart';
import '../domain/entities/finance_transaction.dart';

/// Precomputed monthly snapshot for a single cash/bank account, ready to
/// display inside tabular or compact rows without putting aggregation in UI
/// build().
class CashAccountOverview {
  const CashAccountOverview({
    required this.account,
    required this.balance,
    required this.monthIncome,
    required this.monthExpense,
    required this.plannedOutflow,
    required this.pendingCount,
    required this.recurringCount,
    required this.recurringTotal,
    required this.movementCount,
  });

  final FinanceAccount account;
  final double balance;
  final double monthIncome;
  final double monthExpense;
  final double plannedOutflow;
  final int pendingCount;
  final int recurringCount;
  final double recurringTotal;
  final int movementCount;

  String get kindLabel => accountKindLabel(account.kind);
  double get projectedBalance => balance - plannedOutflow;
  bool get hasPlannedOutflow => plannedOutflow > 0;
  bool get hasPending => pendingCount > 0;
  bool get hasRecurring => recurringCount > 0;
}

/// Consolidated summary across all non-card accounts for a given month.
class CashAccountsSummary {
  const CashAccountsSummary({
    required this.overviews,
    required this.totalBalance,
    required this.totalMonthIncome,
    required this.totalMonthExpense,
    required this.totalPlannedOutflow,
    required this.availableKinds,
  });

  factory CashAccountsSummary.compute({
    required List<FinanceAccount> cashAccounts,
    required List<FinanceTransaction> transactions,
    required DateTime month,
    required double Function(FinanceAccount) balanceFor,
  }) {
    var totalBalance = 0.0;
    var totalMonthIncome = 0.0;
    var totalMonthExpense = 0.0;
    var totalPlannedOutflow = 0.0;
    final overviews = <CashAccountOverview>[];
    final kindSet = <String>{};

    for (final account in cashAccounts) {
      kindSet.add(account.kind);
      final balance = balanceFor(account);
      var monthIncome = 0.0;
      var monthExpense = 0.0;
      var plannedOutflow = 0.0;
      var pendingCount = 0;
      var recurringCount = 0;
      var recurringTotal = 0.0;
      var movementCount = 0;

      for (final tx in transactions) {
        final effectiveDate = tx.isCardPayment ? tx.date : tx.dueDate;
        final touchesAccount =
            tx.accountId == account.id || tx.targetAccountId == account.id;
        if (!touchesAccount || !sameMonth(effectiveDate, month)) continue;

        movementCount++;

        final isIncoming =
            (tx.isIncome && tx.accountId == account.id) ||
            (tx.isTransfer && tx.targetAccountId == account.id);
        final isOutgoing =
            tx.accountId == account.id &&
            (tx.isExpense || tx.isTransfer || tx.isCardPayment);

        if (isIncoming) {
          monthIncome += tx.amount;
        }
        if (isOutgoing) {
          monthExpense += tx.amount;
          if (tx.status != 'paid') {
            plannedOutflow += tx.amount;
            pendingCount++;
          }
        }
        if (tx.accountId == account.id &&
            tx.isExpense &&
            (tx.isRecurring || tx.isInstallment)) {
          recurringCount++;
          recurringTotal += tx.amount;
        }
      }

      totalBalance += balance;
      totalMonthIncome += monthIncome;
      totalMonthExpense += monthExpense;
      totalPlannedOutflow += plannedOutflow;
      overviews.add(
        CashAccountOverview(
          account: account,
          balance: balance,
          monthIncome: monthIncome,
          monthExpense: monthExpense,
          plannedOutflow: plannedOutflow,
          pendingCount: pendingCount,
          recurringCount: recurringCount,
          recurringTotal: recurringTotal,
          movementCount: movementCount,
        ),
      );
    }

    final orderedKinds = <String>[
      for (final key in cashAccountKindOptions.keys)
        if (kindSet.contains(key)) key,
      for (final extra in kindSet)
        if (!cashAccountKindOptions.containsKey(extra)) extra,
    ];

    return CashAccountsSummary(
      overviews: overviews,
      totalBalance: totalBalance,
      totalMonthIncome: totalMonthIncome,
      totalMonthExpense: totalMonthExpense,
      totalPlannedOutflow: totalPlannedOutflow,
      availableKinds: orderedKinds,
    );
  }

  final List<CashAccountOverview> overviews;
  final double totalBalance;
  final double totalMonthIncome;
  final double totalMonthExpense;
  final double totalPlannedOutflow;
  final List<String> availableKinds;

  double get totalProjectedBalance => totalBalance - totalPlannedOutflow;

  List<CashAccountOverview> filteredByKind(String? kind) {
    if (kind == null) return overviews;
    return overviews
        .where((item) => item.account.kind == kind)
        .toList(growable: false);
  }
}

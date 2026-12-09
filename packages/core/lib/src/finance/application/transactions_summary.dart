import '../../utils/finance_formatters.dart';
import '../domain/entities/finance_account.dart';
import '../domain/entities/finance_transaction.dart';

/// Immutable filter state for the Transactions screen.
class TransactionsFilter {
  const TransactionsFilter({
    required this.month,
    this.accountId = 'all',
    this.status = 'all',
    this.onlyCards = false,
    this.onlyFixed = false,
    this.query = '',
  });

  final DateTime month;
  final String accountId;
  final String status;
  final bool onlyCards;
  final bool onlyFixed;
  final String query;

  bool get isDefaultPills =>
      status == 'all' && !onlyCards && !onlyFixed && accountId == 'all';

  TransactionsFilter copyWith({
    DateTime? month,
    String? accountId,
    String? status,
    bool? onlyCards,
    bool? onlyFixed,
    String? query,
  }) => TransactionsFilter(
    month: month ?? this.month,
    accountId: accountId ?? this.accountId,
    status: status ?? this.status,
    onlyCards: onlyCards ?? this.onlyCards,
    onlyFixed: onlyFixed ?? this.onlyFixed,
    query: query ?? this.query,
  );

  TransactionsFilter resetPills() => copyWith(
    status: 'all',
    onlyCards: false,
    onlyFixed: false,
    accountId: 'all',
  );

  TransactionsFilter selectAccount(String nextAccountId) => copyWith(
    accountId: nextAccountId,
    onlyCards: nextAccountId != 'all' ? false : onlyCards,
  );

  TransactionsFilter toggleStatus(String target) =>
      copyWith(status: status == target ? 'all' : target);

  TransactionsFilter toggleOnlyCards() {
    final next = !onlyCards;
    return copyWith(onlyCards: next, accountId: next ? 'all' : accountId);
  }

  TransactionsFilter toggleOnlyFixed() => copyWith(onlyFixed: !onlyFixed);
}

/// Chronological day section for the traditional transactions list.
class TransactionsDayGroup {
  const TransactionsDayGroup({
    required this.day,
    required this.label,
    required this.items,
  });

  final DateTime day;
  final String label;
  final List<FinanceTransaction> items;
}

/// Pure-Dart read model for the Transactions screen: filtering, sorting,
/// totals, and day grouping.
class TransactionsSummary {
  const TransactionsSummary({
    required this.items,
    required this.groups,
    required this.accountsById,
    required this.hasCards,
    required this.totalIncome,
    required this.totalExpense,
  });

  factory TransactionsSummary.compute({
    required List<FinanceTransaction> source,
    required List<FinanceAccount> accounts,
    required TransactionsFilter filter,
    DateTime? now,
  }) {
    final accountsById = {for (final account in accounts) account.id: account};
    final cardIds = {
      for (final account in accounts)
        if (account.isCard) account.id,
    };
    final normalizedQuery = filter.query.toLowerCase();

    final filtered =
        source.where((item) {
            final date = effectiveDateOf(item);
            if (!sameMonth(date, filter.month)) return false;
            if (filter.onlyCards && !cardIds.contains(item.accountId)) {
              return false;
            }
            if (filter.onlyFixed && !(item.isRecurring || item.isInstallment)) {
              return false;
            }
            if (filter.accountId != 'all' &&
                item.accountId != filter.accountId &&
                item.targetAccountId != filter.accountId) {
              return false;
            }
            if (filter.status != 'all' && item.status != filter.status) {
              return false;
            }
            if (normalizedQuery.isNotEmpty) {
              final haystack = '${item.name} ${item.category} ${item.notes}'
                  .toLowerCase();
              if (!haystack.contains(normalizedQuery)) return false;
            }
            return true;
          }).toList()
          ..sort((a, b) => effectiveDateOf(b).compareTo(effectiveDateOf(a)));

    var totalIncome = 0.0;
    var totalExpense = 0.0;
    final groupedMap = <DateTime, List<FinanceTransaction>>{};

    for (final item in filtered) {
      if (item.isIncome) {
        totalIncome += item.amount;
      } else if (item.isExpense) {
        totalExpense += item.amount;
      }
      final raw = effectiveDateOf(item);
      final day = DateTime(raw.year, raw.month, raw.day);
      (groupedMap[day] ??= []).add(item);
    }

    final referenceNow = now ?? DateTime.now();
    final groups = [
      for (final entry in groupedMap.entries)
        TransactionsDayGroup(
          day: entry.key,
          label: dayGroupLabel(entry.key, now: referenceNow),
          items: entry.value,
        ),
    ];

    return TransactionsSummary(
      items: filtered,
      groups: groups,
      accountsById: accountsById,
      hasCards: cardIds.isNotEmpty,
      totalIncome: totalIncome,
      totalExpense: totalExpense,
    );
  }

  final List<FinanceTransaction> items;
  final List<TransactionsDayGroup> groups;
  final Map<String, FinanceAccount> accountsById;
  final bool hasCards;
  final double totalIncome;
  final double totalExpense;

  bool get isEmpty => items.isEmpty;

  String get countLabel =>
      '${items.length} ${items.length == 1 ? 'lançamento' : 'lançamentos'}';

  FinanceAccount? accountFor(FinanceTransaction item) =>
      accountsById[item.accountId];

  static DateTime effectiveDateOf(FinanceTransaction item) =>
      item.isCardPayment ? item.date : item.dueDate;

  static String dayGroupLabel(DateTime date, {DateTime? now}) {
    final reference = now ?? DateTime.now();
    final today = DateTime(reference.year, reference.month, reference.day);
    final target = DateTime(date.year, date.month, date.day);
    final diff = today.difference(target).inDays;
    if (diff == 0) return 'HOJE';
    if (diff == 1) return 'ONTEM';
    if (diff == -1) return 'AMANHÃ';
    return shortDate(target);
  }
}

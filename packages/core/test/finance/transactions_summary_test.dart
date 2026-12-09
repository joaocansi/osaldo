import 'package:core/core.dart';
import 'package:test/test.dart';

void main() {
  final month = DateTime(2026, 12);
  final now = DateTime(2026, 12, 10, 14, 30);

  final checking = FinanceAccount(
    id: 'acc-1',
    name: 'Conta Principal',
    kind: 'account',
    openingBalance: 1000,
  );
  final savings = FinanceAccount(
    id: 'acc-2',
    name: 'Reserva',
    kind: 'account',
    openingBalance: 500,
  );
  final card = FinanceAccount(
    id: 'card-1',
    name: 'Cartão Black',
    kind: 'card',
    openingBalance: 0,
    limit: 4000,
  );

  final accounts = [checking, savings, card];

  final sample = [
    FinanceTransaction(
      id: 'tx-salary',
      name: 'Salário',
      category: 'Salário',
      amount: 5000,
      date: DateTime(2026, 12, 5),
      dueDate: DateTime(2026, 12, 5),
      type: 'income',
      accountId: 'acc-1',
      status: 'paid',
    ),
    FinanceTransaction(
      id: 'tx-rent',
      name: 'Aluguel',
      category: 'Moradia',
      amount: 1800,
      date: DateTime(2026, 12, 10),
      dueDate: DateTime(2026, 12, 10),
      type: 'expense',
      accountId: 'acc-1',
      status: 'pending',
      seriesId: 'series-rent',
    ),
    FinanceTransaction(
      id: 'tx-card-installment',
      name: 'Notebook',
      category: 'Tecnologia',
      amount: 400,
      date: DateTime(2026, 12, 9),
      dueDate: DateTime(2026, 12, 9),
      type: 'expense',
      accountId: 'card-1',
      status: 'planned',
      installmentCount: 6,
      installmentNumber: 1,
      notes: 'Trabalho remoto',
    ),
    FinanceTransaction(
      id: 'tx-transfer',
      name: 'Aporte Reserva',
      category: 'Transferência',
      amount: 600,
      date: DateTime(2026, 12, 11),
      dueDate: DateTime(2026, 12, 11),
      type: 'transfer',
      accountId: 'acc-1',
      targetAccountId: 'acc-2',
      status: 'paid',
    ),
    // Card payment uses `date` instead of `dueDate`
    FinanceTransaction(
      id: 'tx-card-pay',
      name: 'Pagamento Fatura',
      category: 'Cartão',
      amount: 300,
      date: DateTime(2026, 12, 10),
      dueDate: DateTime(2026, 11, 25),
      type: 'cardPayment',
      accountId: 'acc-1',
      targetAccountId: 'card-1',
      status: 'paid',
    ),
    // Outside selected month
    FinanceTransaction(
      id: 'tx-nov',
      name: 'Antigo',
      category: 'Outros',
      amount: 99,
      date: DateTime(2026, 11, 15),
      dueDate: DateTime(2026, 11, 15),
      type: 'expense',
      accountId: 'acc-1',
      status: 'paid',
    ),
  ];

  group('TransactionsSummary.compute', () {
    test('filters by month, sorts descending, computes totals, and labels day groups', () {
      final summary = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month),
        now: now,
      );

      expect(summary.items.map((e) => e.id).toList(), [
        'tx-transfer',
        'tx-rent',
        'tx-card-pay',
        'tx-card-installment',
        'tx-salary',
      ]);
      expect(summary.totalIncome, 5000.0);
      expect(summary.totalExpense, 2200.0);
      expect(summary.hasCards, isTrue);
      expect(summary.countLabel, '5 lançamentos');
      expect(summary.groups.map((g) => g.label).toList(), [
        'AMANHÃ',
        'HOJE',
        'ONTEM',
        '05/12/2026',
      ]);
    });

    test('applies account (including targetAccountId), cards, fixed, status, and query filters', () {
      final byTargetAccount = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month, accountId: 'acc-2'),
        now: now,
      );
      expect(byTargetAccount.items.map((e) => e.id), ['tx-transfer']);
      expect(byTargetAccount.countLabel, '1 lançamento');

      final onlyCards = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month).toggleOnlyCards(),
        now: now,
      );
      expect(onlyCards.items.map((e) => e.id), ['tx-card-installment']);

      final onlyFixed = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month).toggleOnlyFixed(),
        now: now,
      );
      expect(onlyFixed.items.map((e) => e.id).toList(), [
        'tx-rent',
        'tx-card-installment',
      ]);

      final byNotesQuery = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month, query: 'REMOTO'),
        now: now,
      );
      expect(byNotesQuery.items.map((e) => e.id), ['tx-card-installment']);

      final pendingOnly = TransactionsSummary.compute(
        source: sample,
        accounts: accounts,
        filter: TransactionsFilter(month: month).toggleStatus('pending'),
        now: now,
      );
      expect(pendingOnly.items.map((e) => e.id), ['tx-rent']);
    });

    test(
      'filter toggles and reset keep mutually exclusive account/card rules',
      () {
        var filter = TransactionsFilter(month: month);
        expect(filter.isDefaultPills, isTrue);

        filter = filter.selectAccount('acc-1');
        expect(filter.isDefaultPills, isFalse);

        filter = filter.toggleOnlyCards();
        expect(filter.onlyCards, isTrue);
        expect(filter.accountId, 'all');

        filter = filter.selectAccount('acc-2');
        expect(filter.onlyCards, isFalse);
        expect(filter.accountId, 'acc-2');

        filter = filter.toggleStatus('paid').toggleOnlyFixed().resetPills();
        expect(filter.isDefaultPills, isTrue);
      },
    );
  });
}

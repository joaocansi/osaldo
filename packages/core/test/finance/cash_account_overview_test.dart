import 'package:core/core.dart';
import 'package:test/test.dart';

void main() {
  final month = DateTime(2026, 12);

  final mainAcc = FinanceAccount(
    id: 'acc-1',
    name: 'Itaú Corrente',
    kind: 'account',
    openingBalance: 4000,
  );
  final wallet = FinanceAccount(
    id: 'acc-2',
    name: 'Carteira',
    kind: 'cash',
    openingBalance: 300,
  );

  test('CashAccountsSummary computes income, expense, planned outflow, recurring, and incoming transfers', () {
    final transactions = [
      FinanceTransaction(
        id: 't1',
        name: 'Salário',
        category: 'Renda',
        amount: 5000,
        date: DateTime(2026, 12, 5),
        dueDate: DateTime(2026, 12, 5),
        type: 'income',
        accountId: 'acc-1',
        status: 'paid',
      ),
      FinanceTransaction(
        id: 't2',
        name: 'Aluguel',
        category: 'Moradia',
        amount: 1500,
        date: DateTime(2026, 12, 10),
        dueDate: DateTime(2026, 12, 10),
        type: 'expense',
        accountId: 'acc-1',
        status: 'pending',
        seriesId: 'series-rent',
      ),
      FinanceTransaction(
        id: 't3',
        name: 'Saque para carteira',
        category: 'Transferência',
        amount: 200,
        date: DateTime(2026, 12, 6),
        dueDate: DateTime(2026, 12, 6),
        type: 'transfer',
        accountId: 'acc-1',
        targetAccountId: 'acc-2',
        status: 'paid',
      ),
      FinanceTransaction(
        id: 't4',
        name: 'Mês anterior',
        category: 'Outros',
        amount: 999,
        date: DateTime(2026, 11, 20),
        dueDate: DateTime(2026, 11, 20),
        type: 'expense',
        accountId: 'acc-1',
        status: 'pending',
      ),
    ];

    final summary = CashAccountsSummary.compute(
      cashAccounts: [mainAcc, wallet],
      transactions: transactions,
      month: month,
      balanceFor: (acc) => acc.openingBalance,
    );

    expect(summary.totalBalance, 4300.0);
    expect(summary.totalPlannedOutflow, 1500.0);
    expect(summary.totalProjectedBalance, 2800.0);

    final itau = summary.overviews[0];
    expect(itau.monthIncome, 5000.0);
    expect(itau.monthExpense, 1700.0); // 1500 rent + 200 outgoing transfer
    expect(itau.plannedOutflow, 1500.0);
    expect(itau.projectedBalance, 2500.0);
    expect(itau.recurringCount, 1);
    expect(itau.recurringTotal, 1500.0);
    expect(itau.movementCount, 3);

    final cash = summary.overviews[1];
    expect(cash.monthIncome, 200.0); // incoming transfer
    expect(cash.monthExpense, 0.0);
    expect(cash.projectedBalance, 300.0);
    expect(cash.movementCount, 1);
    expect(itau.pendingCount, 1);
    expect(summary.availableKinds, ['account', 'cash']);
    expect(summary.filteredByKind('cash').single.account.id, 'acc-2');
  });

  test('CashAccountsSummary includes plannedInflow and netMonthDelta for future months', () {
    final futureMonth = DateTime(2027, 1);
    final transactions = [
      FinanceTransaction(
        id: 'f1',
        name: 'Salário Jan',
        category: 'Renda',
        amount: 6000,
        date: DateTime(2027, 1, 5),
        dueDate: DateTime(2027, 1, 5),
        type: 'income',
        accountId: 'acc-1',
        status: 'pending',
        seriesId: 'series-salary',
      ),
      FinanceTransaction(
        id: 'f2',
        name: 'Aluguel Jan',
        category: 'Moradia',
        amount: 1800,
        date: DateTime(2027, 1, 10),
        dueDate: DateTime(2027, 1, 10),
        type: 'expense',
        accountId: 'acc-1',
        status: 'pending',
        seriesId: 'series-rent',
      ),
    ];

    final summary = CashAccountsSummary.compute(
      cashAccounts: [mainAcc],
      transactions: transactions,
      month: futureMonth,
      balanceFor: (acc) => acc.openingBalance,
    );

    expect(summary.totalPlannedInflow, 6000.0);
    expect(summary.totalPlannedOutflow, 1800.0);
    expect(summary.totalPendingInflowCount, 1);
    expect(summary.totalPendingOutflowCount, 1);
    expect(summary.totalNetMonthDelta, 4200.0);
    expect(summary.totalProjectedBalance, 8200.0);

    final itau = summary.overviews.single;
    expect(itau.plannedInflow, 6000.0);
    expect(itau.plannedOutflow, 1800.0);
    expect(itau.pendingInflowCount, 1);
    expect(itau.pendingOutflowCount, 1);
    expect(itau.totalPendingCount, 2);
    expect(itau.netMonthDelta, 4200.0);
    expect(itau.projectedBalance, 8200.0);
  });

  test('canonicalAccountKind maps all account categories cleanly', () {
    expect(canonicalAccountKind('Conta digital'), 'digital');
    expect(canonicalAccountKind('Reserva de emergência'), 'savings');
    expect(canonicalAccountKind('Investimentos'), 'investment');
    expect(canonicalAccountKind('VR'), 'benefit');
    expect(accountKindLabel('savings'), 'Poupança / Reserva');
    expect(accountKindLabel('digital'), 'Conta digital');
  });
}

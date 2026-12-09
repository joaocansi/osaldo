import 'package:core/core.dart';
import 'package:test/test.dart';

void main() {
  final month = DateTime(2026, 12);

  CardInvoiceSummary invoiceFor(FinanceAccount card, int remainingCents) {
    return CardInvoiceSummary(
      card: card,
      period: month,
      closingDate: DateTime(2026, 12, 5),
      dueDate: DateTime(2026, 12, 12),
      trackingStart: DateTime(2026, 1, 1),
      totalCents: remainingCents,
      paidCents: 0,
      status: CardInvoiceStatus.open,
      payments: const [],
    );
  }

  group('DashboardSummary.compute', () {
    test('computes freeToSpend, pending cash expenses, open invoices, and sorted upcoming bills', () {
      final checking = FinanceAccount(
        id: 'acc-1',
        name: 'Nubank Conta',
        kind: 'account',
        openingBalance: 4000,
      );
      final card = FinanceAccount(
        id: 'card-1',
        name: 'Itaú Black',
        kind: 'card',
        openingBalance: 0,
        limit: 5000,
        cardBrand: 'mastercard',
        lastFourDigits: '4321',
      );

      final transactions = [
        FinanceTransaction(
          id: 't-income',
          name: 'Salário',
          category: 'Salário',
          amount: 3000,
          date: DateTime(2026, 12, 5),
          dueDate: DateTime(2026, 12, 5),
          type: 'income',
          accountId: 'acc-1',
          status: 'paid',
        ),
        FinanceTransaction(
          id: 't-rent',
          name: 'Aluguel',
          category: 'Moradia',
          amount: 1200,
          date: DateTime(2026, 12, 1),
          dueDate: DateTime(2026, 12, 15),
          type: 'expense',
          accountId: 'acc-1',
          status: 'pending',
        ),
        FinanceTransaction(
          id: 't-internet',
          name: 'Internet',
          category: 'Contas',
          amount: 150,
          date: DateTime(2026, 12, 1),
          dueDate: DateTime(2026, 12, 10),
          type: 'expense',
          accountId: 'acc-1',
          status: 'planned',
        ),
        // Unpaid card expense should appear in upcomingPending, NOT double-count in pendingCashExpenses
        FinanceTransaction(
          id: 't-card-sub',
          name: 'Streaming',
          category: 'Assinaturas',
          amount: 50,
          date: DateTime(2026, 12, 2),
          dueDate: DateTime(2026, 12, 12),
          type: 'expense',
          accountId: 'card-1',
          status: 'pending',
        ),
        // Transaction from another month must be excluded
        FinanceTransaction(
          id: 't-other-month',
          name: 'Viagem',
          category: 'Lazer',
          amount: 900,
          date: DateTime(2026, 11, 20),
          dueDate: DateTime(2026, 11, 20),
          type: 'expense',
          accountId: 'acc-1',
          status: 'pending',
        ),
      ];

      final summary = DashboardSummary.compute(
        displayName: 'João Cansi',
        month: month,
        transactions: transactions,
        accounts: [checking, card],
        balanceFor: (acc) => acc.id == 'acc-1' ? 5000.0 : 0.0,
        invoiceSummaryFor: (acc, _) => invoiceFor(acc, 80000), // R$ 800,00
        availableFor: (acc) => acc.id == 'card-1' ? 500.0 : 5000.0,
      );

      expect(summary.firstName, 'João');
      expect(summary.monthItems, hasLength(4));
      expect(summary.income, 3000.0);
      expect(summary.expense, 1400.0);
      expect(summary.netMonth, 1600.0);
      expect(summary.isPositiveMonth, isTrue);
      expect(summary.cashBalance, 5000.0);
      expect(summary.openInvoices, 800.0);
      expect(summary.pendingCashExpenses, 1350.0);
      expect(summary.pendingTotal, 2150.0);
      expect(summary.freeToSpend, 5000.0 - 1350.0 - 800.0);

      // Sorted chronologically by dueDate
      expect(summary.upcomingPending.map((t) => t.id).toList(), [
        't-internet',
        't-card-sub',
        't-rent',
      ]);

      // Badge percentage: base = 5000 - 1600 = 3400; 1600 / 3400 * 100 = 47.058...
      expect(summary.balanceBadgeText, '+47,1% este mês');

      // Account snapshots
      expect(summary.accountSnapshots, hasLength(2));
      final cardSnapshot = summary.accountSnapshots[1];
      expect(cardSnapshot.value, 800.0);
      expect(cardSnapshot.available, 500.0);
      expect(cardSnapshot.usedRatio, closeTo(0.9, 0.0001));
      expect(cardSnapshot.showLimitProgress, isTrue);
      expect(cardSnapshot.isLimitCritical, isTrue);
      expect(cardSnapshot.cardMeta, 'Mastercard · •••• 4321');
    });

    test('returns null badge when month has zero income and zero expense', () {
      final summary = DashboardSummary.compute(
        displayName: 'Maria',
        month: month,
        transactions: const [],
        accounts: const [],
        balanceFor: (_) => 0,
        invoiceSummaryFor: (acc, _) => invoiceFor(acc, 0),
        availableFor: (_) => 0,
      );

      expect(summary.balanceBadgeText, isNull);
      expect(summary.freeToSpend, 0);
      expect(summary.upcomingPreview, isEmpty);
    });

    test('falls back to currency delta badge when cash balance is zero', () {
      final summary = DashboardSummary.compute(
        displayName: 'Maria',
        month: month,
        transactions: [
          FinanceTransaction(
            id: 't-1',
            name: 'Mercado',
            category: 'Alimentação',
            amount: 250,
            date: DateTime(2026, 12, 3),
            dueDate: DateTime(2026, 12, 3),
            type: 'expense',
            accountId: 'acc-1',
          ),
        ],
        accounts: const [],
        balanceFor: (_) => 0,
        invoiceSummaryFor: (acc, _) => invoiceFor(acc, 0),
        availableFor: (_) => 0,
      );

      expect(summary.isPositiveMonth, isFalse);
      expect(summary.balanceBadgeText, '-R\$ 250,00 este mês');
    });

    test('formats shortDayMonth in Portuguese', () {
      expect(shortDayMonth(DateTime(2026, 1, 4)), '04 Jan');
      expect(shortDayMonth(DateTime(2026, 12, 25)), '25 Dez');
    });
  });
}

import 'package:core/core.dart';
import 'package:test/test.dart';

void main() {
  final month = DateTime(2026, 12);

  final blackCard = FinanceAccount(
    id: 'card-1',
    name: 'Itaú Black',
    kind: 'card',
    openingBalance: 0,
    limit: 10000,
    closingDay: 4,
    dueDay: 12,
  );
  final nubankCard = FinanceAccount(
    id: 'card-2',
    name: 'Nubank',
    kind: 'card',
    openingBalance: 0,
    limit: 5000,
    closingDay: 15,
    dueDay: 22,
  );

  CardInvoiceSummary makeInvoice(
    FinanceAccount card, {
    required int totalCents,
    required CardInvoiceStatus status,
  }) => CardInvoiceSummary(
    card: card,
    period: month,
    closingDate: DateTime(2026, 12, card.closingDay),
    dueDate: DateTime(2026, 12, card.dueDay),
    trackingStart: DateTime(2026, 1, 1),
    totalCents: totalCents,
    paidCents: 0,
    status: status,
    payments: const [],
  );

  test('CreditCardsSummary splits current invoice vs future installments and detects dueSoon & bestDay', () {
    final summary = CreditCardsSummary.compute(
      cards: [blackCard, nubankCard],
      transactions: [
        FinanceTransaction(
          id: 'c1',
          name: 'Notebook',
          category: 'Eletrônicos',
          amount: 2000,
          date: DateTime(2026, 12, 2),
          dueDate: DateTime(2026, 12, 12),
          type: 'expense',
          accountId: 'card-1',
          status: 'pending',
        ),
      ],
      month: month,
      today: DateTime(2026, 12, 10),
      invoiceSummaryFor: (card, _) => card.id == 'card-1'
          ? makeInvoice(
              card,
              totalCents: 200000,
              status: CardInvoiceStatus.closed,
            )
          : makeInvoice(card, totalCents: 0, status: CardInvoiceStatus.open),
      // card-1 has R$ 5000 used total (R$ 2000 current + R$ 3000 future)
      availableFor: (card) => card.id == 'card-1' ? 5000 : 5000,
    );

    expect(summary.totalOpenInvoices, 2000);
    expect(summary.totalCommitted, 5000);
    expect(summary.totalAvailableLimit, 10000);
    expect(summary.totalLimit, 15000);

    final black = summary.overviews.first;
    expect(black.currentInvoiceRatio, closeTo(0.20, 0.001));
    expect(black.futureInstallmentsRatio, closeTo(0.30, 0.001));
    expect(black.usedPercent, 50);
    expect(black.canPay, isTrue);
    expect(black.urgencyLevel, CardUrgencyLevel.dueSoon);
    expect(black.urgencyLabel, 'Vence em 2 dias');

    // Test best-day detection on day 16 right after closingDay 15
    final bestDaySummary = CreditCardsSummary.compute(
      cards: [nubankCard],
      transactions: const [],
      month: month,
      today: DateTime(2026, 12, 16),
      invoiceSummaryFor: (card, _) =>
          makeInvoice(card, totalCents: 0, status: CardInvoiceStatus.open),
      availableFor: (_) => 5000,
    );
    expect(
      bestDaySummary.overviews.single.urgencyLevel,
      CardUrgencyLevel.bestDay,
    );
    expect(bestDaySummary.overviews.single.urgencyLabel, 'Melhor dia');
  });
}

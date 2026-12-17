import '../../utils/finance_formatters.dart';
import '../domain/entities/card_invoice.dart';
import '../domain/entities/finance_account.dart';
import '../domain/entities/finance_transaction.dart';

enum CardUrgencyLevel { none, bestDay, dueSoon, overdue }

/// Precomputed glanceable metrics for a single credit card, including two-tone
/// limit breakdown (current invoice vs. future installments) and smart due/best
/// purchase day cues.
class CreditCardOverview {
  const CreditCardOverview({
    required this.card,
    required this.invoice,
    required this.availableLimit,
    required this.usedTotal,
    required this.currentInvoiceRatio,
    required this.futureInstallmentsRatio,
    required this.usedPercent,
    required this.chargeCount,
    required this.urgencyLevel,
    this.urgencyLabel,
  });

  final FinanceAccount card;
  final CardInvoiceSummary invoice;
  final double availableLimit;
  final double usedTotal;

  /// Portion of total card limit occupied by the active month's open invoice.
  final double currentInvoiceRatio;

  /// Portion of total card limit occupied by future installments/other cycles.
  final double futureInstallmentsRatio;
  final int usedPercent;
  final int chargeCount;
  final CardUrgencyLevel urgencyLevel;
  final String? urgencyLabel;

  bool get canPay => invoice.canPay;
  double get totalUsedRatio =>
      (currentInvoiceRatio + futureInstallmentsRatio).clamp(0.0, 1.0);
}

/// Consolidated summary across all credit cards for a given month.
class CreditCardsSummary {
  const CreditCardsSummary({
    required this.overviews,
    required this.totalOpenInvoices,
    required this.totalCommitted,
    required this.totalAvailableLimit,
    required this.totalLimit,
  });

  factory CreditCardsSummary.compute({
    required List<FinanceAccount> cards,
    required List<FinanceTransaction> transactions,
    required DateTime month,
    required CardInvoiceSummary Function(FinanceAccount, DateTime)
    invoiceSummaryFor,
    required double Function(FinanceAccount) availableFor,
    DateTime? today,
  }) {
    final now = today ?? DateTime.now();
    final todayDate = DateTime(now.year, now.month, now.day);
    var totalOpenInvoices = 0.0;
    var totalCommitted = 0.0;
    var totalAvailableLimit = 0.0;
    var totalLimit = 0.0;
    final overviews = <CreditCardOverview>[];

    for (final card in cards) {
      final invoice = invoiceSummaryFor(card, month);
      final available = availableFor(card).clamp(0.0, double.infinity);
      final limit = card.limit > 0 ? card.limit : 0.0;
      final usedTotal = limit > 0
          ? (limit - available).clamp(0.0, limit)
          : invoice.remaining;

      final currentPortion = invoice.remaining.clamp(0.0, usedTotal);
      final futurePortion = (usedTotal - currentPortion).clamp(0.0, usedTotal);

      final currentRatio = limit > 0
          ? (currentPortion / limit).clamp(0.0, 1.0)
          : 0.0;
      final futureRatio = limit > 0
          ? (futurePortion / limit).clamp(0.0, 1.0 - currentRatio)
          : 0.0;
      final usedPercent = limit > 0
          ? ((usedTotal / limit) * 100).round().clamp(0, 100)
          : 0;

      final chargeCount = transactions
          .where(
            (t) =>
                t.accountId == card.id &&
                t.isExpense &&
                sameMonth(t.dueDate, month),
          )
          .length;

      final (urgencyLevel, urgencyLabel) = _resolveUrgency(
        card: card,
        invoice: invoice,
        today: todayDate,
      );

      totalOpenInvoices += invoice.remaining;
      totalCommitted += usedTotal;
      totalAvailableLimit += available;
      totalLimit += limit;

      overviews.add(
        CreditCardOverview(
          card: card,
          invoice: invoice,
          availableLimit: available,
          usedTotal: usedTotal,
          currentInvoiceRatio: currentRatio,
          futureInstallmentsRatio: futureRatio,
          usedPercent: usedPercent,
          chargeCount: chargeCount,
          urgencyLevel: urgencyLevel,
          urgencyLabel: urgencyLabel,
        ),
      );
    }

    return CreditCardsSummary(
      overviews: overviews,
      totalOpenInvoices: totalOpenInvoices,
      totalCommitted: totalCommitted,
      totalAvailableLimit: totalAvailableLimit,
      totalLimit: totalLimit,
    );
  }

  final List<CreditCardOverview> overviews;
  final double totalOpenInvoices;
  final double totalCommitted;
  final double totalAvailableLimit;
  final double totalLimit;

  double get overallUsageRatio =>
      totalLimit > 0 ? (totalCommitted / totalLimit).clamp(0.0, 1.0) : 0.0;

  static (CardUrgencyLevel, String?) _resolveUrgency({
    required FinanceAccount card,
    required CardInvoiceSummary invoice,
    required DateTime today,
  }) {
    if (invoice.status == CardInvoiceStatus.overdue) {
      return (CardUrgencyLevel.overdue, 'Vencida');
    }
    if (invoice.remaining > 0.009) {
      final dueDate = DateTime(
        invoice.dueDate.year,
        invoice.dueDate.month,
        invoice.dueDate.day,
      );
      final daysUntilDue = dueDate.difference(today).inDays;
      if (daysUntilDue == 0) {
        return (CardUrgencyLevel.dueSoon, 'Vence hoje');
      }
      if (daysUntilDue > 0 && daysUntilDue <= 5) {
        return (
          CardUrgencyLevel.dueSoon,
          daysUntilDue == 1 ? 'Vence amanhã' : 'Vence em $daysUntilDue dias',
        );
      }
    }
    if (invoice.status == CardInvoiceStatus.open &&
        sameMonth(today, invoice.dueDate)) {
      final daysAfterClosing = today.day - card.closingDay;
      if (daysAfterClosing >= 0 && daysAfterClosing <= 4) {
        return (CardUrgencyLevel.bestDay, 'Melhor dia');
      }
    }
    return (CardUrgencyLevel.none, null);
  }
}

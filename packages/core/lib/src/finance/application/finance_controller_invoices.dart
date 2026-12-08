part of 'finance_controller.dart';

extension FinanceControllerInvoices on FinanceController {
  double accountBalance(FinanceAccount account) =>
      accountBalanceCents(account) / 100;

  int accountBalanceCents(FinanceAccount account) {
    if (account.isCard) {
      return -invoiceSummary(account, _selectedMonth).remainingCents;
    }
    var balance = FinanceController._toCents(account.openingBalance);
    for (final transaction in _transactions.where(
      (item) => item.status == 'paid',
    )) {
      final amount = FinanceController._toCents(transaction.amount);
      if (transaction.accountId == account.id) {
        if (transaction.isIncome) balance += amount;
        if (transaction.isExpense ||
            transaction.isTransfer ||
            transaction.isCardPayment) {
          balance -= amount;
        }
      }
      if (transaction.isTransfer && transaction.targetAccountId == account.id) {
        balance += amount;
      }
    }
    return balance;
  }

  DateTime invoiceTrackingStartFor(FinanceAccount card) =>
      _invoiceTrackingStarts[card.id] ?? monthStart(_clock());

  CardInvoiceSummary invoiceSummary(FinanceAccount card, DateTime month) {
    if (!card.isCard) {
      throw ArgumentError.value(
        card.id,
        'card',
        'A conta precisa ser um cart\u00e3o.',
      );
    }
    final period = monthStart(month);
    final trackingStart = invoiceTrackingStartFor(card);
    final visibleTransactions = transactionsForRange(
      period,
      DateTime(period.year, period.month + 1, 0),
    );
    final purchases = visibleTransactions.where(
      (transaction) =>
          transaction.accountId == card.id &&
          transaction.isExpense &&
          sameMonth(transaction.dueDate, period),
    );
    final payments =
        visibleTransactions
            .where(
              (transaction) =>
                  transaction.isCardPayment &&
                  transaction.targetAccountId == card.id &&
                  sameMonth(transaction.dueDate, period),
            )
            .toList()
          ..sort((a, b) => b.date.compareTo(a.date));
    final totalCents = purchases.fold<int>(
      0,
      (total, transaction) =>
          total + FinanceController._toCents(transaction.amount),
    );
    final paidCents = payments.fold<int>(
      0,
      (total, transaction) =>
          total + FinanceController._toCents(transaction.amount),
    );
    final closingDate = cardInvoiceClosingDate(card, period);
    final dueDate = cardInvoiceDueDate(card, period);
    final status = _invoiceStatus(
      period: period,
      trackingStart: trackingStart,
      closingDate: closingDate,
      dueDate: dueDate,
      totalCents: totalCents,
      paidCents: paidCents,
    );
    return CardInvoiceSummary(
      card: card,
      period: period,
      closingDate: closingDate,
      dueDate: dueDate,
      trackingStart: trackingStart,
      totalCents: totalCents,
      paidCents: paidCents,
      status: status,
      payments: List.unmodifiable(payments),
    );
  }

  double invoiceTotal(FinanceAccount account, DateTime month) =>
      account.isCard ? invoiceSummary(account, month).remaining : 0;

  double invoiceGrossTotal(FinanceAccount account, DateTime month) =>
      account.isCard ? invoiceSummary(account, month).total : 0;

  double cardAvailableLimit(FinanceAccount card) {
    if (!card.isCard) return accountBalance(card);
    final trackingStart = invoiceTrackingStartFor(card);
    final visibleTransactions = transactions;
    final purchases = visibleTransactions
        .where(
          (item) =>
              item.accountId == card.id &&
              item.isExpense &&
              !item.isProjection &&
              !FinanceController._isMonthBefore(item.dueDate, trackingStart),
        )
        .fold<int>(
          0,
          (sum, item) => sum + FinanceController._toCents(item.amount),
        );
    final payments = visibleTransactions
        .where(
          (item) =>
              item.isCardPayment &&
              item.targetAccountId == card.id &&
              !FinanceController._isMonthBefore(item.dueDate, trackingStart),
        )
        .fold<int>(
          0,
          (sum, item) => sum + FinanceController._toCents(item.amount),
        );
    final used = (purchases - payments).clamp(0, purchases);
    return (FinanceController._toCents(card.limit) - used) / 100;
  }

  InvoicePaymentValidation validateInvoicePayment(
    InvoicePaymentDraft draft, {
    FinanceTransaction? editing,
  }) {
    final card = _accounts
        .where((account) => account.id == draft.cardId && account.isCard)
        .firstOrNull;
    if (card == null) {
      return const InvoicePaymentValidation(
        generalError: 'O cart\u00e3o informado n\u00e3o existe.',
      );
    }
    if (editing != null &&
        (!editing.isCardPayment ||
            editing.targetAccountId != card.id ||
            !sameMonth(editing.dueDate, draft.invoicePeriod))) {
      return const InvoicePaymentValidation(
        generalError: 'O pagamento n\u00e3o pertence a esta fatura.',
      );
    }
    final summary = invoiceSummary(card, draft.invoicePeriod);
    if (!summary.isTracked) {
      return const InvoicePaymentValidation(
        generalError:
            'Esta fatura faz parte do hist\u00f3rico n\u00e3o rastreado.',
      );
    }

    final source = _accounts
        .where(
          (account) =>
              account.id == draft.sourceAccountId &&
              !account.isCard &&
              !account.archived,
        )
        .firstOrNull;
    final sourceError = source == null
        ? 'Selecione uma conta ou carteira v\u00e1lida.'
        : null;
    String? amountError;
    if (draft.amountCents <= 0) {
      amountError = 'Informe um valor maior que zero.';
    } else {
      final editableAmount = editing == null
          ? 0
          : FinanceController._toCents(editing.amount);
      final maximum = summary.remainingCents + editableAmount;
      if (draft.amountCents > maximum) {
        amountError = 'O valor n\u00e3o pode ultrapassar o restante da fatura.';
      }
    }
    final today = FinanceController._dateOnly(_clock());
    final paymentDate = FinanceController._dateOnly(draft.paymentDate);
    final dateError = paymentDate.isAfter(today)
        ? 'A data do pagamento n\u00e3o pode estar no futuro.'
        : null;
    var sourceBalance = source == null ? 0 : accountBalanceCents(source);
    if (source != null && editing?.accountId == source.id) {
      sourceBalance += FinanceController._toCents(editing!.amount);
    }
    return InvoicePaymentValidation(
      sourceError: sourceError,
      amountError: amountError,
      dateError: dateError,
      sourceBalanceCents: sourceBalance,
      resultingBalanceCents: sourceBalance - draft.amountCents,
    );
  }

  Future<FinanceTransaction> saveInvoicePayment(
    InvoicePaymentDraft draft, {
    FinanceTransaction? editing,
    bool negativeBalanceConfirmed = false,
  }) async {
    final validation = validateInvoicePayment(draft, editing: editing);
    if (!validation.isValid) throw _validationException(validation);
    if (validation.requiresNegativeBalanceConfirmation &&
        !negativeBalanceConfirmed) {
      throw const InvoicePaymentException(
        InvoicePaymentFailure.negativeBalanceNotConfirmed,
        'Confirme o saldo negativo antes de continuar.',
      );
    }
    final card = _accounts.firstWhere((account) => account.id == draft.cardId);
    final payment = FinanceTransaction(
      id: editing?.id ?? _uuid.v4(),
      name: 'Pagamento de fatura - ${card.name}',
      category: 'Pagamento de fatura',
      amount: draft.amountCents / 100,
      date: FinanceController._dateOnly(draft.paymentDate),
      dueDate: cardInvoiceDueDate(card, monthStart(draft.invoicePeriod)),
      type: 'cardPayment',
      accountId: draft.sourceAccountId,
      targetAccountId: card.id,
      status: 'paid',
      notes: draft.notes.trim(),
    );
    final next = List<FinanceTransaction>.of(_transactions);
    if (editing == null) {
      next.add(payment);
    } else {
      final index = next.indexWhere((item) => item.id == editing.id);
      if (index < 0) {
        throw const InvoicePaymentException(
          InvoicePaymentFailure.invalidPayment,
          'O pagamento n\u00e3o foi encontrado.',
        );
      }
      next[index] = payment;
    }
    _assertNoInvoiceOverpayment(next);
    next.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    _transactions = next;
    notifyListeners();
    await _repository.saveTransactions(_transactions);
    return payment;
  }

  Future<void> deleteInvoicePayment(FinanceTransaction payment) async {
    if (!payment.isCardPayment) {
      throw const InvoicePaymentException(
        InvoicePaymentFailure.invalidPayment,
        'O lan\u00e7amento informado n\u00e3o \u00e9 um pagamento de fatura.',
      );
    }
    _transactions.removeWhere((item) => item.id == payment.id);
    notifyListeners();
    await _repository.saveTransactions(_transactions);
  }

  CardInvoiceStatus _invoiceStatus({
    required DateTime period,
    required DateTime trackingStart,
    required DateTime closingDate,
    required DateTime dueDate,
    required int totalCents,
    required int paidCents,
  }) {
    if (FinanceController._isMonthBefore(period, trackingStart)) {
      return CardInvoiceStatus.untracked;
    }
    if (totalCents > 0 && paidCents >= totalCents) {
      return CardInvoiceStatus.paid;
    }
    final today = FinanceController._dateOnly(_clock());
    if (totalCents > paidCents && dueDate.isBefore(today)) {
      return CardInvoiceStatus.overdue;
    }
    if (paidCents > 0) return CardInvoiceStatus.partiallyPaid;
    if (!today.isBefore(closingDate)) return CardInvoiceStatus.closed;
    return CardInvoiceStatus.open;
  }

  void _assertNoInvoiceOverpayment(List<FinanceTransaction> transactions) {
    final totals = <String, int>{};
    final payments = <String, int>{};
    for (final item in transactions) {
      if (item.isExpense) {
        final account = _accounts
            .where((candidate) => candidate.id == item.accountId)
            .firstOrNull;
        if (account == null || !account.isCard) continue;
        final period = monthStart(item.dueDate);
        if (FinanceController._isMonthBefore(
          period,
          invoiceTrackingStartFor(account),
        )) {
          continue;
        }
        final key = '${account.id}:${FinanceController._monthKey(period)}';
        totals[key] =
            (totals[key] ?? 0) + FinanceController._toCents(item.amount);
      } else if (item.isCardPayment && item.targetAccountId != null) {
        final card = _accounts
            .where((candidate) => candidate.id == item.targetAccountId)
            .firstOrNull;
        if (card == null || !card.isCard) continue;
        final period = monthStart(item.dueDate);
        if (FinanceController._isMonthBefore(
          period,
          invoiceTrackingStartFor(card),
        )) {
          continue;
        }
        final key = '${card.id}:${FinanceController._monthKey(period)}';
        payments[key] =
            (payments[key] ?? 0) + FinanceController._toCents(item.amount);
      }
    }
    for (final entry in payments.entries) {
      if (entry.value <= (totals[entry.key] ?? 0)) continue;
      throw const InvoicePaymentException(
        InvoicePaymentFailure.purchaseWouldOverpay,
        'A altera\u00e7\u00e3o deixaria uma fatura com pagamento excedente. '
        'Ajuste o pagamento da fatura primeiro.',
      );
    }
  }

  InvoicePaymentException _validationException(
    InvoicePaymentValidation validation,
  ) {
    if (validation.sourceError != null) {
      return InvoicePaymentException(
        InvoicePaymentFailure.invalidSource,
        validation.sourceError!,
      );
    }
    if (validation.amountError != null) {
      final exceeds = validation.amountError!.contains('ultrapassar');
      return InvoicePaymentException(
        exceeds
            ? InvoicePaymentFailure.exceedsRemaining
            : InvoicePaymentFailure.invalidAmount,
        validation.amountError!,
      );
    }
    if (validation.dateError != null) {
      return InvoicePaymentException(
        InvoicePaymentFailure.futureDate,
        validation.dateError!,
      );
    }
    final message = validation.generalError ?? 'Pagamento inv\u00e1lido.';
    return InvoicePaymentException(
      message.contains('Hist')
          ? InvoicePaymentFailure.untrackedInvoice
          : InvoicePaymentFailure.invalidCard,
      message,
    );
  }
}

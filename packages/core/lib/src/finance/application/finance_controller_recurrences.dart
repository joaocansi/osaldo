part of 'finance_controller.dart';

extension FinanceControllerRecurrences on FinanceController {
  List<CashFlowProjection> cashFlowProjection(
    DateTime fromMonth, {
    int months = 3,
    FinanceAccount? account,
  }) {
    if (months <= 0) return const [];
    final target = addMonths(monthStart(fromMonth), months - 1);
    final through = DateTime(target.year, target.month + 1, 0);
    final dates = <DateTime>[
      ..._transactions
          .where((item) => account == null || item.accountId == account.id)
          .map((item) => item.dueDate),
      ..._recurrences
          .where(
            (item) => account == null || item.template.accountId == account.id,
          )
          .map((item) => item.template.dueDate),
    ];
    final from = dates.isEmpty
        ? monthStart(fromMonth)
        : dates.reduce((left, right) => left.isBefore(right) ? left : right);
    return const FinancialPlanningService().cashFlowProjection(
      accounts: account == null ? _accounts : [account],
      transactions: transactionsForRange(
        from,
        through,
      ).where((item) => account == null || item.accountId == account.id),
      fromMonth: fromMonth,
      months: months,
    );
  }

  List<FinanceTransaction> transactionsForRange(
    DateTime from,
    DateTime through,
  ) {
    final result = _transactions
        .where(
          (item) =>
              !item.dueDate.isBefore(from) && !item.dueDate.isAfter(through),
        )
        .toList();
    for (final rule in _recurrences) {
      result.addAll(
        FinanceController._recurrenceService.projectDueBetween(
          rule,
          from: from,
          through: through,
          persisted: _transactions,
        ),
      );
    }
    result.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    return List.unmodifiable(result);
  }

  List<FinanceTransaction> transactionsForMonth(DateTime month) {
    final start = monthStart(month);
    final result = transactionsForRange(
      start,
      DateTime(start.year, start.month + 1, 0),
    ).where((item) => !item.isCardPayment).toList();
    result.addAll(
      _transactions.where(
        (item) => item.isCardPayment && sameMonth(item.date, start),
      ),
    );
    result.sort((a, b) {
      final left = a.isCardPayment ? a.date : a.dueDate;
      final right = b.isCardPayment ? b.date : b.dueDate;
      return right.compareTo(left);
    });
    return List.unmodifiable(result);
  }

  List<FinanceTransaction> _transactionsWithProjections() {
    if (_recurrences.isEmpty) {
      return List<FinanceTransaction>.of(_transactions);
    }
    final nowMonth = monthStart(_clock());
    final windows = <({DateTime from, DateTime through})>[
      (
        from: addMonths(nowMonth, -12),
        through: DateTime(
          addMonths(nowMonth, 24).year,
          addMonths(nowMonth, 24).month + 1,
          0,
        ),
      ),
      (
        from: addMonths(_selectedMonth, -6),
        through: DateTime(
          addMonths(_selectedMonth, 12).year,
          addMonths(_selectedMonth, 12).month + 1,
          0,
        ),
      ),
    ];
    final result = List<FinanceTransaction>.of(_transactions);
    final ids = result.map((item) => item.id).toSet();
    for (final rule in _recurrences) {
      for (final window in windows) {
        for (final projection in FinanceController._recurrenceService.project(
          rule,
          from: window.from,
          through: window.through,
          persisted: _transactions,
        )) {
          if (ids.add(projection.id)) result.add(projection);
        }
      }
    }
    result.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    return result;
  }

  Future<void> _createRecurrence(FinanceTransaction first) async {
    final repository = _recurrenceRepository!;
    final ruleId = first.seriesId ?? _uuid.v4();
    final rule = FinanceRecurrence(
      id: ruleId,
      template: _recurrenceTemplate(first, ruleId),
      frequency: first.recurrence,
      startsOn: FinanceController._dateOnly(first.date),
    );
    _recurrences.removeWhere((item) => item.id == ruleId);
    _recurrences.add(rule);
    await repository.saveRecurrences(_recurrences);

    final materialized = _materializeDueOccurrences([rule], _transactions);
    if (materialized.length != _transactions.length) {
      _transactions = materialized;
      await _repository.saveTransactions(_transactions);
    }
    notifyListeners();
  }

  Future<void> _saveRecurringTransaction(
    FinanceTransaction replacement, {
    required FinanceTransaction editing,
    required bool applyToFuture,
  }) async {
    final repository = _recurrenceRepository!;
    final ruleIndex = _recurrences.indexWhere(
      (rule) => rule.id == editing.seriesId,
    );
    if (ruleIndex < 0) {
      final normalized = replacement.copyWith(projected: false);
      final index = _transactions.indexWhere((item) => item.id == editing.id);
      if (index < 0) {
        _transactions.add(normalized);
      } else {
        _transactions[index] = normalized;
      }
      _transactions.sort((a, b) => b.dueDate.compareTo(a.dueDate));
      await _repository.saveTransactions(_transactions);
      notifyListeners();
      return;
    }

    if (applyToFuture) {
      final rule = _recurrences[ruleIndex];
      final updatedRule = rule.copyWith(
        template: _recurrenceTemplate(replacement, rule.id),
        startsOn: FinanceController._dateOnly(replacement.date),
        clearEndsOn: true,
      );
      _recurrences[ruleIndex] = updatedRule;
      _transactions = _transactions.map((item) {
        if (item.seriesId != rule.id || item.date.isBefore(editing.date)) {
          return item;
        }
        return item.copyWith(
          name: replacement.name,
          category: replacement.category,
          amount: replacement.amount,
          type: replacement.type,
          accountId: replacement.accountId,
          targetAccountId: replacement.targetAccountId,
          clearTargetAccountId: replacement.targetAccountId == null,
          status: replacement.status,
          notes: replacement.notes,
          projected: false,
        );
      }).toList();
      await repository.saveRecurrences(_recurrences);
    } else {
      final normalized = replacement.copyWith(projected: false);
      final index = _transactions.indexWhere((item) => item.id == editing.id);
      if (index < 0) {
        _transactions.add(normalized);
      } else {
        _transactions[index] = normalized;
      }
    }
    _transactions.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    _assertNoInvoiceOverpayment(_transactions);
    await _repository.saveTransactions(_transactions);
    notifyListeners();
  }

  Future<void> _deleteRecurringTransaction(
    FinanceTransaction transaction, {
    required bool futureGroup,
  }) async {
    final repository = _recurrenceRepository!;
    final index = _recurrences.indexWhere(
      (rule) => rule.id == transaction.seriesId,
    );
    if (index < 0) return;
    final rule = _recurrences[index];
    if (futureGroup) {
      if (!transaction.date.isAfter(rule.startsOn)) {
        _recurrences.removeAt(index);
      } else {
        _recurrences[index] = rule.copyWith(
          endsOn: transaction.date.subtract(const Duration(days: 1)),
        );
      }
      _transactions.removeWhere(
        (item) =>
            item.seriesId == rule.id && !item.date.isBefore(transaction.date),
      );
    } else {
      final excluded = Set<String>.of(rule.excludedOccurrenceKeys)
        ..add(FinanceRecurrence.occurrenceKey(transaction.date));
      _recurrences[index] = rule.copyWith(excludedOccurrenceKeys: excluded);
      _transactions.removeWhere(
        (item) =>
            item.id == transaction.id ||
            (item.seriesId == rule.id &&
                sameMonth(item.date, transaction.date) &&
                item.date.day == transaction.date.day),
      );
    }
    _assertNoInvoiceOverpayment(_transactions);
    await repository.saveRecurrences(_recurrences);
    await _repository.saveTransactions(_transactions);
    notifyListeners();
  }

  ({
    List<FinanceTransaction> transactions,
    List<FinanceRecurrence> recurrences,
    bool changed,
  })
  _migrateLegacyRecurrences(
    List<FinanceTransaction> transactions,
    List<FinanceRecurrence> recurrences,
  ) {
    final nextTransactions = List<FinanceTransaction>.of(transactions);
    final nextRecurrences = List<FinanceRecurrence>.of(recurrences);
    final existingRuleIds = nextRecurrences.map((item) => item.id).toSet();
    final groups = <String, List<FinanceTransaction>>{};
    for (final item in transactions.where(
      (item) => item.seriesId != null && item.recurrence != 'none',
    )) {
      groups.putIfAbsent(item.seriesId!, () => []).add(item);
    }
    var changed = false;
    for (final entry in groups.entries) {
      if (existingRuleIds.contains(entry.key)) continue;
      final occurrences = entry.value..sort((a, b) => a.date.compareTo(b.date));
      final anchor = occurrences.first;
      final latest = occurrences.lastWhere(
        (item) => !item.date.isAfter(_clock()),
        orElse: () => anchor,
      );
      nextRecurrences.add(
        FinanceRecurrence(
          id: entry.key,
          template: _recurrenceTemplate(
            FinanceTransaction(
              id: anchor.id,
              name: latest.name,
              category: latest.category,
              amount: latest.amount,
              date: anchor.date,
              dueDate: anchor.dueDate,
              type: latest.type,
              accountId: latest.accountId,
              targetAccountId: latest.targetAccountId,
              status: anchor.status,
              notes: latest.notes,
              recurrence: anchor.recurrence,
              seriesId: entry.key,
            ),
            entry.key,
          ),
          frequency: anchor.recurrence,
          startsOn: FinanceController._dateOnly(anchor.date),
        ),
      );
      nextTransactions.removeWhere(
        (item) =>
            item.seriesId == entry.key &&
            item.status == 'planned' &&
            item.date.isAfter(FinanceController._dateOnly(_clock())),
      );
      changed = true;
    }
    return (
      transactions: nextTransactions,
      recurrences: nextRecurrences,
      changed: changed,
    );
  }

  List<FinanceTransaction> _materializeDueOccurrences(
    Iterable<FinanceRecurrence> recurrences,
    List<FinanceTransaction> persisted,
  ) {
    final result = List<FinanceTransaction>.of(persisted);
    final today = FinanceController._dateOnly(_clock());
    for (final rule in recurrences) {
      final due = FinanceController._recurrenceService.project(
        rule,
        from: rule.startsOn,
        through: today,
        persisted: result,
      );
      for (final occurrence in due) {
        final first = occurrence.date == rule.startsOn;
        result.add(
          occurrence.copyWith(
            status: first ? rule.template.status : 'pending',
            projected: false,
          ),
        );
      }
    }
    result.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    return result;
  }

  FinanceTransaction _recurrenceTemplate(
    FinanceTransaction source,
    String ruleId,
  ) => FinanceTransaction(
    id: '$ruleId-template',
    name: source.name,
    category: source.category,
    amount: source.amount,
    date: FinanceController._dateOnly(source.date),
    dueDate: FinanceController._dateOnly(source.dueDate),
    type: source.type,
    accountId: source.accountId,
    targetAccountId: source.targetAccountId,
    status: source.status,
    notes: source.notes,
    recurrence: source.recurrence,
    seriesId: ruleId,
  );
}

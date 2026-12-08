part of 'finance_tool_registry.dart';

extension _FinanceToolQueries on FinanceToolRegistry {
  Map<String, dynamic> _accountsPayload(Map<String, dynamic> args) {
    final search = normalizeFinanceText(args['search'] as String? ?? '');
    final accounts = _finance.accounts
        .where((account) => !account.archived)
        .where((account) => normalizeFinanceText(account.name).contains(search))
        .toList();
    final (offset, limit) = _page(args);
    return {
      'accounts': [
        for (final account in accounts.skip(offset).take(limit))
          {
            'account_id': account.id,
            'name': _short(account.name),
            'kind': account.kind,
            if (account.isCard) ...{
              'closing_day': account.closingDay,
              'due_day': account.dueDay,
              'limit_cents': (account.limit * 100).round(),
            },
          },
      ],
      ..._pagination(accounts.length, offset, limit),
    };
  }

  ToolExecution _getInvoices(Map<String, dynamic> args, DateTime month) {
    final reference = args['account_ref'] as String?;
    final selected = reference == null
        ? null
        : _resolveAccount(reference, field: 'account_ref');
    if (selected != null && !selected.isCard) {
      throw const ToolInputException(
        'not_a_card',
        'Selecione um cartão de crédito.',
      );
    }
    final cards = _finance.accounts
        .where(
          (a) =>
              a.isCard &&
              !a.archived &&
              (selected == null || a.id == selected.id),
        )
        .toList();
    final (offset, limit) = _page(args);
    final includeEvolution =
        args['visualize'] == true || args.containsKey('months');
    final periodCount = includeEvolution
        ? _integer(args, 'months', min: 1, max: 12, fallback: 6)
        : 1;
    final evolution = <Map<String, dynamic>>[];
    if (includeEvolution) {
      for (var index = 0; index < periodCount; index++) {
        final period = DateTime(month.year, month.month + index);
        var totalCents = 0;
        var paidCents = 0;
        for (final card in cards) {
          final invoice = _finance.invoiceSummary(card, period);
          totalCents += invoice.totalCents;
          paidCents += invoice.paidCents;
        }
        evolution.add({
          'month': FinancialPlanningService.monthKey(period),
          'total_cents': totalCents,
          'paid_cents': paidCents,
          'remaining_cents': (totalCents - paidCents).clamp(0, totalCents),
        });
      }
    }
    return ToolExecution(
      jsonEncode({
        'month': FinancialPlanningService.monthKey(month),
        if (selected != null) 'account_name': _short(selected.name),
        'invoices': [
          for (final card in cards.skip(offset).take(limit))
            _invoicePayload(card, month),
        ],
        if (includeEvolution) 'evolution': evolution,
        ..._pagination(cards.length, offset, limit),
      }),
    );
  }

  ToolExecution _compareMonths(Map<String, dynamic> args, DateTime month) {
    final count = _integer(
      args,
      'months',
      min: 1,
      max: 12,
      fallback: args['visualize'] == true ? 6 : 3,
    );
    final selected = _optionalAccount(args['account_ref']);
    final throughMonth = DateTime(month.year, month.month + count - 1);
    final transactions = _finance
        .transactionsForRange(
          monthStart(month),
          DateTime(throughMonth.year, throughMonth.month + 1, 0),
        )
        .where((item) => selected == null || item.accountId == selected.id)
        .toList();
    return ToolExecution(
      jsonEncode({
        if (selected != null) 'account_name': _short(selected.name),
        'months': [
          for (var index = 0; index < count; index++)
            FinanceToolRegistry._planning.monthSummary(
              transactions,
              DateTime(month.year, month.month + index),
            ),
        ],
      }),
    );
  }

  ToolExecution _cashFlow(Map<String, dynamic> args, DateTime month) {
    final count = _integer(args, 'months', min: 1, max: 12, fallback: 6);
    final selected = _optionalAccount(args['account_ref']);
    if (selected?.isCard == true) {
      throw const ToolInputException(
        'not_a_cash_account',
        'Evolução do caixa aceita contas e carteiras. Para cartões, use invoices.',
      );
    }
    final projection = _finance.cashFlowProjection(
      month,
      months: count,
      account: selected,
    );
    return ToolExecution(
      jsonEncode({
        if (selected != null) 'account_name': _short(selected.name),
        'basis': 'opening balance plus registered income and expenses by due date; excludes transfers and card payments',
        'months': [
          for (final item in projection)
            {
              'month': FinancialPlanningService.monthKey(item.month),
              'income_cents': item.incomeCents,
              'expense_cents': item.expenseCents,
              'ending_balance_cents': item.endingBalanceCents,
            },
        ],
      }),
    );
  }

  Map<String, dynamic> _invoicePayload(FinanceAccount card, DateTime month) {
    final invoice = _finance.invoiceSummary(card, month);
    return {
      'name': _short(card.name),
      'total_cents': invoice.totalCents,
      'paid_cents': invoice.paidCents,
      'remaining_cents': invoice.remainingCents,
      'status': invoice.status.name,
      'due_date': _dateString(invoice.dueDate),
      'available_limit_cents': (_finance.cardAvailableLimit(card) * 100)
          .round(),
    };
  }

  ToolExecution _getBalance(Map<String, dynamic> args) {
    final reference =
        args['account_ref']?.toString() ?? args['account_id']?.toString();
    final id = reference == null
        ? null
        : _resolveAccount(reference, field: 'account_ref').id;
    final accounts = id == null
        ? _finance.accounts.where((account) => !account.archived).toList()
        : _finance.accounts
              .where((account) => !account.archived && account.id == id)
              .toList();
    if (id != null && accounts.isEmpty) {
      throw ToolInputException(
        'account_not_found',
        'A conta informada não existe.',
        {'available_accounts': _accountSummaries()},
      );
    }
    final currentMonth = monthStart(_clock());
    final (offset, limit) = _page(args);
    return ToolExecution(
      jsonEncode({
        'as_of': _dateTimeString(_clock()),
        'total_cash_cents': accounts
            .where((a) => !a.isCard)
            .fold<int>(0, (sum, a) => sum + _finance.accountBalanceCents(a)),
        'balances': [
          for (final account in accounts.skip(offset).take(limit))
            {
              'name': _short(account.name),
              'kind': account.kind,
              if (account.isCard) ...{
                'invoice_cents':
                    (_finance.invoiceTotal(account, currentMonth) * 100)
                        .round(),
                'available_limit_cents':
                    (_finance.cardAvailableLimit(account) * 100).round(),
              } else
                'balance_cents': (_finance.accountBalance(account) * 100)
                    .round(),
            },
        ],
        ..._pagination(accounts.length, offset, limit),
      }),
    );
  }

  ToolExecution _getTransactions(Map<String, dynamic> args) {
    if (args.containsKey('month') &&
        (args.containsKey('from') || args.containsKey('to'))) {
      throw const ToolInputException(
        'ambiguous_period',
        'Use month ou from/to.',
      );
    }
    final month = args['month'] == null ? null : _month(args['month']);
    final from = month ?? _optionalDate(args['from']);
    final to = month == null
        ? _optionalDate(args['to'])
        : DateTime(month.year, month.month + 1, 0);
    if (from != null && to != null && from.isAfter(to)) {
      throw const ToolInputException(
        'invalid_period',
        'A data inicial deve preceder a final.',
      );
    }
    final (offset, limit) = _page(args);
    Iterable<FinanceTransaction> items = from != null && to != null
        ? _finance.transactionsForRange(from, to)
        : month != null
        ? _finance.transactionsForMonth(month)
        : _finance.transactions;
    final accountReference =
        args['account_ref']?.toString() ?? args['account_id']?.toString();
    final accountId = accountReference == null
        ? null
        : _resolveAccount(accountReference, field: 'account_ref').id;
    final category = args['category']?.toString();
    final type = args['type']?.toString();
    final status = args['status']?.toString();
    final search = normalizeFinanceText(args['search'] as String? ?? '');
    if (category != null && !financeCategories.contains(category) ||
        type != null &&
            !{'income', 'expense', 'transfer', 'cardPayment'}.contains(type) ||
        status != null && !{'paid', 'pending', 'planned'}.contains(status)) {
      throw const ToolInputException(
        'invalid_filter',
        'Categoria, tipo ou status inválido.',
      );
    }
    items = items.where((t) => normalizeFinanceText(t.name).contains(search));
    if (status != null) items = items.where((t) => t.status == status);
    if (accountId != null) {
      items = items.where(
        (item) =>
            item.accountId == accountId || item.targetAccountId == accountId,
      );
    }
    if (category != null) {
      items = items.where((item) => item.category == category);
    }
    if (type != null) {
      items = items.where((item) => item.type == type);
    }
    if (from != null) {
      items = items.where((item) => !item.dueDate.isBefore(from));
    }
    if (to != null) {
      items = items.where(
        (item) =>
            item.dueDate.isBefore(DateTime(to.year, to.month, to.day + 1)),
      );
    }
    final sorted = items.toList()
      ..sort((a, b) {
        final byDate = b.dueDate.compareTo(a.dueDate);
        return byDate == 0 ? a.id.compareTo(b.id) : byDate;
      });
    return ToolExecution(
      jsonEncode({
        'transactions': [
          for (final item in sorted.skip(offset).take(limit))
            {
              'name': _short(item.name),
              'amount_cents': (item.amount * 100).round(),
              'type': item.type,
              'category': item.category,
              'account_name': _finance.accounts
                  .where((account) => account.id == item.accountId)
                  .map((a) => _short(a.name))
                  .firstOrNull,
              if (item.targetAccountId != null)
                'target_account': _finance.accounts
                    .where((a) => a.id == item.targetAccountId)
                    .map((a) => _short(a.name))
                    .firstOrNull,
              'purchase_date': _dateString(item.date),
              'due_date': _dateString(item.dueDate),
              'status': item.status,
              if (item.isInstallment) ...{
                'installment_number': item.installmentNumber,
                'installment_count': item.installmentCount,
              },
              if (item.isRecurring) 'recurrence': item.recurrence,
            },
        ],
        ..._pagination(sorted.length, offset, limit),
      }),
    );
  }

  ToolExecution _getMonthSummary(Map<String, dynamic> args) {
    final month = _month(args['month']);
    return ToolExecution(
      jsonEncode(
        FinanceToolRegistry._planning.monthSummary(
          _finance.transactionsForMonth(month),
          month,
        ),
      ),
    );
  }

  ToolExecution _getCategorySpending(Map<String, dynamic> args) {
    final selected = _optionalAccount(args['account_ref']);
    final totals = <String, int>{};
    for (final item in _inMonth(_month(args['month'])).where(
      (item) =>
          item.isExpense && (selected == null || item.accountId == selected.id),
    )) {
      totals.update(
        item.category,
        (value) => value + (item.amount * 100).round(),
        ifAbsent: () => (item.amount * 100).round(),
      );
    }
    final ranked = totals.entries.toList()
      ..sort((left, right) => right.value.compareTo(left.value));
    final categories = <String, int>{
      for (final item in ranked.take(7)) item.key: item.value,
    };
    if (ranked.length > 7) {
      categories['Outros'] = ranked
          .skip(7)
          .fold(0, (sum, item) => sum + item.value);
    }
    return ToolExecution(
      jsonEncode({
        'month': args['month'],
        if (selected != null) 'account_name': _short(selected.name),
        'categories': categories,
      }),
    );
  }

  ToolExecution _getBudgetStatus(Map<String, dynamic> args) {
    final month = _month(args['month']);
    final expenses = _inMonth(month).where((item) => item.isExpense).toList();
    final (offset, limit) = _page(args);
    return ToolExecution(
      jsonEncode({
        'month': args['month'],
        'budgets': [
          for (final budget in _finance.budgets.skip(offset).take(limit))
            {
              'category': budget.category,
              'limit_cents': (budget.limit * 100).round(),
              'spent_cents': _sum(
                expenses.where((item) => item.category == budget.category),
              ),
            },
        ],
        ..._pagination(_finance.budgets.length, offset, limit),
      }),
    );
  }
}

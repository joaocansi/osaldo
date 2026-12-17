part of 'finance_tool_registry.dart';

extension _FinanceToolDrafts on FinanceToolRegistry {
  ToolExecution _prepareAccount(Map<String, dynamic> args) {
    const allowed = {
      'name',
      'kind',
      'opening_balance_cents',
      'limit_cents',
      'closing_day',
      'due_day',
    };
    if (args.keys.any((key) => !allowed.contains(key))) {
      throw const ToolInputException(
        'invalid_argument',
        'Campo de conta não permitido.',
      );
    }
    final name = args['name'];
    final rawKind = args['kind'];
    final kind = rawKind is String ? canonicalAccountKind(rawKind) : null;
    if (name is! String ||
        name.trim().isEmpty ||
        name.length > 160 ||
        RegExp(r'[\x00-\x1f\x7f]').hasMatch(name) ||
        kind == null ||
        (kind != 'card' && !cashAccountKindOptions.containsKey(kind))) {
      throw const ToolInputException(
        'invalid_account',
        'Informe nome e tipo válidos para a conta.',
      );
    }
    if (_finance.accounts.any(
      (a) =>
          !a.archived &&
          a.kind == kind &&
          normalizeFinanceText(a.name) == normalizeFinanceText(name),
    )) {
      throw const ToolInputException(
        'duplicate_account',
        'Já existe uma conta deste tipo com esse nome. Confirme se deseja outra e escolha um nome diferente.',
      );
    }
    if (kind == 'card' && args.containsKey('opening_balance_cents') ||
        kind != 'card' &&
            ['limit_cents', 'closing_day', 'due_day'].any(args.containsKey)) {
      throw const ToolInputException(
        'invalid_account_fields',
        'Saldo inicial é de conta/carteira; limite e dias são de cartão.',
      );
    }
    final draft = AccountDraft(
      name: name.trim(),
      kind: kind,
      openingBalanceCents: kind == 'card'
          ? 0
          : _integer(
              args,
              'opening_balance_cents',
              min: -100000000000,
              max: 100000000000,
              fallback: 0,
            ),
      limitCents: kind == 'card'
          ? _integer(args, 'limit_cents', min: 1, max: 100000000000)
          : 0,
      closingDay: kind == 'card'
          ? _integer(args, 'closing_day', min: 1, max: 31)
          : null,
      dueDay: kind == 'card'
          ? _integer(args, 'due_day', min: 1, max: 31)
          : null,
    );
    return ToolExecution(
      jsonEncode({
        'prepared': true,
        'requires_user_confirmation': true,
        ...draft.toJson(),
      }),
      accountDraft: draft,
    );
  }

  ToolExecution _prepareTransaction(Map<String, dynamic> args) {
    final name = args['name']?.toString().trim() ?? '';
    final amountCents = args.containsKey('amount_cents')
        ? _integer(args, 'amount_cents', min: 1, max: 100000000000)
        : (((args['amount'] as num?)?.toDouble() ?? 0) * 100).round();
    final type = args['type']?.toString() ?? '';
    if (name.isEmpty ||
        name.length > 160 ||
        RegExp(r'[\x00-\x1f\x7f]').hasMatch(name) ||
        amountCents <= 0 ||
        amountCents > 100000000000) {
      throw const ToolInputException(
        'invalid_name_or_amount',
        'Informe um nome curto e um valor positivo em centavos.',
      );
    }
    if (!{'income', 'expense', 'transfer'}.contains(type)) {
      throw const ToolInputException(
        'invalid_transaction_type',
        'Use expense, income ou transfer.',
      );
    }

    final account = _resolveAccount(
      args['account_ref']?.toString() ?? args['account_id']?.toString(),
      field: 'account_ref',
    );
    final target = type == 'transfer'
        ? _resolveAccount(
            args['target_account_ref']?.toString() ??
                args['target_account_id']?.toString(),
            field: 'target_account_ref',
          )
        : null;
    if (target?.id == account.id) {
      throw const ToolInputException(
        'same_transfer_account',
        'A origem e o destino da transferência devem ser diferentes.',
      );
    }
    if (type == 'transfer' && (account.isCard || target!.isCard)) {
      throw const ToolInputException(
        'invalid_transfer',
        'Transferências são entre contas de saldo. Para cartão use Pagar fatura.',
      );
    }

    final installments = _integer(
      args,
      'installments',
      min: 1,
      max: 60,
      fallback: 1,
    );
    final initialInstallment = _integer(
      args,
      'initial_installment',
      min: 1,
      max: installments,
      fallback: 1,
    );
    final now = _clock();
    final date =
        _optionalDate(args['purchase_date'] ?? args['date']) ??
        DateTime(now.year, now.month, now.day);
    final rawCategory = args['category']?.toString() ?? 'Outros';
    final category = financeCategories.where(
      (item) => normalizeFinanceText(item) == normalizeFinanceText(rawCategory),
    );
    if (category.isEmpty) {
      throw ToolInputException(
        'invalid_category',
        'A categoria não pertence à lista permitida.',
        {'valid_categories': financeCategories},
      );
    }
    final recurrence = args['recurrence']?.toString() ?? 'none';
    if (installments > 1 && recurrence != 'none') {
      throw const ToolInputException(
        'ambiguous_schedule',
        'Escolha parcelamento ou recorrência.',
      );
    }
    if (!{
      'none',
      'daily',
      'weekly',
      'monthly',
      'yearly',
    }.contains(recurrence)) {
      throw const ToolInputException(
        'invalid_recurrence',
        'Recorrência inválida.',
      );
    }
    final notes = args['notes']?.toString().trim() ?? '';
    if (isInvoicePaymentIntent('$name $notes')) {
      throw const ToolInputException(
        'invoice_payment',
        'Use Contas e cartões > Pagar fatura. Esse pagamento não é uma nova despesa.',
      );
    }
    if (notes.length > 1000) {
      throw const ToolInputException(
        'notes_too_long',
        'A observação deve ter no máximo 1000 caracteres.',
      );
    }

    final initialDraft = TransactionDraft(
      name: name,
      amount: amountCents / 100,
      category: category.single,
      type: type,
      accountId: account.id,
      targetAccountId: target?.id,
      date: date,
      dueDate: date,
      status: {'paid', 'pending', 'planned'}.contains(args['status'])
          ? args['status'] as String
          : date.isAfter(DateTime(now.year, now.month, now.day))
          ? 'planned'
          : 'paid',
      mode: installments > 1
          ? 'installment'
          : recurrence == 'none'
          ? 'single'
          : 'recurring',
      recurrence: recurrence == 'none' ? 'monthly' : recurrence,
      installmentCount: installments,
      initialInstallment: initialInstallment,
      notes: notes,
    );
    final calculatedDueDate = FinanceToolRegistry._transactionBuilder
        .dueDateFor(initialDraft, _finance.accounts);
    final draft = TransactionDraft(
      name: initialDraft.name,
      amount: initialDraft.amount,
      category: initialDraft.category,
      type: initialDraft.type,
      accountId: initialDraft.accountId,
      targetAccountId: initialDraft.targetAccountId,
      date: initialDraft.date,
      dueDate: calculatedDueDate,
      status: initialDraft.status,
      mode: initialDraft.mode,
      recurrence: initialDraft.recurrence,
      installmentCount: initialDraft.installmentCount,
      initialInstallment: initialDraft.initialInstallment,
      notes: initialDraft.notes,
    );
    return ToolExecution(
      jsonEncode({
        'prepared': true,
        'requires_user_confirmation': true,
        'name': draft.name,
        'amount_cents': amountCents,
        'type': draft.type,
        'category': draft.category,
        'account': {
          'id': account.id,
          'name': account.name,
          'kind': account.kind,
        },
        'purchase_date': _dateString(draft.date),
        'calculated_due_date': _dateString(draft.dueDate),
        if (account.isCard) 'due_date_explanation': 'Calculada localmente pelos dias de fechamento e vencimento do cartão.',
      }),
      draft: draft,
    );
  }

  int _integer(
    Map<String, dynamic> args,
    String key, {
    required int min,
    required int max,
    int? fallback,
  }) {
    if (!args.containsKey(key) && fallback != null) return fallback;
    final value = args[key];
    if (value is! num ||
        !value.isFinite ||
        value != value.roundToDouble() ||
        value < min ||
        value > max) {
      throw ToolInputException(
        'invalid_integer',
        'Informe um inteiro entre $min e $max.',
        {'field': key},
      );
    }
    return value.toInt();
  }

  (int, int) _page(Map<String, dynamic> args) => (
    _integer(args, 'offset', min: 0, max: 100000000, fallback: 0),
    _integer(args, 'limit', min: 1, max: 20, fallback: 8),
  );

  Map<String, dynamic> _pagination(int total, int offset, int limit) => {
    'total': total,
    if (offset + limit < total) 'next_offset': offset + limit,
  };

  String _short(String text) =>
      text.length <= 160 ? text : '${text.substring(0, 157)}…';

  Iterable<FinanceTransaction> _inMonth(DateTime month) =>
      _finance.transactionsForRange(
        monthStart(month),
        DateTime(month.year, month.month + 1, 0),
      );

  int _sum(Iterable<FinanceTransaction> items) =>
      items.fold(0, (total, item) => total + (item.amount * 100).round());

  FinanceAccount _resolveAccount(String? reference, {required String field}) {
    final resolution = FinanceToolRegistry._accountResolver.resolve(
      reference,
      _finance.accounts,
    );
    if (resolution.account case final account?) return account;
    if (resolution.isAmbiguous) {
      throw ToolInputException(
        'ambiguous_account',
        'A referência de conta está ambígua. Pergunte ao usuário qual deseja usar.',
        {
          'field': field,
          'candidates': resolution.candidates
              .map(
                (account) => {
                  'account_id': account.id,
                  'name': account.name,
                  'kind': account.kind,
                },
              )
              .toList(),
        },
      );
    }
    throw ToolInputException(
      'account_not_found',
      'Não foi possível identificar a conta. Pergunte ao usuário qual deseja usar.',
      {'field': field, 'available_accounts': _accountSummaries()},
    );
  }

  FinanceAccount? _optionalAccount(Object? reference) => reference == null
      ? null
      : _resolveAccount(reference.toString(), field: 'account_ref');

  List<Map<String, String>> _accountSummaries() => _finance.accounts
      .where((account) => !account.archived)
      .take(8)
      .map(
        (account) => {
          'account_id': account.id,
          'name': _short(account.name),
          'kind': account.kind,
        },
      )
      .toList();

  DateTime _month(Object? value) {
    final match = RegExp(r'^(\d{4})-(\d{2})$')
        .firstMatch(value?.toString() ?? '');
    if (match == null) throw const FormatException('Mês inválido.');
    final month = int.parse(match.group(2)!);
    if (month < 1 || month > 12) throw const FormatException('Mês inválido.');
    return DateTime(int.parse(match.group(1)!), month);
  }

  DateTime? _optionalDate(Object? value) {
    if (value == null) return null;
    final normalized = normalizeFinanceText(value.toString());
    final now = _clock();
    final today = DateTime(now.year, now.month, now.day);
    if (normalized == 'hoje') return today;
    if (normalized == 'ontem') return today.subtract(const Duration(days: 1));
    if (normalized == 'anteontem') {
      return today.subtract(const Duration(days: 2));
    }
    if (normalized == 'amanha') return today.add(const Duration(days: 1));
    final match = RegExp(r'^(\d{4})-(\d{2})-(\d{2})$')
        .firstMatch(value.toString());
    if (match == null) {
      throw const ToolInputException(
        'invalid_date',
        'Use uma data válida no formato YYYY-MM-DD.',
      );
    }
    final date = DateTime(
      int.parse(match.group(1)!),
      int.parse(match.group(2)!),
      int.parse(match.group(3)!),
    );
    if (_dateString(date) != value.toString()) {
      throw const ToolInputException(
        'invalid_date',
        'Use uma data real no formato YYYY-MM-DD.',
      );
    }
    return date;
  }

  String _dateString(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-'
      '${date.month.toString().padLeft(2, '0')}-'
      '${date.day.toString().padLeft(2, '0')}';

  String _dateTimeString(DateTime date) => date.toUtc().toIso8601String();
}

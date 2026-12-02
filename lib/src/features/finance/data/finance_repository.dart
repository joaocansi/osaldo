import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../../../core/database/local_database.dart';
import '../../../core/format/formatters.dart';
import '../domain/finance_models.dart';

class FinanceRepository {
  FinanceRepository(this._localDb);

  final LocalDatabase _localDb;
  final Uuid _uuid = const Uuid();

  Database get _db => _localDb.db;

  // ==================== CONTAS ====================

  Future<List<Account>> listAccounts() async {
    final rows = await _db.query(
      'accounts',
      where: 'deleted_at IS NULL',
      orderBy: 'institution_name ASC, name ASC',
    );
    return rows.map(Account.fromMap).toList();
  }

  Future<Account?> getAccountById(String id) async {
    final rows = await _db.query(
      'accounts',
      where: 'id = ? AND deleted_at IS NULL',
      whereArgs: <Object?>[id],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return Account.fromMap(rows.first);
  }

  Future<Account> createAccount({
    required String name,
    String institutionName = 'Controle Pessoal',
    required AccountKind kind,
    required int initialBalanceCents,
    String currencyCode = 'BRL',
  }) async {
    final now = DateTime.now().toUtc().toIso8601String();
    final account = Account(
      id: _uuid.v4(),
      name: name.trim(),
      institutionName:
          institutionName.trim().isEmpty ? 'Controle Pessoal' : institutionName.trim(),
      kind: kind,
      balanceCents: initialBalanceCents,
      currencyCode: currencyCode.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    );
    await _db.insert('accounts', account.toMap());
    return account;
  }

  Future<void> deleteAccount(String id) async {
    final now = DateTime.now().toUtc().toIso8601String();
    await _db.transaction((txn) async {
      await txn.update(
        'transactions',
        <String, Object?>{'deleted_at': now, 'updated_at': now},
        where: "target_type = 'ACCOUNT' AND target_id = ? AND deleted_at IS NULL",
        whereArgs: <Object?>[id],
      );
      await txn.update(
        'accounts',
        <String, Object?>{'deleted_at': now, 'updated_at': now},
        where: 'id = ?',
        whereArgs: <Object?>[id],
      );
    });
  }

  // ==================== CARTÕES ====================

  Future<List<CreditCard>> listCards() async {
    final rows = await _db.query(
      'credit_cards',
      where: 'deleted_at IS NULL',
      orderBy: 'institution_name ASC, name ASC',
    );
    return rows.map(CreditCard.fromMap).toList();
  }

  Future<CreditCard?> getCardById(String id) async {
    final rows = await _db.query(
      'credit_cards',
      where: 'id = ? AND deleted_at IS NULL',
      whereArgs: <Object?>[id],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return CreditCard.fromMap(rows.first);
  }

  Future<CreditCard> createCard({
    required String name,
    String institutionName = 'Cartão Pessoal',
    required CardBrand brand,
    String? lastFourDigits,
    required int creditLimitCents,
    int currentBalanceCents = 0,
    int? closingDay,
    int? dueDay,
    String currencyCode = 'BRL',
  }) async {
    final now = DateTime.now().toUtc().toIso8601String();
    final digits = lastFourDigits?.replaceAll(RegExp(r'\D'), '');
    final cleanDigits = (digits != null && digits.isNotEmpty)
        ? (digits.length > 4 ? digits.substring(digits.length - 4) : digits)
        : null;

    final card = CreditCard(
      id: _uuid.v4(),
      name: name.trim(),
      institutionName:
          institutionName.trim().isEmpty ? 'Cartão Pessoal' : institutionName.trim(),
      brand: brand,
      lastFourDigits: cleanDigits,
      creditLimitCents: creditLimitCents < 0 ? 0 : creditLimitCents,
      currentBalanceCents: currentBalanceCents < 0 ? 0 : currentBalanceCents,
      closingDay: closingDay,
      dueDay: dueDay,
      currencyCode: currencyCode.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    );
    await _db.insert('credit_cards', card.toMap());
    return card;
  }

  Future<void> deleteCard(String id) async {
    final now = DateTime.now().toUtc().toIso8601String();
    await _db.transaction((txn) async {
      await txn.update(
        'transactions',
        <String, Object?>{'deleted_at': now, 'updated_at': now},
        where: "target_type = 'CARD' AND target_id = ? AND deleted_at IS NULL",
        whereArgs: <Object?>[id],
      );
      await txn.update(
        'credit_cards',
        <String, Object?>{'deleted_at': now, 'updated_at': now},
        where: 'id = ?',
        whereArgs: <Object?>[id],
      );
    });
  }

  // ==================== TRANSAÇÕES ====================

  Future<List<FinanceTransaction>> listTransactions({
    TransactionTargetType? targetType,
    String? targetId,
    String? monthKey,
    TransactionDirection? direction,
    String? search,
  }) async {
    final conditions = <String>['t.deleted_at IS NULL'];
    final args = <Object?>[];

    if (targetType != null) {
      conditions.add('t.target_type = ?');
      args.add(targetType.code);
    }
    if (targetId != null && targetId.isNotEmpty) {
      conditions.add('t.target_id = ?');
      args.add(targetId);
    }
    if (monthKey != null && monthKey != 'ALL' && RegExp(r'^\d{4}-\d{2}$').hasMatch(monthKey)) {
      conditions.add('substr(t.date, 1, 7) = ?');
      args.add(monthKey);
    }
    if (direction != null) {
      conditions.add('t.direction = ?');
      args.add(direction.code);
    }
    if (search != null && search.trim().isNotEmpty) {
      conditions.add('(LOWER(t.description) LIKE ? OR LOWER(t.category) LIKE ?)');
      final term = '%${search.trim().toLowerCase()}%';
      args.addAll(<Object?>[term, term]);
    }

    final rows = await _db.rawQuery(
      '''
      SELECT
        t.*,
        CASE
          WHEN t.target_type = 'ACCOUNT' THEN COALESCE(a.name, 'Conta removida')
          ELSE COALESCE(c.name, 'Cartão removido')
        END AS target_name
      FROM transactions t
      LEFT JOIN accounts a ON t.target_type = 'ACCOUNT' AND t.target_id = a.id
      LEFT JOIN credit_cards c ON t.target_type = 'CARD' AND t.target_id = c.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY t.date DESC, t.created_at DESC
      ''',
      args,
    );

    return rows.map(FinanceTransaction.fromMap).toList();
  }

  Future<FinanceTransaction> createTransaction({
    required TransactionTargetType targetType,
    required String targetId,
    required String date,
    required String description,
    required int amountCents,
    required TransactionDirection direction,
    required String category,
    String? paymentMethod,
    int? installmentNumber,
    int? totalInstallments,
    String? notes,
    String createdVia = 'MANUAL',
  }) async {
    final cleanAmount = amountCents.abs();
    if (cleanAmount <= 0) {
      throw ArgumentError('O valor da transação deve ser maior que zero.');
    }

    final now = DateTime.now().toUtc().toIso8601String();
    final id = _uuid.v4();
    final normalizedDate = date.length >= 10 ? date.substring(0, 10) : todayIsoDate();

    String targetName = '';
    String currencyCode = 'BRL';

    await _db.transaction((txn) async {
      if (targetType == TransactionTargetType.account) {
        final rows = await txn.query(
          'accounts',
          where: 'id = ? AND deleted_at IS NULL',
          whereArgs: <Object?>[targetId],
          limit: 1,
        );
        if (rows.isEmpty) {
          throw StateError('Conta selecionada não encontrada.');
        }
        final acc = Account.fromMap(rows.first);
        targetName = acc.name;
        currencyCode = acc.currencyCode;

        final delta = direction == TransactionDirection.income ? cleanAmount : -cleanAmount;
        await txn.update(
          'accounts',
          <String, Object?>{
            'balance_cents': acc.balanceCents + delta,
            'updated_at': now,
          },
          where: 'id = ?',
          whereArgs: <Object?>[targetId],
        );
      } else {
        final rows = await txn.query(
          'credit_cards',
          where: 'id = ? AND deleted_at IS NULL',
          whereArgs: <Object?>[targetId],
          limit: 1,
        );
        if (rows.isEmpty) {
          throw StateError('Cartão selecionado não encontrado.');
        }
        final card = CreditCard.fromMap(rows.first);
        targetName = card.name;
        currencyCode = card.currencyCode;

        final delta = direction == TransactionDirection.expense ? cleanAmount : -cleanAmount;
        final nextBalance = card.currentBalanceCents + delta;
        await txn.update(
          'credit_cards',
          <String, Object?>{
            'current_balance_cents': nextBalance < 0 ? 0 : nextBalance,
            'updated_at': now,
          },
          where: 'id = ?',
          whereArgs: <Object?>[targetId],
        );
      }

      final tx = FinanceTransaction(
        id: id,
        targetType: targetType,
        targetId: targetId,
        targetName: targetName,
        date: normalizedDate,
        description: description.trim(),
        amountCents: cleanAmount,
        direction: direction,
        category: category.trim().isEmpty ? 'Outros' : category.trim(),
        paymentMethod: paymentMethod?.trim().isEmpty == true ? null : paymentMethod?.trim(),
        installmentNumber: installmentNumber,
        totalInstallments: totalInstallments,
        notes: notes?.trim().isEmpty == true ? null : notes?.trim(),
        createdVia: createdVia,
        currencyCode: currencyCode,
        createdAt: now,
        updatedAt: now,
      );

      await txn.insert('transactions', tx.toMap());
    });

    final created = (await listTransactions(targetType: targetType, targetId: targetId))
        .firstWhere((t) => t.id == id);
    return created;
  }

  Future<void> deleteTransaction(String id) async {
    final now = DateTime.now().toUtc().toIso8601String();
    await _db.transaction((txn) async {
      final rows = await txn.query(
        'transactions',
        where: 'id = ? AND deleted_at IS NULL',
        whereArgs: <Object?>[id],
        limit: 1,
      );
      if (rows.isEmpty) return;

      final tx = FinanceTransaction.fromMap(rows.first);
      await txn.update(
        'transactions',
        <String, Object?>{'deleted_at': now, 'updated_at': now},
        where: 'id = ?',
        whereArgs: <Object?>[id],
      );

      if (tx.targetType == TransactionTargetType.account) {
        final accRows = await txn.query(
          'accounts',
          where: 'id = ? AND deleted_at IS NULL',
          whereArgs: <Object?>[tx.targetId],
          limit: 1,
        );
        if (accRows.isNotEmpty) {
          final acc = Account.fromMap(accRows.first);
          final reverse =
              tx.direction == TransactionDirection.income ? -tx.amountCents : tx.amountCents;
          await txn.update(
            'accounts',
            <String, Object?>{
              'balance_cents': acc.balanceCents + reverse,
              'updated_at': now,
            },
            where: 'id = ?',
            whereArgs: <Object?>[tx.targetId],
          );
        }
      } else {
        final cardRows = await txn.query(
          'credit_cards',
          where: 'id = ? AND deleted_at IS NULL',
          whereArgs: <Object?>[tx.targetId],
          limit: 1,
        );
        if (cardRows.isNotEmpty) {
          final card = CreditCard.fromMap(cardRows.first);
          final reverse =
              tx.direction == TransactionDirection.expense ? -tx.amountCents : tx.amountCents;
          final nextBalance = card.currentBalanceCents + reverse;
          await txn.update(
            'credit_cards',
            <String, Object?>{
              'current_balance_cents': nextBalance < 0 ? 0 : nextBalance,
              'updated_at': now,
            },
            where: 'id = ?',
            whereArgs: <Object?>[tx.targetId],
          );
        }
      }
    });
  }

  // ==================== RESUMO MENSAL ====================

  Future<DashboardSummary> getDashboardSummary(String monthKey) async {
    final accounts = await listAccounts();
    final cards = await listCards();
    final monthTxs = await listTransactions(monthKey: monthKey);

    final totalBalance = accounts.fold<int>(0, (sum, a) => sum + a.balanceCents);
    final totalCardDebt = cards.fold<int>(0, (sum, c) => sum + c.currentBalanceCents);
    final totalCardLimit = cards.fold<int>(0, (sum, c) => sum + c.creditLimitCents);
    final totalCardAvailable = cards.fold<int>(0, (sum, c) => sum + c.availableLimitCents);

    int monthlyIncome = 0;
    int monthlyExpense = 0;
    final categoryTotals = <String, ({int total, int count})>{};

    for (final tx in monthTxs) {
      if (tx.direction == TransactionDirection.income) {
        monthlyIncome += tx.amountCents;
      } else {
        monthlyExpense += tx.amountCents;
        final prev = categoryTotals[tx.category] ?? (total: 0, count: 0);
        categoryTotals[tx.category] = (
          total: prev.total + tx.amountCents,
          count: prev.count + 1,
        );
      }
    }

    final categories = categoryTotals.entries
        .map(
          (entry) => CategoryBreakdown(
            category: entry.key,
            totalCents: entry.value.total,
            percentage:
                monthlyExpense > 0 ? ((entry.value.total * 100) / monthlyExpense).round() : 0,
            count: entry.value.count,
          ),
        )
        .toList()
      ..sort((a, b) => b.totalCents.compareTo(a.totalCents));

    return DashboardSummary(
      totalBalanceCents: totalBalance,
      totalCardDebtCents: totalCardDebt,
      totalCardLimitCents: totalCardLimit,
      totalCardAvailableCents: totalCardAvailable,
      monthlyIncomeCents: monthlyIncome,
      monthlyExpenseCents: monthlyExpense,
      accountsCount: accounts.length,
      cardsCount: cards.length,
      topExpenseCategories: categories.take(6).toList(),
      monthTransactions: monthTxs,
    );
  }

  Future<List<String>> listAvailableMonths() async {
    final rows = await _db.rawQuery('''
      SELECT DISTINCT substr(date, 1, 7) AS month_key
      FROM transactions
      WHERE deleted_at IS NULL
      ORDER BY month_key DESC
    ''');
    return rows
        .map((r) => r['month_key'] as String?)
        .whereType<String>()
        .where((m) => RegExp(r'^\d{4}-\d{2}$').hasMatch(m))
        .toList();
  }

  // ==================== SNAPSHOT & MERGE (GOOGLE DRIVE SYNC) ====================

  Future<FinanceSnapshot> exportSnapshot() async {
    final accounts = (await _db.query('accounts')).map(Account.fromMap).toList();
    final cards = (await _db.query('credit_cards')).map(CreditCard.fromMap).toList();
    final transactions =
        (await _db.query('transactions')).map(FinanceTransaction.fromMap).toList();

    return FinanceSnapshot(
      schemaVersion: 1,
      exportedAt: DateTime.now().toUtc().toIso8601String(),
      accounts: accounts,
      cards: cards,
      transactions: transactions,
    );
  }

  /// Merge determinístico Last-Write-Wins (por `id` + `updated_at`) para sincronização multi-dispositivo.
  Future<({int accountsMerged, int cardsMerged, int transactionsMerged})> mergeSnapshot(
    FinanceSnapshot remote,
  ) async {
    int accountsMerged = 0;
    int cardsMerged = 0;
    int transactionsMerged = 0;

    await _db.transaction((txn) async {
      for (final remoteAcc in remote.accounts) {
        final localRows = await txn.query(
          'accounts',
          where: 'id = ?',
          whereArgs: <Object?>[remoteAcc.id],
          limit: 1,
        );
        if (localRows.isEmpty) {
          await txn.insert('accounts', remoteAcc.toMap());
          accountsMerged += 1;
        } else {
          final localUpdated = (localRows.first['updated_at'] as String?) ?? '';
          if (remoteAcc.updatedAt.compareTo(localUpdated) > 0) {
            await txn.update(
              'accounts',
              remoteAcc.toMap(),
              where: 'id = ?',
              whereArgs: <Object?>[remoteAcc.id],
            );
            accountsMerged += 1;
          }
        }
      }

      for (final remoteCard in remote.cards) {
        final localRows = await txn.query(
          'credit_cards',
          where: 'id = ?',
          whereArgs: <Object?>[remoteCard.id],
          limit: 1,
        );
        if (localRows.isEmpty) {
          await txn.insert('credit_cards', remoteCard.toMap());
          cardsMerged += 1;
        } else {
          final localUpdated = (localRows.first['updated_at'] as String?) ?? '';
          if (remoteCard.updatedAt.compareTo(localUpdated) > 0) {
            await txn.update(
              'credit_cards',
              remoteCard.toMap(),
              where: 'id = ?',
              whereArgs: <Object?>[remoteCard.id],
            );
            cardsMerged += 1;
          }
        }
      }

      for (final remoteTx in remote.transactions) {
        final localRows = await txn.query(
          'transactions',
          where: 'id = ?',
          whereArgs: <Object?>[remoteTx.id],
          limit: 1,
        );
        if (localRows.isEmpty) {
          await txn.insert('transactions', remoteTx.toMap());
          transactionsMerged += 1;
        } else {
          final localUpdated = (localRows.first['updated_at'] as String?) ?? '';
          if (remoteTx.updatedAt.compareTo(localUpdated) > 0) {
            await txn.update(
              'transactions',
              remoteTx.toMap(),
              where: 'id = ?',
              whereArgs: <Object?>[remoteTx.id],
            );
            transactionsMerged += 1;
          }
        }
      }
    });

    return (
      accountsMerged: accountsMerged,
      cardsMerged: cardsMerged,
      transactionsMerged: transactionsMerged,
    );
  }

  // ==================== DADOS DE EXEMPLO OPCIONAIS ====================

  Future<bool> seedDemoDataIfEmpty() async {
    final accounts = await listAccounts();
    final cards = await listCards();
    if (accounts.isNotEmpty || cards.isNotEmpty) return false;

    final now = DateTime.now();
    String daysAgo(int d) => todayIsoDate(now.subtract(Duration(days: d)));

    final carteira = await createAccount(
      name: 'Carteira do Dia a Dia',
      institutionName: 'Dinheiro & PIX',
      kind: AccountKind.cash,
      initialBalanceCents: 120000,
    );
    final reserva = await createAccount(
      name: 'Conta Principal',
      institutionName: 'Banco Pessoal',
      kind: AccountKind.checking,
      initialBalanceCents: 480000,
    );
    final cartao = await createCard(
      name: 'Cartão Principal',
      institutionName: 'Mastercard Pessoal',
      brand: CardBrand.mastercard,
      lastFourDigits: '4821',
      creditLimitCents: 500000,
      closingDay: 22,
      dueDay: 5,
    );

    await createTransaction(
      targetType: TransactionTargetType.account,
      targetId: reserva.id,
      date: daysAgo(5),
      description: 'Salário mensal',
      amountCents: 450000,
      direction: TransactionDirection.income,
      category: 'Renda',
      paymentMethod: 'PIX',
    );
    await createTransaction(
      targetType: TransactionTargetType.account,
      targetId: carteira.id,
      date: daysAgo(2),
      description: 'Feira da semana',
      amountCents: 14850,
      direction: TransactionDirection.expense,
      category: 'Alimentação',
      paymentMethod: 'PIX',
    );
    await createTransaction(
      targetType: TransactionTargetType.card,
      targetId: cartao.id,
      date: daysAgo(3),
      description: 'Supermercado Central',
      amountCents: 38940,
      direction: TransactionDirection.expense,
      category: 'Alimentação',
      paymentMethod: 'Crédito à vista',
    );
    await createTransaction(
      targetType: TransactionTargetType.card,
      targetId: cartao.id,
      date: daysAgo(1),
      description: 'Farmácia Bem-Estar',
      amountCents: 12990,
      direction: TransactionDirection.expense,
      category: 'Saúde',
      paymentMethod: 'Crédito à vista',
    );

    return true;
  }
}

List<MonthlyTransactionGroup> groupTransactionsByMonth(List<FinanceTransaction> txs) {
  final byMonth = <String, List<FinanceTransaction>>{};
  for (final tx in txs) {
    final key = monthKeyFromIso(tx.date);
    byMonth.putIfAbsent(key, () => <FinanceTransaction>[]).add(tx);
  }

  final keys = byMonth.keys.toList()..sort((a, b) => b.compareTo(a));
  return keys.map((key) {
    final items = byMonth[key]!;
    int income = 0;
    int expense = 0;
    for (final tx in items) {
      if (tx.direction == TransactionDirection.income) {
        income += tx.amountCents;
      } else {
        expense += tx.amountCents;
      }
    }
    return MonthlyTransactionGroup(
      monthKey: key,
      label: formatMonthLabel(key),
      transactions: items,
      incomeCents: income,
      expenseCents: expense,
    );
  }).toList();
}

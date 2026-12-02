enum AccountKind {
  checking('CHECKING', 'Conta Corrente'),
  savings('SAVINGS', 'Poupança / Reserva'),
  cash('CASH', 'Carteira / Dinheiro'),
  investment('INVESTMENT', 'Investimentos'),
  other('OTHER', 'Outra Conta');

  const AccountKind(this.code, this.label);
  final String code;
  final String label;

  static AccountKind fromCode(String? code) {
    return AccountKind.values.firstWhere(
      (e) => e.code == (code ?? '').toUpperCase(),
      orElse: () => AccountKind.other,
    );
  }
}

enum CardBrand {
  mastercard('MASTERCARD', 'Mastercard'),
  visa('VISA', 'Visa'),
  elo('ELO', 'Elo'),
  amex('AMEX', 'American Express'),
  hipercard('HIPERCARD', 'Hipercard'),
  other('OTHER', 'Outra');

  const CardBrand(this.code, this.label);
  final String code;
  final String label;

  static CardBrand fromCode(String? code) {
    final upper = (code ?? '').toUpperCase();
    for (final brand in CardBrand.values) {
      if (brand.code == upper || upper.contains(brand.code)) return brand;
    }
    return CardBrand.other;
  }
}

enum TransactionTargetType {
  account('ACCOUNT', 'Conta'),
  card('CARD', 'Cartão');

  const TransactionTargetType(this.code, this.label);
  final String code;
  final String label;

  static TransactionTargetType fromCode(String? code) {
    return (code ?? '').toUpperCase() == 'CARD'
        ? TransactionTargetType.card
        : TransactionTargetType.account;
  }
}

enum TransactionDirection {
  income('INCOME', 'Entrada'),
  expense('EXPENSE', 'Saída');

  const TransactionDirection(this.code, this.label);
  final String code;
  final String label;

  static TransactionDirection fromCode(String? code) {
    return (code ?? '').toUpperCase() == 'INCOME'
        ? TransactionDirection.income
        : TransactionDirection.expense;
  }
}

class Account {
  const Account({
    required this.id,
    required this.name,
    required this.institutionName,
    required this.kind,
    required this.balanceCents,
    this.currencyCode = 'BRL',
    required this.createdAt,
    required this.updatedAt,
    this.deletedAt,
  });

  final String id;
  final String name;
  final String institutionName;
  final AccountKind kind;
  final int balanceCents;
  final String currencyCode;
  final String createdAt;
  final String updatedAt;
  final String? deletedAt;

  bool get isDeleted => deletedAt != null;

  Map<String, Object?> toMap() => <String, Object?>{
        'id': id,
        'name': name,
        'institution_name': institutionName,
        'kind': kind.code,
        'balance_cents': balanceCents,
        'currency_code': currencyCode,
        'created_at': createdAt,
        'updated_at': updatedAt,
        'deleted_at': deletedAt,
      };

  factory Account.fromMap(Map<String, Object?> map) => Account(
        id: map['id'] as String,
        name: map['name'] as String,
        institutionName: (map['institution_name'] as String?) ?? 'Controle Pessoal',
        kind: AccountKind.fromCode(map['kind'] as String?),
        balanceCents: (map['balance_cents'] as num).toInt(),
        currencyCode: (map['currency_code'] as String?) ?? 'BRL',
        createdAt: map['created_at'] as String,
        updatedAt: map['updated_at'] as String,
        deletedAt: map['deleted_at'] as String?,
      );
}

class CreditCard {
  const CreditCard({
    required this.id,
    required this.name,
    required this.institutionName,
    required this.brand,
    this.lastFourDigits,
    required this.creditLimitCents,
    required this.currentBalanceCents,
    this.closingDay,
    this.dueDay,
    this.currencyCode = 'BRL',
    required this.createdAt,
    required this.updatedAt,
    this.deletedAt,
  });

  final String id;
  final String name;
  final String institutionName;
  final CardBrand brand;
  final String? lastFourDigits;
  final int creditLimitCents;
  final int currentBalanceCents;
  final int? closingDay;
  final int? dueDay;
  final String currencyCode;
  final String createdAt;
  final String updatedAt;
  final String? deletedAt;

  int get availableLimitCents {
    final diff = creditLimitCents - currentBalanceCents;
    return diff < 0 ? 0 : diff;
  }

  double get usageRatio {
    if (creditLimitCents <= 0) return 0;
    final ratio = currentBalanceCents / creditLimitCents;
    return ratio.clamp(0.0, 1.0);
  }

  bool get isDeleted => deletedAt != null;

  Map<String, Object?> toMap() => <String, Object?>{
        'id': id,
        'name': name,
        'institution_name': institutionName,
        'brand': brand.code,
        'last_four_digits': lastFourDigits,
        'credit_limit_cents': creditLimitCents,
        'current_balance_cents': currentBalanceCents,
        'closing_day': closingDay,
        'due_day': dueDay,
        'currency_code': currencyCode,
        'created_at': createdAt,
        'updated_at': updatedAt,
        'deleted_at': deletedAt,
      };

  factory CreditCard.fromMap(Map<String, Object?> map) => CreditCard(
        id: map['id'] as String,
        name: map['name'] as String,
        institutionName: (map['institution_name'] as String?) ?? 'Cartão Pessoal',
        brand: CardBrand.fromCode(map['brand'] as String?),
        lastFourDigits: map['last_four_digits'] as String?,
        creditLimitCents: (map['credit_limit_cents'] as num).toInt(),
        currentBalanceCents: (map['current_balance_cents'] as num).toInt(),
        closingDay: (map['closing_day'] as num?)?.toInt(),
        dueDay: (map['due_day'] as num?)?.toInt(),
        currencyCode: (map['currency_code'] as String?) ?? 'BRL',
        createdAt: map['created_at'] as String,
        updatedAt: map['updated_at'] as String,
        deletedAt: map['deleted_at'] as String?,
      );
}

class FinanceTransaction {
  const FinanceTransaction({
    required this.id,
    required this.targetType,
    required this.targetId,
    this.targetName = '',
    required this.date,
    required this.description,
    required this.amountCents,
    required this.direction,
    required this.category,
    this.paymentMethod,
    this.installmentNumber,
    this.totalInstallments,
    this.notes,
    this.createdVia = 'MANUAL',
    this.currencyCode = 'BRL',
    required this.createdAt,
    required this.updatedAt,
    this.deletedAt,
  });

  final String id;
  final TransactionTargetType targetType;
  final String targetId;
  final String targetName;
  final String date;
  final String description;
  final int amountCents;
  final TransactionDirection direction;
  final String category;
  final String? paymentMethod;
  final int? installmentNumber;
  final int? totalInstallments;
  final String? notes;
  final String createdVia; // 'MANUAL' | 'VOICE_AI'
  final String currencyCode;
  final String createdAt;
  final String updatedAt;
  final String? deletedAt;

  bool get isDeleted => deletedAt != null;
  bool get isFromVoiceAi => createdVia == 'VOICE_AI';

  Map<String, Object?> toMap() => <String, Object?>{
        'id': id,
        'target_type': targetType.code,
        'target_id': targetId,
        'date': date,
        'description': description,
        'amount_cents': amountCents,
        'direction': direction.code,
        'category': category,
        'payment_method': paymentMethod,
        'installment_number': installmentNumber,
        'total_installments': totalInstallments,
        'notes': notes,
        'created_via': createdVia,
        'currency_code': currencyCode,
        'created_at': createdAt,
        'updated_at': updatedAt,
        'deleted_at': deletedAt,
      };

  factory FinanceTransaction.fromMap(Map<String, Object?> map) => FinanceTransaction(
        id: map['id'] as String,
        targetType: TransactionTargetType.fromCode(map['target_type'] as String?),
        targetId: map['target_id'] as String,
        targetName: (map['target_name'] as String?) ?? '',
        date: map['date'] as String,
        description: map['description'] as String,
        amountCents: (map['amount_cents'] as num).toInt(),
        direction: TransactionDirection.fromCode(map['direction'] as String?),
        category: (map['category'] as String?) ?? 'Outros',
        paymentMethod: map['payment_method'] as String?,
        installmentNumber: (map['installment_number'] as num?)?.toInt(),
        totalInstallments: (map['total_installments'] as num?)?.toInt(),
        notes: map['notes'] as String?,
        createdVia: (map['created_via'] as String?) ?? 'MANUAL',
        currencyCode: (map['currency_code'] as String?) ?? 'BRL',
        createdAt: map['created_at'] as String,
        updatedAt: map['updated_at'] as String,
        deletedAt: map['deleted_at'] as String?,
      );
}

class CategoryBreakdown {
  const CategoryBreakdown({
    required this.category,
    required this.totalCents,
    required this.percentage,
    required this.count,
  });

  final String category;
  final int totalCents;
  final int percentage;
  final int count;
}

class DashboardSummary {
  const DashboardSummary({
    required this.totalBalanceCents,
    required this.totalCardDebtCents,
    required this.totalCardLimitCents,
    required this.totalCardAvailableCents,
    required this.monthlyIncomeCents,
    required this.monthlyExpenseCents,
    required this.accountsCount,
    required this.cardsCount,
    required this.topExpenseCategories,
    required this.monthTransactions,
  });

  final int totalBalanceCents;
  final int totalCardDebtCents;
  final int totalCardLimitCents;
  final int totalCardAvailableCents;
  final int monthlyIncomeCents;
  final int monthlyExpenseCents;
  final int accountsCount;
  final int cardsCount;
  final List<CategoryBreakdown> topExpenseCategories;
  final List<FinanceTransaction> monthTransactions;

  int get monthlyNetCents => monthlyIncomeCents - monthlyExpenseCents;
}

class MonthlyTransactionGroup {
  const MonthlyTransactionGroup({
    required this.monthKey,
    required this.label,
    required this.transactions,
    required this.incomeCents,
    required this.expenseCents,
  });

  final String monthKey;
  final String label;
  final List<FinanceTransaction> transactions;
  final int incomeCents;
  final int expenseCents;

  int get netCents => incomeCents - expenseCents;
}

class FinanceSnapshot {
  const FinanceSnapshot({
    required this.schemaVersion,
    required this.exportedAt,
    required this.accounts,
    required this.cards,
    required this.transactions,
  });

  final int schemaVersion;
  final String exportedAt;
  final List<Account> accounts;
  final List<CreditCard> cards;
  final List<FinanceTransaction> transactions;

  Map<String, Object?> toJson() => <String, Object?>{
        'schemaVersion': schemaVersion,
        'exportedAt': exportedAt,
        'accounts': accounts.map((a) => a.toMap()).toList(),
        'cards': cards.map((c) => c.toMap()).toList(),
        'transactions': transactions.map((t) => t.toMap()).toList(),
      };

  factory FinanceSnapshot.fromJson(Map<String, dynamic> json) {
    final rawAccounts = (json['accounts'] as List<dynamic>? ?? <dynamic>[]);
    final rawCards = (json['cards'] as List<dynamic>? ?? <dynamic>[]);
    final rawTxs = (json['transactions'] as List<dynamic>? ?? <dynamic>[]);
    return FinanceSnapshot(
      schemaVersion: (json['schemaVersion'] as num?)?.toInt() ?? 1,
      exportedAt: (json['exportedAt'] as String?) ?? DateTime.now().toUtc().toIso8601String(),
      accounts: rawAccounts
          .map((e) => Account.fromMap(Map<String, Object?>.from(e as Map)))
          .toList(),
      cards: rawCards
          .map((e) => CreditCard.fromMap(Map<String, Object?>.from(e as Map)))
          .toList(),
      transactions: rawTxs
          .map((e) => FinanceTransaction.fromMap(Map<String, Object?>.from(e as Map)))
          .toList(),
    );
  }
}

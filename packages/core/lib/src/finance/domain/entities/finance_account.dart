class FinanceAccount {
  FinanceAccount({
    required this.id,
    required this.name,
    required String kind,
    required this.openingBalance,
    this.limit = 0,
    this.closingDay = 1,
    this.dueDay = 10,
    this.archived = false,
    String? cardBrand,
    String? lastFourDigits,
    String? cardStyle,
  }) : kind = canonicalAccountKind(kind),
       cardBrand = canonicalCardBrand(cardBrand),
       lastFourDigits = sanitizeLastFourDigits(lastFourDigits),
       cardStyle = sanitizeCardStyle(cardStyle);

  factory FinanceAccount.fromJson(Map<String, dynamic> json) {
    final rawKind = json['kind'] as String? ?? 'account';
    return FinanceAccount(
      id:
          json['id']?.toString() ??
          DateTime.now().microsecondsSinceEpoch.toString(),
      name: json['name'] as String? ?? 'Conta',
      kind: rawKind,
      openingBalance:
          (json['openingBalance'] as num?)?.toDouble() ??
          (json['balance'] as num?)?.toDouble() ??
          0,
      limit: (json['limit'] as num?)?.toDouble() ?? 0,
      closingDay: json['closingDay'] as int? ?? 1,
      dueDay: json['dueDay'] as int? ?? 10,
      archived: json['archived'] as bool? ?? false,
      cardBrand: json['cardBrand'] as String?,
      lastFourDigits: json['lastFourDigits'] as String?,
      cardStyle: json['cardStyle'] as String?,
    );
  }

  final String id, name, kind;
  final double openingBalance, limit;
  final int closingDay, dueDay;
  final bool archived;
  final String? cardBrand;
  final String? lastFourDigits;
  final String? cardStyle;
  bool get isCard => kind == 'card';

  String get cardBrandDisplay => cardBrandLabel(cardBrand);

  FinanceAccount copyWith({
    String? id,
    String? name,
    String? kind,
    double? openingBalance,
    double? limit,
    int? closingDay,
    int? dueDay,
    bool? archived,
    String? cardBrand,
    String? lastFourDigits,
    String? cardStyle,
    bool clearCardBrand = false,
    bool clearLastFourDigits = false,
    bool clearCardStyle = false,
  }) => FinanceAccount(
    id: id ?? this.id,
    name: name ?? this.name,
    kind: kind ?? this.kind,
    openingBalance: openingBalance ?? this.openingBalance,
    limit: limit ?? this.limit,
    closingDay: closingDay ?? this.closingDay,
    dueDay: dueDay ?? this.dueDay,
    archived: archived ?? this.archived,
    cardBrand: clearCardBrand ? null : (cardBrand ?? this.cardBrand),
    lastFourDigits: clearLastFourDigits
        ? null
        : (lastFourDigits ?? this.lastFourDigits),
    cardStyle: clearCardStyle ? null : (cardStyle ?? this.cardStyle),
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'kind': kind,
    'openingBalance': openingBalance,
    'limit': limit,
    'closingDay': closingDay,
    'dueDay': dueDay,
    'archived': archived,
    if (cardBrand != null) 'cardBrand': cardBrand,
    if (lastFourDigits != null) 'lastFourDigits': lastFourDigits,
    if (cardStyle != null) 'cardStyle': cardStyle,
  };
}

const cardBrandOptions = <String, String>{
  'mastercard': 'Mastercard',
  'visa': 'Visa',
  'elo': 'Elo',
  'amex': 'American Express',
  'hipercard': 'Hipercard',
  'other': 'Outra',
};

String? canonicalCardBrand(String? value) {
  if (value == null) return null;
  final normalized = value.trim().toLowerCase();
  if (normalized.isEmpty) return null;
  if (cardBrandOptions.containsKey(normalized)) return normalized;
  if (normalized.contains('master')) return 'mastercard';
  if (normalized.contains('visa')) return 'visa';
  if (normalized.contains('elo')) return 'elo';
  if (normalized.contains('amex') || normalized.contains('american')) {
    return 'amex';
  }
  if (normalized.contains('hiper')) return 'hipercard';
  return 'other';
}

String cardBrandLabel(String? brand) =>
    cardBrandOptions[canonicalCardBrand(brand)] ?? '';

String? sanitizeLastFourDigits(String? value) {
  if (value == null) return null;
  final digits = value.replaceAll(RegExp(r'\D'), '');
  if (digits.isEmpty) return null;
  return digits.length > 4 ? digits.substring(digits.length - 4) : digits;
}

String? sanitizeCardStyle(String? value) {
  if (value == null) return null;
  final normalized = value.trim().toLowerCase();
  if (normalized.isEmpty || normalized == 'auto') return null;
  return normalized;
}

const cashAccountKindOptions = <String, String>{
  'account': 'Conta corrente',
  'digital': 'Conta digital',
  'savings': 'Poupança / Reserva',
  'investment': 'Investimentos',
  'cash': 'Carteira / Dinheiro',
  'benefit': 'Benefícios',
};

String accountKindLabel(String kind) {
  final canonical = canonicalAccountKind(kind);
  if (canonical == 'card') return 'Cartão de crédito';
  return cashAccountKindOptions[canonical] ?? 'Conta corrente';
}

String canonicalAccountKind(String value) {
  final normalized = value
      .trim()
      .toLowerCase()
      .replaceAll('á', 'a')
      .replaceAll('à', 'a')
      .replaceAll('â', 'a')
      .replaceAll('ã', 'a')
      .replaceAll('é', 'e')
      .replaceAll('ê', 'e')
      .replaceAll('í', 'i')
      .replaceAll('ó', 'o')
      .replaceAll('ô', 'o')
      .replaceAll('õ', 'o')
      .replaceAll('ú', 'u')
      .replaceAll('ç', 'c')
      .replaceAll(RegExp(r'[\s_-]+'), ' ');
  if ({
    'card',
    'credit card',
    'creditcard',
    'cartao',
    'cartao de credito',
  }.contains(normalized)) {
    return 'card';
  }
  if ({
    'cash',
    'wallet',
    'carteira',
    'dinheiro',
    'especie',
    'carteira dinheiro',
  }.contains(normalized)) {
    return 'cash';
  }
  if ({'digital', 'conta digital', 'banco digital'}.contains(normalized)) {
    return 'digital';
  }
  if ({
    'savings',
    'saving',
    'poupanca',
    'reserva',
    'poupanca reserva',
    'reserva de emergencia',
    'cdi',
    'caixinha',
  }.contains(normalized)) {
    return 'savings';
  }
  if ({
    'investment',
    'investments',
    'investimento',
    'investimentos',
    'corretora',
  }.contains(normalized)) {
    return 'investment';
  }
  if ({
    'benefit',
    'benefits',
    'beneficio',
    'beneficios',
    'vr',
    'va',
    'vale',
    'vale refeicao',
    'vale alimentacao',
  }.contains(normalized)) {
    return 'benefit';
  }
  if ({
    'account',
    'bank account',
    'checking',
    'conta',
    'conta bancaria',
    'conta corrente',
  }.contains(normalized)) {
    return 'account';
  }
  return normalized;
}

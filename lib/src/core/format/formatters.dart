import 'package:intl/intl.dart';

const List<String> commonCategories = <String>[
  'Alimentação',
  'Moradia',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Compras',
  'Contas e Serviços',
  'Renda',
  'Investimentos',
  'Transferências',
  'Outros',
];

const List<String> _ptMonths = <String>[
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const List<String> _ptMonthsShort = <String>[
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

final NumberFormat _brlFormat = NumberFormat.currency(
  locale: 'pt_BR',
  symbol: 'R\$',
  decimalDigits: 2,
);

String formatCents(int cents, {String currencyCode = 'BRL'}) {
  final value = cents / 100.0;
  if (currencyCode.toUpperCase() == 'BRL') {
    return _brlFormat.format(value);
  }
  return NumberFormat.currency(
    locale: 'pt_BR',
    symbol: currencyCode.toUpperCase(),
    decimalDigits: 2,
  ).format(value);
}

int parseCurrencyToCents(String raw) {
  final cleaned = raw
      .replaceAll('R\$', '')
      .replaceAll(RegExp(r'\s+'), '')
      .trim();
  if (cleaned.isEmpty) return 0;

  // Suporta formatos "1.250,50", "1250,50", "1250.50"
  String normalized = cleaned;
  if (cleaned.contains(',') && cleaned.contains('.')) {
    normalized = cleaned.replaceAll('.', '').replaceAll(',', '.');
  } else if (cleaned.contains(',')) {
    normalized = cleaned.replaceAll(',', '.');
  }
  final parsed = double.tryParse(normalized);
  if (parsed == null || !parsed.isFinite) return 0;
  return (parsed * 100).round();
}

String currentMonthKey([DateTime? now]) {
  final d = now ?? DateTime.now();
  return '${d.year}-${d.month.toString().padLeft(2, '0')}';
}

String todayIsoDate([DateTime? now]) {
  final d = now ?? DateTime.now();
  return '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}

String monthKeyFromIso(String isoDate) {
  if (isoDate.length >= 7) return isoDate.substring(0, 7);
  return currentMonthKey();
}

String shiftMonthKey(String monthKey, int deltaMonths) {
  final parts = monthKey.split('-');
  if (parts.length != 2) return currentMonthKey();
  final year = int.tryParse(parts[0]) ?? DateTime.now().year;
  final month = int.tryParse(parts[1]) ?? DateTime.now().month;
  final next = DateTime(year, month + deltaMonths, 1);
  return '${next.year}-${next.month.toString().padLeft(2, '0')}';
}

String formatMonthLabel(String monthKey) {
  final parts = monthKey.split('-');
  if (parts.length != 2) return monthKey;
  final year = int.tryParse(parts[0]);
  final month = int.tryParse(parts[1]);
  if (year == null || month == null || month < 1 || month > 12) return monthKey;
  return '${_ptMonths[month - 1]} de $year';
}

String formatDateShort(String isoDate) {
  final parsed = DateTime.tryParse(isoDate);
  if (parsed == null) return isoDate;
  final day = parsed.day.toString().padLeft(2, '0');
  return '$day ${_ptMonthsShort[parsed.month - 1]} ${parsed.year}';
}

String formatDateTimeShort(String? isoDate) {
  if (isoDate == null || isoDate.isEmpty) return 'Nunca sincronizado';
  final parsed = DateTime.tryParse(isoDate)?.toLocal();
  if (parsed == null) return isoDate;
  final d = parsed.day.toString().padLeft(2, '0');
  final m = parsed.month.toString().padLeft(2, '0');
  final h = parsed.hour.toString().padLeft(2, '0');
  final min = parsed.minute.toString().padLeft(2, '0');
  return '$d/$m/${parsed.year} às $h:$min';
}

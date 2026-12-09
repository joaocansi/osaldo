DateTime monthStart(DateTime date) => DateTime(date.year, date.month);
DateTime addMonths(DateTime date, int months) {
  final target = DateTime(date.year, date.month + months, 1);
  final lastDay = DateTime(target.year, target.month + 1, 0).day;
  return DateTime(target.year, target.month, mathMin(date.day, lastDay));
}

int mathMin(int a, int b) => a < b ? a : b;
bool sameMonth(DateTime a, DateTime b) =>
    a.year == b.year && a.month == b.month;
String money(double value) =>
    'R\$ ${value.toStringAsFixed(2).replaceAll('.', ',')}';
String compactMoney(double value) {
  final sign = value < 0 ? '-' : '';
  final abs = value.abs();
  if (abs >= 1000000) {
    return '${sign}R\$ ${(abs / 1000000).toStringAsFixed(1).replaceAll('.', ',')}M';
  }
  if (abs >= 10000) {
    return '${sign}R\$ ${(abs / 1000).toStringAsFixed(1).replaceAll('.', ',')}k';
  }
  return '$sign${money(abs)}';
}

String shortDate(DateTime value) =>
    '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';

String shortDayMonth(DateTime value) {
  const shortMonths = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ];
  return '${value.day.toString().padLeft(2, '0')} ${shortMonths[value.month - 1]}';
}

String monthLabel(DateTime value) {
  final name = const [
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
  ][value.month - 1];
  return '$name ${value.year}';
}

import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/saldo_mark.dart';

/// Visual styling for a physical-style credit card banner based on the bank
/// or Black tier.
class CardVisualTheme {
  const CardVisualTheme({
    required this.id,
    required this.label,
    required this.gradientColors,
    required this.swatchColor,
    this.foregroundColor = SaldoBrandColors.white,
    this.secondaryForegroundColor = const Color(0xD9F7F4EC),
    this.chipColor = const Color(0xE6E6D5A9),
    this.accentColor,
    this.isBlackTier = false,
  });

  final String id;
  final String label;
  final List<Color> gradientColors;
  final Color swatchColor;
  final Color foregroundColor;
  final Color secondaryForegroundColor;
  final Color chipColor;
  final Color? accentColor;
  final bool isBlackTier;

  bool get isLightSurface => foregroundColor.computeLuminance() < 0.5;
}

/// Curated palette of Brazilian bank colors (plus satin-graphite Black tier and
/// O Saldo default forest green), tuned for legible card typography.
const List<CardVisualTheme> cardVisualThemes = [
  CardVisualTheme(
    id: 'black',
    label: 'Black',
    gradientColors: [
      Color(0xff2B2F37),
      Color(0xff1D2026),
      Color(0xff16181D),
    ],
    swatchColor: Color(0xff23262D),
    chipColor: Color(0xE8D2D8E2),
    accentColor: Color(0xffC8CFD9),
    isBlackTier: true,
  ),
  CardVisualTheme(
    id: 'nubank',
    label: 'Nubank',
    gradientColors: [
      Color(0xff8A05BE),
      Color(0xff7208A8),
      Color(0xff520580),
    ],
    swatchColor: Color(0xff8A05BE),
    chipColor: Color(0xE6E5D4F2),
  ),
  CardVisualTheme(
    id: 'itau',
    label: 'Itaú',
    gradientColors: [
      Color(0xffEC7000),
      Color(0xffD85D00),
      Color(0xffB44600),
    ],
    swatchColor: Color(0xffEC7000),
    accentColor: Color(0xffFFCC66),
  ),
  CardVisualTheme(
    id: 'inter',
    label: 'Inter',
    gradientColors: [
      Color(0xffFF7A00),
      Color(0xffE86600),
      Color(0xffC75000),
    ],
    swatchColor: Color(0xffFF7A00),
  ),
  CardVisualTheme(
    id: 'bradesco',
    label: 'Bradesco',
    gradientColors: [
      Color(0xffCC092F),
      Color(0xffA90726),
      Color(0xff7E051C),
    ],
    swatchColor: Color(0xffCC092F),
  ),
  CardVisualTheme(
    id: 'santander',
    label: 'Santander',
    gradientColors: [
      Color(0xffDC0000),
      Color(0xffB80000),
      Color(0xff8C0000),
    ],
    swatchColor: Color(0xffEC0000),
  ),
  CardVisualTheme(
    id: 'bb',
    label: 'Banco do Brasil',
    gradientColors: [
      Color(0xff0038A8),
      Color(0xff002B82),
      Color(0xff001E5E),
    ],
    swatchColor: Color(0xff0038A8),
    chipColor: Color(0xF0F9DD16),
    accentColor: Color(0xffF9DD16),
  ),
  CardVisualTheme(
    id: 'caixa',
    label: 'Caixa',
    gradientColors: [
      Color(0xff0054A5),
      Color(0xff004080),
      Color(0xff002D5C),
    ],
    swatchColor: Color(0xff0054A5),
    accentColor: Color(0xffF37021),
  ),
  CardVisualTheme(
    id: 'btg',
    label: 'BTG Pactual',
    gradientColors: [
      Color(0xff0B2559),
      Color(0xff061942),
      Color(0xff051029),
    ],
    swatchColor: Color(0xff001E62),
    chipColor: Color(0xE6C6D4EA),
  ),
  CardVisualTheme(
    id: 'c6',
    label: 'C6 Bank',
    gradientColors: [
      Color(0xff30343C),
      Color(0xff22252B),
      Color(0xff1A1C21),
    ],
    swatchColor: Color(0xff262930),
    chipColor: Color(0xE6D7DCE4),
    accentColor: Color(0xffF6C101),
  ),
  CardVisualTheme(
    id: 'xp',
    label: 'XP',
    gradientColors: [
      Color(0xff2B2E35),
      Color(0xff1F2127),
      Color(0xff17191E),
    ],
    swatchColor: Color(0xffFFC60A),
    chipColor: Color(0xF0FFC60A),
    accentColor: Color(0xffFFC60A),
  ),
  CardVisualTheme(
    id: 'mercadopago',
    label: 'Mercado Pago',
    gradientColors: [
      Color(0xff1677E6),
      Color(0xff0D5BB8),
      Color(0xff083F85),
    ],
    swatchColor: Color(0xff3483FA),
    accentColor: Color(0xffFFE600),
  ),
  CardVisualTheme(
    id: 'picpay',
    label: 'PicPay',
    gradientColors: [
      Color(0xff00A84C),
      Color(0xff008B3E),
      Color(0xff006A2F),
    ],
    swatchColor: Color(0xff00BC54),
  ),
  CardVisualTheme(
    id: 'neon',
    label: 'Neon',
    gradientColors: [
      Color(0xff0092C8),
      Color(0xff0072A3),
      Color(0xff00527A),
    ],
    swatchColor: Color(0xff0092C8),
    accentColor: Color(0xff00FF5F),
  ),
  CardVisualTheme(
    id: 'pagbank',
    label: 'PagBank',
    gradientColors: [
      Color(0xff318E28),
      Color(0xff24701D),
      Color(0xff195214),
    ],
    swatchColor: Color(0xff42A936),
  ),
  CardVisualTheme(
    id: 'sicredi',
    label: 'Sicredi',
    gradientColors: [
      Color(0xff3FA110),
      Color(0xff2E7B0B),
      Color(0xff1F5807),
    ],
    swatchColor: Color(0xff3FA110),
  ),
  CardVisualTheme(
    id: 'sicoob',
    label: 'Sicoob',
    gradientColors: [
      Color(0xff004F5A),
      Color(0xff003942),
      Color(0xff00272E),
    ],
    swatchColor: Color(0xff004F5A),
    accentColor: Color(0xff00AE9D),
  ),
  CardVisualTheme(
    id: 'will',
    label: 'Will Bank',
    gradientColors: [
      Color(0xffF7D21E),
      Color(0xffE5BC06),
      Color(0xffCCA400),
    ],
    swatchColor: Color(0xffFFD900),
    foregroundColor: Color(0xff181A1F),
    secondaryForegroundColor: Color(0xCC181A1F),
    chipColor: Color(0xFF2B2E35),
  ),
  CardVisualTheme(
    id: 'next',
    label: 'Next',
    gradientColors: [
      Color(0xff009A4E),
      Color(0xff007B3E),
      Color(0xff005B2E),
    ],
    swatchColor: Color(0xff009A4E),
    accentColor: Color(0xff00FF5F),
  ),
  CardVisualTheme(
    id: 'safra',
    label: 'Safra',
    gradientColors: [
      Color(0xff262957),
      Color(0xff1E2044),
      Color(0xff141630),
    ],
    swatchColor: Color(0xff1E2044),
    chipColor: Color(0xF0E6C87A),
  ),
  CardVisualTheme(
    id: 'osaldo',
    label: 'O Saldo (grafite)',
    gradientColors: [
      Color(0xff2B303B),
      Color(0xff1E222B),
      Color(0xff151820),
    ],
    swatchColor: Color(0xff3B4252),
  ),
];

/// Resolves a crisp bank/account dot color for compact rows (sidebar, Contas,
/// Fixos & Parcelas).
Color resolveAccountDotColor({
  required String name,
  required bool isCard,
  String? cardStyle,
  required Brightness brightness,
}) {
  final theme = resolveCardVisualTheme(name: name, cardStyle: cardStyle);
  if (theme.id == 'black') {
    return brightness == Brightness.dark
        ? const Color(0xff94A3B8)
        : const Color(0xff181B22);
  }
  if (theme.id != 'osaldo') return theme.swatchColor;
  if (!isCard) {
    final normalized = _normalizeCardName(name);
    if (normalized.contains('carteira') || normalized.contains('dinheiro')) {
      return brightness == Brightness.dark
          ? SaldoBrandColors.accentGreenDark
          : SaldoBrandColors.accentGreenLight;
    }
    return brightness == Brightness.dark
        ? SaldoBrandColors.accentBlueDark
        : SaldoBrandColors.accentBlueLight;
  }
  return brightness == Brightness.dark
      ? const Color(0xff94A3B8)
      : const Color(0xff475569);
}

final Map<String, CardVisualTheme> _themesById = {
  for (final theme in cardVisualThemes) theme.id: theme,
};

CardVisualTheme cardVisualThemeById(String id) =>
    _themesById[id] ?? _themesById['osaldo']!;

/// Resolves the visual theme for a credit card.
///
/// Priority:
/// 1. Explicit [cardStyle] chosen by the user (unless `'auto'` or `null`).
/// 2. Black-tier detection from [name] (e.g. "Itaú Black", "Nubank Ultravioleta",
///    "Inter Black", "C6 Carbon", "Visa Infinite", "Elo Nanquim") — Black always
///    uses the satin-graphite Black finish.
/// 3. Bank detection from [name] (Nubank, Itaú, Inter, Bradesco, Santander, BB,
///    Caixa, BTG, C6, XP, Mercado Pago, PicPay, Neon, PagBank, Sicredi, Sicoob,
///    Will Bank, Next, Safra).
/// 4. Fallback to O Saldo forest green.
CardVisualTheme resolveCardVisualTheme({
  required String name,
  String? cardStyle,
}) {
  final explicit = cardStyle?.trim().toLowerCase();
  if (explicit != null &&
      explicit.isNotEmpty &&
      explicit != 'auto' &&
      _themesById.containsKey(explicit)) {
    return _themesById[explicit]!;
  }

  final normalized = _normalizeCardName(name);
  if (normalized.isEmpty) return cardVisualThemeById('osaldo');

  if (_isBlackTierName(normalized)) {
    return cardVisualThemeById('black');
  }

  final bankId = detectBankStyleId(normalized);
  if (bankId != null) return cardVisualThemeById(bankId);

  return cardVisualThemeById('osaldo');
}

bool _isBlackTierName(String normalized) {
  const blackKeywords = [
    'black',
    'ultravioleta',
    'infinite',
    'nanquim',
    'carbon',
    'the one',
    'centurion',
    'aeternum',
    'ultrablue',
    'dux',
    'altus',
  ];
  return blackKeywords.any((keyword) => _containsToken(normalized, keyword));
}

String? detectBankStyleId(String rawName) {
  final normalized = _normalizeCardName(rawName);
  if (normalized.isEmpty) return null;

  if (_containsToken(normalized, 'nubank') ||
      _containsToken(normalized, 'roxinho') ||
      _containsToken(normalized, 'nu')) {
    return 'nubank';
  }
  if (_containsToken(normalized, 'itau') ||
      _containsToken(normalized, 'personnalite') ||
      _containsToken(normalized, 'uniclass') ||
      _containsToken(normalized, 'credicard') ||
      _containsToken(normalized, 'iti')) {
    return 'itau';
  }
  if (_containsToken(normalized, 'inter')) {
    return 'inter';
  }
  if (_containsToken(normalized, 'bradesco') ||
      _containsToken(normalized, 'bradescard')) {
    return 'bradesco';
  }
  if (_containsToken(normalized, 'santander') ||
      _containsToken(normalized, 'santander sx')) {
    return 'santander';
  }
  if (_containsToken(normalized, 'banco do brasil') ||
      _containsToken(normalized, 'ourocard') ||
      _containsToken(normalized, 'bb')) {
    return 'bb';
  }
  if (_containsToken(normalized, 'caixa') ||
      _containsToken(normalized, 'cef')) {
    return 'caixa';
  }
  if (_containsToken(normalized, 'btg') ||
      _containsToken(normalized, 'pactual')) {
    return 'btg';
  }
  if (_containsToken(normalized, 'c6')) {
    return 'c6';
  }
  if (_containsToken(normalized, 'xp')) {
    return 'xp';
  }
  if (_containsToken(normalized, 'mercado pago') ||
      _containsToken(normalized, 'mercadopago') ||
      _containsToken(normalized, 'meli')) {
    return 'mercadopago';
  }
  if (_containsToken(normalized, 'picpay') ||
      _containsToken(normalized, 'pic pay')) {
    return 'picpay';
  }
  if (_containsToken(normalized, 'neon')) {
    return 'neon';
  }
  if (_containsToken(normalized, 'pagbank') ||
      _containsToken(normalized, 'pagseguro')) {
    return 'pagbank';
  }
  if (_containsToken(normalized, 'sicredi')) {
    return 'sicredi';
  }
  if (_containsToken(normalized, 'sicoob')) {
    return 'sicoob';
  }
  if (_containsToken(normalized, 'will') ||
      _containsToken(normalized, 'willbank')) {
    return 'will';
  }
  if (_containsToken(normalized, 'next')) {
    return 'next';
  }
  if (_containsToken(normalized, 'safra')) {
    return 'safra';
  }
  return null;
}

String _normalizeCardName(String value) => value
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
    .replaceAll(RegExp(r'[^a-z0-9]+'), ' ')
    .trim();

bool _containsToken(String normalized, String phrase) {
  final padded = ' $normalized ';
  return padded.contains(' $phrase ');
}

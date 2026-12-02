import 'package:flutter/material.dart';

/// Paleta fiel à versão web (theme.css):
/// Tons de verde, bege quente, branco puro e cinza claro com alto contraste (18 a 60 anos).
class OsaldoColors {
  OsaldoColors._();

  static const Color green900 = Color(0xFF16382B);
  static const Color green800 = Color(0xFF1E4D3A);
  static const Color green700 = Color(0xFF2A664D);
  static const Color green600 = Color(0xFF357C5E);
  static const Color green200 = Color(0xFFC8DFD4);
  static const Color green100 = Color(0xFFE6F1EB);
  static const Color green50 = Color(0xFFF2F8F5);

  static const Color beige300 = Color(0xFFD5CBB8);
  static const Color beige200 = Color(0xFFE6DFD1);
  static const Color beige100 = Color(0xFFF2EDE2);
  static const Color beige50 = Color(0xFFF7F4EC);

  static const Color white = Color(0xFFFFFFFF);
  static const Color offWhite = Color(0xFFFCFBF8);

  static const Color gray100 = Color(0xFFF2F3F1);
  static const Color gray200 = Color(0xFFE3E5E2);
  static const Color gray300 = Color(0xFFCBD0CB);
  static const Color muted = Color(0xFF4C5A53);
  static const Color gray800 = Color(0xFF24302A);
  static const Color ink = Color(0xFF17221C);

  static const Color income = Color(0xFF1D6B47);
  static const Color incomeBg = Color(0xFFE7F4ED);
  static const Color expense = Color(0xFF9D382C);
  static const Color expenseBg = Color(0xFFF9EAE8);
  static const Color warning = Color(0xFF8A5610);
  static const Color warningBg = Color(0xFFFBF2E1);
}

const List<FontFeature> tabularNumbers = <FontFeature>[
  FontFeature.tabularFigures(),
];

const List<BoxShadow> osaldoCardShadow = <BoxShadow>[
  BoxShadow(
    color: Color(0x0D16382B), // rgba(22, 56, 43, 0.05)
    blurRadius: 8,
    offset: Offset(0, 2),
  ),
];

const List<BoxShadow> osaldoElevatedShadow = <BoxShadow>[
  BoxShadow(
    color: Color(0x1416382B), // rgba(22, 56, 43, 0.08)
    blurRadius: 24,
    offset: Offset(0, 8),
  ),
];

/// Container padrão igual ao `.card` da versão web (branco puro + borda bege + sombra leve).
class OsaldoCard extends StatelessWidget {
  const OsaldoCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(24),
    this.color = OsaldoColors.white,
    this.borderColor = OsaldoColors.beige200,
    this.radius = 16,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color color;
  final Color borderColor;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: borderColor),
        boxShadow: color == OsaldoColors.white ? osaldoCardShadow : null,
      ),
      padding: padding,
      child: child,
    );
  }
}

/// Controle segmentado fiel ao `.segmented` da versão web:
/// trilho bege claro (#F2EDE2) + item ativo branco puro (#FFFFFF) sem tint azulado do Material 3.
class OsaldoSegmented<T> extends StatelessWidget {
  const OsaldoSegmented({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final T value;
  final List<({T value, String label, bool enabled})> options;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: OsaldoColors.beige100,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: OsaldoColors.beige200),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: options.map((opt) {
          final active = opt.value == value;
          return InkWell(
            onTap: opt.enabled ? () => onChanged(opt.value) : null,
            borderRadius: BorderRadius.circular(8),
            child: Container(
              constraints: const BoxConstraints(minHeight: 40),
              padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
              decoration: BoxDecoration(
                color: active ? OsaldoColors.white : Colors.transparent,
                borderRadius: BorderRadius.circular(8),
                boxShadow: active ? osaldoCardShadow : null,
              ),
              child: Center(
                child: Text(
                  opt.label,
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w600,
                    color: !opt.enabled
                        ? OsaldoColors.gray300
                        : active
                            ? OsaldoColors.green900
                            : OsaldoColors.muted,
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

/// Badge pílula limpa igual ao `.badge` da versão web.
class OsaldoBadge extends StatelessWidget {
  const OsaldoBadge({
    super.key,
    required this.label,
    this.backgroundColor = OsaldoColors.beige100,
    this.borderColor = OsaldoColors.beige300,
    this.textColor = OsaldoColors.green900,
    this.icon,
  });

  final String label;
  final Color backgroundColor;
  final Color? borderColor;
  final Color textColor;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(999),
        border: borderColor != null ? Border.all(color: borderColor!) : null,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          if (icon != null) ...<Widget>[
            Icon(icon, size: 15, color: textColor),
            const SizedBox(width: 6),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w600,
              color: textColor,
            ),
          ),
        ],
      ),
    );
  }
}

ThemeData buildOsaldoTheme() {
  // ColorScheme explícito (sem fromSeed!) para manter exatamente o branco, bege e verde da versão web.
  const colorScheme = ColorScheme(
    brightness: Brightness.light,
    primary: OsaldoColors.green800,
    onPrimary: OsaldoColors.white,
    primaryContainer: OsaldoColors.green100,
    onPrimaryContainer: OsaldoColors.green900,
    secondary: OsaldoColors.green700,
    onSecondary: OsaldoColors.white,
    secondaryContainer: OsaldoColors.beige100,
    onSecondaryContainer: OsaldoColors.green900,
    tertiary: OsaldoColors.green600,
    onTertiary: OsaldoColors.white,
    error: OsaldoColors.expense,
    onError: OsaldoColors.white,
    errorContainer: OsaldoColors.expenseBg,
    onErrorContainer: OsaldoColors.expense,
    surface: OsaldoColors.white,
    onSurface: OsaldoColors.ink,
    surfaceContainerHighest: OsaldoColors.beige100,
    onSurfaceVariant: OsaldoColors.muted,
    outline: OsaldoColors.beige300,
    outlineVariant: OsaldoColors.beige200,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: OsaldoColors.beige50,
    canvasColor: OsaldoColors.white,
    textTheme: const TextTheme(
      headlineMedium: TextStyle(
        fontFamily: 'Georgia',
        fontSize: 28,
        fontWeight: FontWeight.w700,
        color: OsaldoColors.green900,
        height: 1.2,
      ),
      titleLarge: TextStyle(
        fontSize: 19,
        fontWeight: FontWeight.w700,
        color: OsaldoColors.green900,
      ),
      titleMedium: TextStyle(
        fontSize: 16.5,
        fontWeight: FontWeight.w600,
        color: OsaldoColors.ink,
      ),
      bodyLarge: TextStyle(
        fontSize: 16,
        color: OsaldoColors.ink,
        height: 1.5,
      ),
      bodyMedium: TextStyle(
        fontSize: 15.5,
        color: OsaldoColors.ink,
        height: 1.5,
      ),
      bodySmall: TextStyle(
        fontSize: 14.5,
        color: OsaldoColors.muted,
        height: 1.45,
      ),
      labelLarge: TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w600,
      ),
    ),
    cardTheme: CardThemeData(
      color: OsaldoColors.white,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: OsaldoColors.beige200),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: OsaldoColors.white,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: const BorderSide(color: OsaldoColors.beige200),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: OsaldoColors.green800,
        foregroundColor: OsaldoColors.white,
        disabledBackgroundColor: OsaldoColors.green800.withValues(alpha: 0.45),
        disabledForegroundColor: OsaldoColors.white,
        elevation: 0,
        minimumSize: const Size(0, 46),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        textStyle: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: OsaldoColors.green900,
        backgroundColor: OsaldoColors.white,
        side: const BorderSide(color: OsaldoColors.beige300, width: 1.1),
        minimumSize: const Size(0, 46),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        textStyle: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: OsaldoColors.green900,
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: OsaldoColors.beige100,
      surfaceTintColor: Colors.transparent,
      side: const BorderSide(color: OsaldoColors.beige300),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
      labelStyle: const TextStyle(
        fontSize: 13.5,
        fontWeight: FontWeight.w600,
        color: OsaldoColors.green900,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: OsaldoColors.offWhite,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      labelStyle: const TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w600,
        color: OsaldoColors.green900,
      ),
      hintStyle: const TextStyle(fontSize: 15, color: OsaldoColors.muted),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OsaldoColors.beige300, width: 1.4),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OsaldoColors.beige300, width: 1.4),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OsaldoColors.green700, width: 1.8),
      ),
    ),
    navigationBarTheme: const NavigationBarThemeData(
      backgroundColor: OsaldoColors.white,
      surfaceTintColor: Colors.transparent,
      indicatorColor: OsaldoColors.green100,
    ),
    dividerTheme: const DividerThemeData(
      color: OsaldoColors.gray200,
      thickness: 1,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: OsaldoColors.green900,
      contentTextStyle: const TextStyle(
        color: OsaldoColors.white,
        fontSize: 15,
        fontWeight: FontWeight.w500,
      ),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
  );
}

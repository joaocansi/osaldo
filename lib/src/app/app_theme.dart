import 'package:flutter/material.dart';

/// Paleta O Saldo: Verde, Bege, Branco e Cinza Claro com contraste alto (18 a 60 anos).
class OsaldoColors {
  OsaldoColors._();

  static const Color green900 = Color(0xFF16382B);
  static const Color green800 = Color(0xFF1E4D3A);
  static const Color green700 = Color(0xFF2A664D);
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
  static const Color muted = Color(0xFF4C5A53);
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

ThemeData buildOsaldoTheme() {
  final colorScheme = ColorScheme.fromSeed(
    seedColor: OsaldoColors.green800,
    primary: OsaldoColors.green800,
    onPrimary: OsaldoColors.white,
    secondary: OsaldoColors.green700,
    onSecondary: OsaldoColors.white,
    surface: OsaldoColors.white,
    onSurface: OsaldoColors.ink,
    error: OsaldoColors.expense,
    onError: OsaldoColors.white,
    brightness: Brightness.light,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: OsaldoColors.beige50,
    textTheme: const TextTheme(
      headlineMedium: TextStyle(
        fontSize: 26,
        fontWeight: FontWeight.w700,
        color: OsaldoColors.green900,
        height: 1.25,
      ),
      titleLarge: TextStyle(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: OsaldoColors.green900,
      ),
      titleMedium: TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w600,
        color: OsaldoColors.ink,
      ),
      bodyLarge: TextStyle(
        fontSize: 16,
        color: OsaldoColors.ink,
        height: 1.45,
      ),
      bodyMedium: TextStyle(
        fontSize: 15,
        color: OsaldoColors.ink,
        height: 1.45,
      ),
      bodySmall: TextStyle(
        fontSize: 14,
        color: OsaldoColors.muted,
        height: 1.4,
      ),
      labelLarge: TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w600,
      ),
    ),
    cardTheme: CardThemeData(
      color: OsaldoColors.white,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: OsaldoColors.beige200),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: OsaldoColors.green800,
        foregroundColor: OsaldoColors.white,
        minimumSize: const Size(0, 48),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: OsaldoColors.green900,
        backgroundColor: OsaldoColors.white,
        side: const BorderSide(color: OsaldoColors.beige300, width: 1.2),
        minimumSize: const Size(0, 48),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: OsaldoColors.offWhite,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      labelStyle: const TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w600,
        color: OsaldoColors.green900,
      ),
      hintStyle: const TextStyle(fontSize: 15, color: OsaldoColors.muted),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: OsaldoColors.beige300, width: 1.3),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: OsaldoColors.beige300, width: 1.3),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: OsaldoColors.green700, width: 2),
      ),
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
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
  );
}

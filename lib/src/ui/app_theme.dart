import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:flutter/material.dart';

import 'widgets/saldo_mark.dart';

abstract final class AppTheme {
  static ThemeData build(Brightness brightness, {TargetPlatform? platform}) {
    final target = platform ?? defaultTargetPlatform;
    final windows = target == TargetPlatform.windows;
    final light = brightness == Brightness.light;
    final scheme = _brandScheme(brightness);
    final background = light
        ? SaldoBrandColors.beige50
        : SaldoBrandColors.darkCanvas;
    final surface = light
        ? SaldoBrandColors.white
        : SaldoBrandColors.darkSurface;
    final inputFill = light
        ? SaldoBrandColors.white
        : SaldoBrandColors.darkSurfaceHigh;
    final cardBorderColor = light
        ? SaldoBrandColors.beige200
        : SaldoBrandColors.darkBorder;
    final inputBorderColor = light
        ? SaldoBrandColors.beige300
        : SaldoBrandColors.darkBorder;
    final focusAccent = light
        ? SaldoBrandColors.accentBlueLight
        : SaldoBrandColors.accentBlueDark;
    final inputBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(11),
      borderSide: BorderSide(color: inputBorderColor),
    );
    final buttonShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
    );
    final buttonOverlay = _interactiveOverlay(scheme.onPrimary, windows);
    final surfaceOverlay = _interactiveOverlay(scheme.onSurface, windows);

    final baseTextTheme = light
        ? Typography.material2021().black
        : Typography.material2021().white;
    final headingColor = light
        ? SaldoBrandColors.ink
        : SaldoBrandColors.sageDark;
    final textTheme = baseTextTheme
        .copyWith(
          displaySmall: TextStyle(
            fontSize: 30,
            fontWeight: FontWeight.w800,
            color: headingColor,
            letterSpacing: -0.7,
          ),
          headlineMedium: TextStyle(
            fontSize: 26,
            fontWeight: FontWeight.w800,
            color: headingColor,
            letterSpacing: -0.55,
          ),
          headlineSmall: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w700,
            color: headingColor,
            letterSpacing: -0.4,
          ),
          titleLarge: TextStyle(
            fontSize: 19,
            fontWeight: FontWeight.w700,
            color: scheme.onSurface,
            letterSpacing: -0.3,
          ),
          titleMedium: TextStyle(
            fontSize: 16.5,
            fontWeight: FontWeight.w600,
            color: scheme.onSurface,
            letterSpacing: -0.15,
          ),
          titleSmall: TextStyle(
            fontSize: 14.5,
            fontWeight: FontWeight.w600,
            color: scheme.onSurface,
          ),
          bodyLarge: TextStyle(
            fontSize: 15.5,
            height: 1.48,
            color: scheme.onSurface,
          ),
          bodyMedium: TextStyle(
            fontSize: 14.5,
            height: 1.48,
            color: scheme.onSurface,
          ),
          bodySmall: TextStyle(
            fontSize: 13,
            height: 1.42,
            color: scheme.onSurfaceVariant,
          ),
          labelLarge: TextStyle(
            fontSize: 14.5,
            fontWeight: FontWeight.w600,
            color: scheme.onSurface,
          ),
          labelMedium: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: scheme.onSurfaceVariant,
          ),
          labelSmall: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: scheme.onSurfaceVariant,
          ),
        )
        .apply(bodyColor: scheme.onSurface, displayColor: headingColor);

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      textTheme: textTheme,
      scaffoldBackgroundColor: background,
      canvasColor: surface,
      focusColor: focusAccent.withValues(alpha: windows ? .14 : .12),
      hoverColor: scheme.onSurface.withValues(alpha: windows ? .05 : .04),
      splashColor: scheme.onSurface.withValues(alpha: .07),
      extensions: [FinanceColors.forPlatform(target, brightness)],
      appBarTheme: AppBarTheme(
        backgroundColor: light ? SaldoBrandColors.beige50 : background,
        foregroundColor: scheme.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        elevation: light ? 0.5 : 0,
        shadowColor: light
            ? const Color(0xff0F172A).withValues(alpha: .08)
            : Colors.transparent,
        color: surface,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          side: BorderSide(
            color: light
                ? SaldoBrandColors.beige200.withValues(alpha: .85)
                : SaldoBrandColors.darkBorder,
          ),
          borderRadius: BorderRadius.circular(14),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 8,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: cardBorderColor),
        ),
      ),
      popupMenuTheme: PopupMenuThemeData(
        position: PopupMenuPosition.under,
        color: surface,
        surfaceTintColor: Colors.transparent,
        elevation: windows ? 4 : 8,
        shape: RoundedRectangleBorder(
          side: BorderSide(color: cardBorderColor),
          borderRadius: BorderRadius.circular(12),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: inputFill,
        isDense: false,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 13,
        ),
        labelStyle: TextStyle(fontSize: 14, color: scheme.onSurfaceVariant),
        hintStyle: TextStyle(
          fontSize: 14,
          color: scheme.onSurfaceVariant.withValues(alpha: .78),
        ),
        focusColor: focusAccent.withValues(alpha: .06),
        hoverColor: scheme.onSurface.withValues(alpha: windows ? .04 : .03),
        border: inputBorder,
        enabledBorder: inputBorder,
        focusedBorder: inputBorder.copyWith(
          borderSide: BorderSide(color: focusAccent, width: 1.5),
        ),
        errorBorder: inputBorder.copyWith(
          borderSide: BorderSide(color: scheme.error, width: 1.3),
        ),
        focusedErrorBorder: inputBorder.copyWith(
          borderSide: BorderSide(color: scheme.error, width: 1.7),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: light
            ? SaldoBrandColors.white
            : SaldoBrandColors.darkSurface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        side: WidgetStateBorderSide.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return BorderSide.none;
          }
          return BorderSide(color: cardBorderColor);
        }),
        selectedColor: light ? SaldoBrandColors.ink : SaldoBrandColors.sageDark,
        checkmarkColor: scheme.onPrimary,
        labelStyle: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: WidgetStateColor.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return scheme.onPrimary;
            }
            return scheme.onSurface;
          }),
        ),
        secondaryLabelStyle: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: scheme.onPrimary,
        ),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
          ),
          side: WidgetStatePropertyAll(BorderSide(color: cardBorderColor)),
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return light
                  ? SaldoBrandColors.white
                  : SaldoBrandColors.darkSurfaceHigh;
            }
            return light
                ? SaldoBrandColors.beige100
                : SaldoBrandColors.darkSurface;
          }),
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return light ? SaldoBrandColors.ink : SaldoBrandColors.sageDark;
            }
            return scheme.onSurfaceVariant;
          }),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStatePropertyAll(scheme.primary),
          foregroundColor: WidgetStatePropertyAll(scheme.onPrimary),
          minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 16, vertical: 0),
          ),
          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          visualDensity: VisualDensity.standard,
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
          ),
          shape: WidgetStatePropertyAll(buttonShape),
          overlayColor: buttonOverlay,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: ButtonStyle(
          foregroundColor: WidgetStatePropertyAll(scheme.onSurface),
          side: WidgetStatePropertyAll(BorderSide(color: cardBorderColor)),
          minimumSize: const WidgetStatePropertyAll(Size(0, 40)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 15, vertical: 0),
          ),
          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          visualDensity: VisualDensity.standard,
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
          ),
          shape: WidgetStatePropertyAll(buttonShape),
          overlayColor: surfaceOverlay,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: ButtonStyle(
          foregroundColor: WidgetStatePropertyAll(focusAccent),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
          ),
          shape: WidgetStatePropertyAll(buttonShape),
          overlayColor: surfaceOverlay,
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: ButtonStyle(
          shape: const WidgetStatePropertyAll(CircleBorder()),
          overlayColor: surfaceOverlay,
        ),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: scheme.primary,
        foregroundColor: scheme.onPrimary,
        elevation: 2,
        focusElevation: 3,
        hoverElevation: 4,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: light
            ? SaldoBrandColors.ink
            : SaldoBrandColors.darkSurfaceHigh,
        contentTextStyle: const TextStyle(
          color: SaldoBrandColors.sageDark,
          fontSize: 13.5,
        ),
        actionTextColor: SaldoBrandColors.accentBlueDark,
        behavior: SnackBarBehavior.floating,
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
      ),
      listTileTheme: ListTileThemeData(
        selectedColor: scheme.onSurface,
        iconColor: scheme.onSurfaceVariant,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      dividerTheme: DividerThemeData(color: cardBorderColor, thickness: 1),
      navigationBarTheme: NavigationBarThemeData(
        height: 68,
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        indicatorColor: scheme.primaryContainer,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return IconThemeData(color: focusAccent, size: 22);
          }
          return IconThemeData(color: scheme.onSurfaceVariant, size: 22);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11.5,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? focusAccent : scheme.onSurfaceVariant,
          );
        }),
      ),
    );
  }

  static WidgetStateProperty<Color?> _interactiveOverlay(
    Color color,
    bool windows,
  ) => WidgetStateProperty.resolveWith((states) {
    if (states.contains(WidgetState.disabled)) return null;
    if (states.contains(WidgetState.pressed)) {
      return color.withValues(alpha: .12);
    }
    if (states.contains(WidgetState.focused)) {
      return color.withValues(alpha: windows ? .10 : .08);
    }
    if (states.contains(WidgetState.hovered)) {
      return color.withValues(alpha: windows ? .06 : .05);
    }
    return null;
  });

  /// Explicit matte neutral ColorScheme (no `fromSeed`) so cards stay pure
  /// architectural white on light mode and clean obsidian graphite on dark mode
  /// without any Material 3 tint washout or blue luminescence.
  static ColorScheme _brandScheme(Brightness brightness) {
    if (brightness == Brightness.light) {
      return const ColorScheme(
        brightness: Brightness.light,
        primary: SaldoBrandColors.forest,
        onPrimary: SaldoBrandColors.white,
        primaryContainer: SaldoBrandColors.sageSoft,
        onPrimaryContainer: SaldoBrandColors.accentBlueLight,
        secondary: SaldoBrandColors.accentBlueLight,
        onSecondary: SaldoBrandColors.white,
        secondaryContainer: SaldoBrandColors.beige100,
        onSecondaryContainer: SaldoBrandColors.ink,
        tertiary: SaldoBrandColors.accentAmberLight,
        onTertiary: SaldoBrandColors.white,
        tertiaryContainer: Color(0xffFEF3C7),
        onTertiaryContainer: Color(0xff78350F),
        error: SaldoBrandColors.accentRedLight,
        onError: SaldoBrandColors.white,
        errorContainer: Color(0xffFEE2E2),
        onErrorContainer: Color(0xff7F1D1D),
        surface: SaldoBrandColors.white,
        onSurface: SaldoBrandColors.ink,
        surfaceDim: SaldoBrandColors.beige200,
        surfaceBright: SaldoBrandColors.white,
        surfaceContainerLowest: SaldoBrandColors.white,
        surfaceContainerLow: SaldoBrandColors.offWhite,
        surfaceContainer: SaldoBrandColors.beige100,
        surfaceContainerHigh: SaldoBrandColors.gray100,
        surfaceContainerHighest: SaldoBrandColors.gray200,
        onSurfaceVariant: SaldoBrandColors.muted,
        outline: SaldoBrandColors.beige300,
        outlineVariant: SaldoBrandColors.beige200,
        shadow: Color(0xff0F172A),
        scrim: Color(0xff000000),
        inverseSurface: SaldoBrandColors.ink,
        onInverseSurface: SaldoBrandColors.white,
        inversePrimary: SaldoBrandColors.accentBlueDark,
        surfaceTint: Colors.transparent,
      );
    }

    return const ColorScheme(
      brightness: Brightness.dark,
      primary: SaldoBrandColors.sageDark,
      onPrimary: SaldoBrandColors.darkCanvas,
      primaryContainer: SaldoBrandColors.sageDarkContainer,
      onPrimaryContainer: SaldoBrandColors.sageDark,
      secondary: SaldoBrandColors.accentBlueDark,
      onSecondary: SaldoBrandColors.darkCanvas,
      secondaryContainer: Color(0xff1A2233),
      onSecondaryContainer: SaldoBrandColors.sageDark,
      tertiary: SaldoBrandColors.accentAmberDark,
      onTertiary: SaldoBrandColors.darkCanvas,
      tertiaryContainer: Color(0xff2E2414),
      onTertiaryContainer: Color(0xffFDE68A),
      error: SaldoBrandColors.accentRedDark,
      onError: Color(0xff2B0F10),
      errorContainer: Color(0xff33191B),
      onErrorContainer: Color(0xffFECACA),
      surface: SaldoBrandColors.darkSurface,
      onSurface: SaldoBrandColors.sageDark,
      surfaceDim: SaldoBrandColors.darkSidebar,
      surfaceBright: Color(0xff222733),
      surfaceContainerLowest: SaldoBrandColors.darkSidebar,
      surfaceContainerLow: Color(0xff11141B),
      surfaceContainer: SaldoBrandColors.darkSurfaceHigh,
      surfaceContainerHigh: Color(0xff1F2430),
      surfaceContainerHighest: SaldoBrandColors.darkBorder,
      onSurfaceVariant: SaldoBrandColors.darkMuted,
      outline: Color(0xff323846),
      outlineVariant: SaldoBrandColors.darkBorder,
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: SaldoBrandColors.sageDark,
      onInverseSurface: SaldoBrandColors.ink,
      inversePrimary: SaldoBrandColors.forest,
      surfaceTint: Colors.transparent,
    );
  }
}

@immutable
class FinanceColors extends ThemeExtension<FinanceColors> {
  const FinanceColors({
    required this.income,
    required this.expense,
    required this.transfer,
    required this.warning,
    required this.installment,
    required this.food,
    required this.leisure,
  });

  final Color income;
  final Color expense;
  final Color transfer;
  final Color warning;
  final Color installment;
  final Color food;
  final Color leisure;

  static FinanceColors of(BuildContext context) =>
      Theme.of(context).extension<FinanceColors>()!;

  factory FinanceColors.forPlatform(
    TargetPlatform platform,
    Brightness brightness,
  ) {
    final dark = brightness == Brightness.dark;
    return FinanceColors(
      income: dark
          ? SaldoBrandColors.accentGreenDark
          : SaldoBrandColors.accentGreenLight,
      expense: dark
          ? SaldoBrandColors.accentRedDark
          : SaldoBrandColors.accentRedLight,
      transfer: dark
          ? SaldoBrandColors.accentBlueDark
          : SaldoBrandColors.accentBlueLight,
      warning: dark
          ? SaldoBrandColors.accentAmberDark
          : SaldoBrandColors.accentAmberLight,
      installment: dark
          ? SaldoBrandColors.accentBlueDark
          : SaldoBrandColors.accentBlueLight,
      food: dark
          ? SaldoBrandColors.accentAmberDark
          : SaldoBrandColors.accentAmberLight,
      leisure: dark ? const Color(0xff94A3B8) : const Color(0xff475569),
    );
  }

  @override
  FinanceColors copyWith({
    Color? income,
    Color? expense,
    Color? transfer,
    Color? warning,
    Color? installment,
    Color? food,
    Color? leisure,
  }) => FinanceColors(
    income: income ?? this.income,
    expense: expense ?? this.expense,
    transfer: transfer ?? this.transfer,
    warning: warning ?? this.warning,
    installment: installment ?? this.installment,
    food: food ?? this.food,
    leisure: leisure ?? this.leisure,
  );

  @override
  FinanceColors lerp(covariant FinanceColors? other, double t) {
    if (other == null) return this;
    return FinanceColors(
      income: Color.lerp(income, other.income, t)!,
      expense: Color.lerp(expense, other.expense, t)!,
      transfer: Color.lerp(transfer, other.transfer, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      installment: Color.lerp(installment, other.installment, t)!,
      food: Color.lerp(food, other.food, t)!,
      leisure: Color.lerp(leisure, other.leisure, t)!,
    );
  }
}

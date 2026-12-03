import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart' show defaultTargetPlatform;

import '../core/presentation/widgets/saldo_mark.dart';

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
        ? SaldoBrandColors.offWhite
        : SaldoBrandColors.darkSurfaceHigh;
    final cardBorderColor = light
        ? SaldoBrandColors.beige200
        : SaldoBrandColors.darkBorder;
    final inputBorderColor = light
        ? SaldoBrandColors.beige300
        : SaldoBrandColors.darkBorder;
    final inputBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: BorderSide(color: inputBorderColor),
    );
    final buttonShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
    );
    final buttonOverlay = _interactiveOverlay(scheme.onPrimary, windows);
    final surfaceOverlay = _interactiveOverlay(scheme.primary, windows);

    final baseTextTheme = light
        ? Typography.material2021().black
        : Typography.material2021().white;
    final headingColor = light
        ? SaldoBrandColors.forestDeep
        : SaldoBrandColors.beige50;
    final textTheme = baseTextTheme
        .copyWith(
          displaySmall: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 30,
            fontWeight: FontWeight.w700,
            color: headingColor,
            letterSpacing: -0.5,
          ),
          headlineMedium: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 26,
            fontWeight: FontWeight.w700,
            color: headingColor,
            letterSpacing: -0.4,
          ),
          headlineSmall: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 22,
            fontWeight: FontWeight.w700,
            color: headingColor,
            letterSpacing: -0.3,
          ),
          titleLarge: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w700,
            color: scheme.onSurface,
            letterSpacing: -0.25,
          ),
          titleMedium: TextStyle(
            fontSize: 16.5,
            fontWeight: FontWeight.w600,
            color: scheme.onSurface,
          ),
          titleSmall: TextStyle(
            fontSize: 14.5,
            fontWeight: FontWeight.w600,
            color: scheme.onSurface,
          ),
          bodyLarge: TextStyle(
            fontSize: 15.5,
            height: 1.45,
            color: scheme.onSurface,
          ),
          bodyMedium: TextStyle(
            fontSize: 14.5,
            height: 1.45,
            color: scheme.onSurface,
          ),
          bodySmall: TextStyle(
            fontSize: 13,
            height: 1.4,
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
        .apply(
          bodyColor: scheme.onSurface,
          displayColor: headingColor,
        );

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      textTheme: textTheme,
      scaffoldBackgroundColor: background,
      canvasColor: surface,
      focusColor: scheme.primary.withValues(alpha: windows ? .12 : .10),
      hoverColor: scheme.primary.withValues(alpha: windows ? .08 : .06),
      splashColor: scheme.primary.withValues(alpha: .10),
      extensions: [FinanceColors.forPlatform(target, brightness)],
      appBarTheme: AppBarTheme(
        backgroundColor: light ? SaldoBrandColors.offWhite : background,
        foregroundColor: scheme.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: surface,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          side: BorderSide(color: cardBorderColor),
          borderRadius: BorderRadius.circular(16),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 8,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: cardBorderColor),
        ),
      ),
      popupMenuTheme: PopupMenuThemeData(
        color: surface,
        surfaceTintColor: Colors.transparent,
        elevation: windows ? 5 : 8,
        shape: RoundedRectangleBorder(
          side: BorderSide(color: cardBorderColor),
          borderRadius: BorderRadius.circular(14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: inputFill,
        isDense: false,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 14,
        ),
        labelStyle: TextStyle(fontSize: 14.5, color: scheme.onSurfaceVariant),
        hintStyle: TextStyle(
          fontSize: 14.5,
          color: scheme.onSurfaceVariant.withValues(alpha: .78),
        ),
        focusColor: scheme.primary.withValues(alpha: .06),
        hoverColor: scheme.primary.withValues(alpha: windows ? .05 : .04),
        border: inputBorder,
        enabledBorder: inputBorder,
        focusedBorder: inputBorder.copyWith(
          borderSide: BorderSide(
            color: light ? SaldoBrandColors.moss : SaldoBrandColors.sageDark,
            width: 1.6,
          ),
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
        side: BorderSide(color: cardBorderColor),
        selectedColor: scheme.primaryContainer,
        labelStyle: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: scheme.onSurface,
        ),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          side: WidgetStatePropertyAll(BorderSide(color: cardBorderColor)),
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return light
                  ? SaldoBrandColors.white
                  : SaldoBrandColors.sageDarkContainer;
            }
            return light
                ? SaldoBrandColors.beige100
                : SaldoBrandColors.darkSurfaceHigh;
          }),
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return light
                  ? SaldoBrandColors.forestDeep
                  : SaldoBrandColors.beige50;
            }
            return scheme.onSurfaceVariant;
          }),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStatePropertyAll(scheme.primary),
          foregroundColor: WidgetStatePropertyAll(scheme.onPrimary),
          minimumSize: const WidgetStatePropertyAll(Size(0, 44)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 18, vertical: 11),
          ),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600),
          ),
          shape: WidgetStatePropertyAll(buttonShape),
          overlayColor: buttonOverlay,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: ButtonStyle(
          foregroundColor: WidgetStatePropertyAll(scheme.primary),
          side: WidgetStatePropertyAll(
            BorderSide(
              color: light
                  ? SaldoBrandColors.sageBorder
                  : SaldoBrandColors.darkBorder,
            ),
          ),
          minimumSize: const WidgetStatePropertyAll(Size(0, 44)),
          padding: const WidgetStatePropertyAll(
            EdgeInsets.symmetric(horizontal: 16, vertical: 11),
          ),
          textStyle: const WidgetStatePropertyAll(
            TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600),
          ),
          shape: WidgetStatePropertyAll(buttonShape),
          overlayColor: surfaceOverlay,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: ButtonStyle(
          foregroundColor: WidgetStatePropertyAll(scheme.primary),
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
            ? SaldoBrandColors.forestDeep
            : SaldoBrandColors.darkSurfaceHigh,
        contentTextStyle: const TextStyle(
          color: SaldoBrandColors.beige50,
          fontSize: 14,
        ),
        actionTextColor: SaldoBrandColors.sageDark,
        behavior: SnackBarBehavior.floating,
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
      ),
      listTileTheme: ListTileThemeData(
        selectedColor: scheme.onPrimaryContainer,
        iconColor: scheme.onSurfaceVariant,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      dividerTheme: DividerThemeData(color: cardBorderColor),
      navigationBarTheme: NavigationBarThemeData(
        height: 68,
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        indicatorColor: scheme.primaryContainer,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return IconThemeData(color: scheme.primary, size: 22);
          }
          return IconThemeData(color: scheme.onSurfaceVariant, size: 22);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 12,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? scheme.primary : scheme.onSurfaceVariant,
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
      return color.withValues(alpha: .14);
    }
    if (states.contains(WidgetState.focused)) {
      return color.withValues(alpha: windows ? .12 : .10);
    }
    if (states.contains(WidgetState.hovered)) {
      return color.withValues(alpha: windows ? .08 : .07);
    }
    return null;
  });

  /// Explicit color scheme (no `fromSeed`) to keep cards crisp pure white
  /// without Material 3 surface-tint washout.
  static ColorScheme _brandScheme(Brightness brightness) {
    if (brightness == Brightness.light) {
      return const ColorScheme(
        brightness: Brightness.light,
        primary: SaldoBrandColors.forest,
        onPrimary: SaldoBrandColors.white,
        primaryContainer: SaldoBrandColors.sageSoft,
        onPrimaryContainer: SaldoBrandColors.forestDeep,
        secondary: SaldoBrandColors.moss,
        onSecondary: SaldoBrandColors.white,
        secondaryContainer: SaldoBrandColors.beige100,
        onSecondaryContainer: SaldoBrandColors.ink,
        tertiary: Color(0xff8A5610),
        onTertiary: SaldoBrandColors.white,
        tertiaryContainer: Color(0xffFBF2E1),
        onTertiaryContainer: Color(0xff5C3705),
        error: Color(0xff9D382C),
        onError: SaldoBrandColors.white,
        errorContainer: Color(0xffF9EAE8),
        onErrorContainer: Color(0xff6B2118),
        surface: SaldoBrandColors.white,
        onSurface: SaldoBrandColors.ink,
        surfaceDim: SaldoBrandColors.beige200,
        surfaceBright: SaldoBrandColors.white,
        surfaceContainerLowest: SaldoBrandColors.white,
        surfaceContainerLow: SaldoBrandColors.beige50,
        surfaceContainer: SaldoBrandColors.beige100,
        surfaceContainerHigh: SaldoBrandColors.gray100,
        surfaceContainerHighest: SaldoBrandColors.beige200,
        onSurfaceVariant: SaldoBrandColors.muted,
        outline: SaldoBrandColors.beige300,
        outlineVariant: SaldoBrandColors.beige200,
        shadow: Color(0xff16382B),
        scrim: Color(0xff000000),
        inverseSurface: SaldoBrandColors.forestDeep,
        onInverseSurface: SaldoBrandColors.beige50,
        inversePrimary: SaldoBrandColors.sageDark,
        surfaceTint: Colors.transparent,
      );
    }

    return const ColorScheme(
      brightness: Brightness.dark,
      primary: SaldoBrandColors.sageDark,
      onPrimary: SaldoBrandColors.darkCanvas,
      primaryContainer: SaldoBrandColors.sageDarkContainer,
      onPrimaryContainer: SaldoBrandColors.sageSoft,
      secondary: Color(0xff8AB9A8),
      onSecondary: SaldoBrandColors.darkCanvas,
      secondaryContainer: Color(0xff1D3028),
      onSecondaryContainer: SaldoBrandColors.beige50,
      tertiary: Color(0xffE2B86B),
      onTertiary: SaldoBrandColors.darkCanvas,
      tertiaryContainer: Color(0xff3E2F15),
      onTertiaryContainer: Color(0xffFBE8C2),
      error: Color(0xffE58B84),
      onError: Color(0xff2B100D),
      errorContainer: Color(0xff4A201C),
      onErrorContainer: Color(0xffFADBD8),
      surface: SaldoBrandColors.darkSurface,
      onSurface: SaldoBrandColors.beige50,
      surfaceDim: SaldoBrandColors.darkSidebar,
      surfaceBright: Color(0xff2B3F36),
      surfaceContainerLowest: SaldoBrandColors.darkSidebar,
      surfaceContainerLow: Color(0xff15221C),
      surfaceContainer: SaldoBrandColors.darkSurfaceHigh,
      surfaceContainerHigh: Color(0xff24362E),
      surfaceContainerHighest: SaldoBrandColors.darkBorder,
      onSurfaceVariant: SaldoBrandColors.darkMuted,
      outline: Color(0xff3B5347),
      outlineVariant: SaldoBrandColors.darkBorder,
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: SaldoBrandColors.beige50,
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
      income: dark ? const Color(0xff7FC4A0) : const Color(0xff1D6B47),
      expense: dark ? const Color(0xffE58B84) : const Color(0xff9D382C),
      transfer: dark ? const Color(0xff8AB9A8) : const Color(0xff2A664D),
      warning: dark ? const Color(0xffE2B86B) : const Color(0xff8A5610),
      installment: dark ? const Color(0xffA6B8AE) : const Color(0xff52675D),
      food: dark ? const Color(0xffE2B86B) : const Color(0xff8A5610),
      leisure: dark ? const Color(0xffDF948E) : const Color(0xff9D382C),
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

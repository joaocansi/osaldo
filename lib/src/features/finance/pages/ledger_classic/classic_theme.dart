part of '../ledger_classic_modules.dart';

/// Builds a sharp, utilitarian Ledger Classic [ThemeData] (3px radii, 1px
/// borders, zero shadows, compact controls) so every nested screen and modal
/// matches the classic desktop accounting aesthetic.
ThemeData buildLedgerClassicTheme(ThemeData base, {required bool dark}) {
  final border = dark ? const Color(0xff273042) : const Color(0xffBFC7D2);
  final surface = dark ? const Color(0xff10141C) : const Color(0xffFFFFFF);
  final canvas = dark ? const Color(0xff0B0E14) : const Color(0xffEAEFF4);
  final inputFill = dark ? const Color(0xff0A0D13) : const Color(0xffFFFFFF);
  final primary = dark ? const Color(0xffF4F5F7) : const Color(0xff1E3A5F);
  final onPrimary = dark ? const Color(0xff0C0F14) : const Color(0xffFFFFFF);
  final shape3 = RoundedRectangleBorder(borderRadius: BorderRadius.circular(3));
  final inputBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(3),
    borderSide: BorderSide(color: border),
  );

  return base.copyWith(
    scaffoldBackgroundColor: canvas,
    canvasColor: surface,
    colorScheme: base.colorScheme.copyWith(
      primary: primary,
      onPrimary: onPrimary,
      surface: surface,
      outline: border,
      outlineVariant: border,
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      color: surface,
      surfaceTintColor: Colors.transparent,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: border),
      ),
    ),
    dialogTheme: DialogThemeData(
      elevation: 4,
      backgroundColor: surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: border),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        backgroundColor: WidgetStatePropertyAll(primary),
        foregroundColor: WidgetStatePropertyAll(onPrimary),
        visualDensity: VisualDensity.standard,
        minimumSize: const WidgetStatePropertyAll(Size(0, 30)),
        maximumSize: const WidgetStatePropertyAll(Size(double.infinity, 30)),
        padding: const WidgetStatePropertyAll(
          EdgeInsets.symmetric(horizontal: 12, vertical: 0),
        ),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        textStyle: const WidgetStatePropertyAll(
          TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
        ),
        shape: WidgetStatePropertyAll(shape3),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        visualDensity: VisualDensity.standard,
        minimumSize: const WidgetStatePropertyAll(Size(0, 30)),
        maximumSize: const WidgetStatePropertyAll(Size(double.infinity, 30)),
        padding: const WidgetStatePropertyAll(
          EdgeInsets.symmetric(horizontal: 12, vertical: 0),
        ),
        side: WidgetStatePropertyAll(BorderSide(color: border)),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        textStyle: const WidgetStatePropertyAll(
          TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
        ),
        shape: WidgetStatePropertyAll(shape3),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: inputFill,
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      border: inputBorder,
      enabledBorder: inputBorder,
      focusedBorder: inputBorder.copyWith(
        borderSide: BorderSide(
          color: dark ? const Color(0xff60A5FA) : const Color(0xff1E3A5F),
          width: 1.5,
        ),
      ),
    ),
    chipTheme: base.chipTheme.copyWith(
      shape: shape3,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
    ),
    popupMenuTheme: PopupMenuThemeData(
      color: surface,
      surfaceTintColor: Colors.transparent,
      elevation: 3,
      shadowColor: Colors.black.withValues(alpha: dark ? 0.55 : 0.16),
      menuPadding: const EdgeInsets.symmetric(vertical: 2),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: border),
      ),
      textStyle: TextStyle(
        fontSize: 12.5,
        fontWeight: FontWeight.w500,
        color: dark ? const Color(0xffE8ECF4) : const Color(0xff111827),
      ),
    ),
    menuTheme: MenuThemeData(
      style: MenuStyle(
        backgroundColor: WidgetStatePropertyAll(surface),
        surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
        elevation: const WidgetStatePropertyAll(3),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(vertical: 2)),
        shape: WidgetStatePropertyAll(
          RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(3),
            side: BorderSide(color: border),
          ),
        ),
      ),
    ),
  );
}

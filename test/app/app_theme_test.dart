import 'package:flutter/material.dart';
import 'package:saldo_sh/src/app/app_theme.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('uses the O Saldo Windows light palette', () {
    final theme = AppTheme.build(
      Brightness.light,
      platform: TargetPlatform.windows,
    );

    expect(theme.colorScheme.primary, const Color(0xff1E4D3A));
    expect(theme.colorScheme.onPrimary, const Color(0xffFFFFFF));
    expect(theme.scaffoldBackgroundColor, const Color(0xffF7F4EC));
    expect(theme.cardTheme.color, const Color(0xffFFFFFF));
    expect(theme.cardTheme.surfaceTintColor, Colors.transparent);
    expect(theme.inputDecorationTheme.fillColor, const Color(0xffFFFFFF));
    expect(theme.colorScheme.outline, const Color(0xffD5CBB8));
    expect(theme.colorScheme.surfaceContainerLowest, const Color(0xffFFFFFF));
    expect(theme.colorScheme.surfaceContainerLow, const Color(0xffF7F4EC));
    expect(theme.colorScheme.surfaceContainer, const Color(0xffF2EDE2));
    expect(theme.extension<FinanceColors>()!.income, const Color(0xff1D6B47));
    expect(theme.extension<FinanceColors>()!.expense, const Color(0xff9D382C));
    expect(theme.cardTheme.clipBehavior, Clip.antiAlias);

    final focusedFilledShape = theme.filledButtonTheme.style?.shape?.resolve({
      WidgetState.focused,
    });
    final focusedOutlinedShape = theme.outlinedButtonTheme.style?.shape
        ?.resolve({WidgetState.focused});
    expect(
      (focusedFilledShape as RoundedRectangleBorder).borderRadius,
      BorderRadius.circular(12),
    );
    expect(
      (focusedOutlinedShape as RoundedRectangleBorder).borderRadius,
      BorderRadius.circular(12),
    );

    final focusedInput = theme.inputDecorationTheme.focusedBorder;
    expect(
      (focusedInput as OutlineInputBorder).borderRadius,
      BorderRadius.circular(11),
    );
  });

  test('uses the O Saldo Windows dark palette', () {
    final theme = AppTheme.build(
      Brightness.dark,
      platform: TargetPlatform.windows,
    );

    expect(theme.colorScheme.primary, const Color(0xff7FC4A0));
    expect(theme.scaffoldBackgroundColor, const Color(0xff111C17));
    expect(theme.cardTheme.color, const Color(0xff182620));
    expect(theme.inputDecorationTheme.fillColor, const Color(0xff21322A));
    expect(theme.colorScheme.outline, const Color(0xff3B5347));
    expect(theme.colorScheme.onSurface, const Color(0xffF7F4EC));
    expect(theme.colorScheme.surfaceContainerLowest, const Color(0xff0D1612));
    expect(theme.colorScheme.surfaceContainerLow, const Color(0xff15221C));
    expect(theme.colorScheme.surfaceContainerHigh, const Color(0xff24362E));
  });

  test('uses the O Saldo palette on Android', () {
    final theme = AppTheme.build(
      Brightness.light,
      platform: TargetPlatform.android,
    );
    final finance = theme.extension<FinanceColors>()!;

    expect(theme.colorScheme.primary, const Color(0xff1E4D3A));
    expect(theme.scaffoldBackgroundColor, const Color(0xffF7F4EC));
    expect(finance.income, const Color(0xff1D6B47));
    expect(finance.expense, const Color(0xff9D382C));
  });
}

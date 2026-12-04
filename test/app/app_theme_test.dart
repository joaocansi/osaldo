import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saldo_sh/src/app/app_theme.dart';

void main() {
  test('uses the O Saldo Windows architectural light palette', () {
    final theme = AppTheme.build(
      Brightness.light,
      platform: TargetPlatform.windows,
    );

    expect(theme.colorScheme.primary, const Color(0xff181B22));
    expect(theme.colorScheme.onPrimary, const Color(0xffFFFFFF));
    expect(theme.scaffoldBackgroundColor, const Color(0xffF1F2F4));
    expect(theme.cardTheme.color, const Color(0xffFFFFFF));
    expect(theme.cardTheme.surfaceTintColor, Colors.transparent);
    expect(theme.inputDecorationTheme.fillColor, const Color(0xffFFFFFF));
    expect(theme.colorScheme.outline, const Color(0xffCBD1DC));
    expect(theme.colorScheme.surfaceContainerLowest, const Color(0xffFFFFFF));
    expect(theme.colorScheme.surfaceContainerLow, const Color(0xffF6F7F9));
    expect(theme.colorScheme.surfaceContainer, const Color(0xffE9EBEF));
    expect(theme.extension<FinanceColors>()!.income, const Color(0xff15803D));
    expect(theme.extension<FinanceColors>()!.expense, const Color(0xffC83E3B));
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

  test('uses the O Saldo Windows matte obsidian dark palette', () {
    final theme = AppTheme.build(
      Brightness.dark,
      platform: TargetPlatform.windows,
    );

    expect(theme.colorScheme.primary, const Color(0xffF4F5F7));
    expect(theme.scaffoldBackgroundColor, const Color(0xff0B0D11));
    expect(theme.cardTheme.color, const Color(0xff13161E));
    expect(theme.inputDecorationTheme.fillColor, const Color(0xff1A1E28));
    expect(theme.colorScheme.outline, const Color(0xff323846));
    expect(theme.colorScheme.onSurface, const Color(0xffF4F5F7));
    expect(theme.colorScheme.surfaceContainerLowest, const Color(0xff0F1218));
    expect(theme.colorScheme.surfaceContainerLow, const Color(0xff11141B));
    expect(theme.colorScheme.surfaceContainerHigh, const Color(0xff1F2430));
  });

  test('uses the O Saldo matte neutral palette on Android', () {
    final theme = AppTheme.build(
      Brightness.light,
      platform: TargetPlatform.android,
    );
    final finance = theme.extension<FinanceColors>()!;

    expect(theme.colorScheme.primary, const Color(0xff181B22));
    expect(theme.scaffoldBackgroundColor, const Color(0xffF1F2F4));
    expect(finance.income, const Color(0xff15803D));
    expect(finance.expense, const Color(0xffC83E3B));
  });
}

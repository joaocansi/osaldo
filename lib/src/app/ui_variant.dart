import 'package:core/core.dart';

/// Compile-time UI edition selected via `--dart-define=SALDO_UI=<variant>`.
///
/// Supported build values:
/// - `classic`: Builds a pure Ledger Classic binary (hides UI style switcher).
/// - `modern`: Builds a pure Modern binary (hides UI style switcher).
/// - `both` (default): Keeps both shells switchable at runtime from Settings
///   for local development and widget tests.
enum SaldoUiVariant { classic, modern, both }

const String _rawSaldoUiVariant = String.fromEnvironment(
  'SALDO_UI',
  defaultValue: 'both',
);

/// Active UI edition resolved from the compile-time `SALDO_UI` define.
SaldoUiVariant get kSaldoUiVariant => switch (_rawSaldoUiVariant) {
  'classic' => SaldoUiVariant.classic,
  'modern' => SaldoUiVariant.modern,
  _ => SaldoUiVariant.both,
};

/// Whether the runtime Classic/Modern toggle should be displayed in Settings.
///
/// Dedicated release builds (`classic` or `modern`) lock the app to a single
/// visual identity and hide the toggle.
bool get kAllowsUiStyleSwitch => kSaldoUiVariant == SaldoUiVariant.both;

/// Resolves whether the current surface should render the Ledger Classic UI.
///
/// When built with `SALDO_UI=classic` or `SALDO_UI=modern`, the compile-time
/// edition takes precedence over persisted user preferences.
bool resolveUseClassicUi({
  required bool isDesktop,
  required AppearanceSettings appearance,
}) => switch (kSaldoUiVariant) {
  SaldoUiVariant.classic => true,
  SaldoUiVariant.modern => false,
  SaldoUiVariant.both =>
    isDesktop ? appearance.isDesktopClassic : appearance.isMobileClassic,
};

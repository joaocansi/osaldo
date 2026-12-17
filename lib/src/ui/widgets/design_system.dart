import 'package:flutter/material.dart';

import 'saldo_mark.dart';

/// Shared typography and layout tokens for the OSaldo UI.
abstract final class SaldoTextStyles {
  static const tabularFeatures = [FontFeature.tabularFigures()];

  static TextStyle money(
    BuildContext context, {
    double fontSize = 16,
    FontWeight fontWeight = FontWeight.w800,
    Color? color,
    double? letterSpacing,
  }) => TextStyle(
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color ?? Theme.of(context).colorScheme.onSurface,
    letterSpacing: letterSpacing ?? (fontSize >= 20 ? -0.6 : -0.2),
    fontFeatures: tabularFeatures,
  );

  static TextStyle monoMeta(
    BuildContext context, {
    double fontSize = 12.5,
    FontWeight fontWeight = FontWeight.w700,
    Color? color,
    double letterSpacing = 0.4,
  }) => TextStyle(
    fontSize: fontSize < 11.5 ? 11.5 : fontSize,
    fontWeight: fontWeight,
    color: color ?? Theme.of(context).colorScheme.onSurfaceVariant,
    letterSpacing: letterSpacing,
    fontFeatures: tabularFeatures,
  );

  static TextStyle kicker(
    BuildContext context, {
    double fontSize = 10.5,
    Color? color,
  }) => TextStyle(
    fontSize: fontSize,
    fontWeight: FontWeight.w700,
    letterSpacing: 0.65,
    color: color ?? Theme.of(context).colorScheme.onSurfaceVariant,
  );
}

/// Convenience semantic accents from the matte neutral system.
extension SaldoAccentColors on BuildContext {
  bool get isDarkMode => Theme.of(this).brightness == Brightness.dark;

  Color get accentBlue => isDarkMode
      ? SaldoBrandColors.accentBlueDark
      : SaldoBrandColors.accentBlueLight;

  Color get accentGreen => isDarkMode
      ? SaldoBrandColors.accentGreenDark
      : SaldoBrandColors.accentGreenLight;

  Color get accentRed => isDarkMode
      ? SaldoBrandColors.accentRedDark
      : SaldoBrandColors.accentRedLight;

  Color get accentAmber => isDarkMode
      ? SaldoBrandColors.accentAmberDark
      : SaldoBrandColors.accentAmberLight;
}

/// Centers content within a readable maximum width on wide desktop/web screens.
class ResponsivePageBody extends StatelessWidget {
  const ResponsivePageBody({
    super.key,
    required this.child,
    this.maxWidth = 1360,
    this.padding,
  });

  final Widget child;
  final double maxWidth;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final horizontal = width >= 920 ? 28.0 : 16.0;
    final resolvedPadding =
        padding ?? EdgeInsets.fromLTRB(horizontal, 16, horizontal, 112);
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth + horizontal * 2),
        child: Padding(padding: resolvedPadding, child: child),
      ),
    );
  }
}

/// Subtle hairline border color tuned for matte obsidian dark and architectural
/// stone light surfaces (zero glow / luminescence).
Color saldoHairlineBorder(BuildContext context, {double lightAlpha = 1.0}) {
  final theme = Theme.of(context);
  return theme.brightness == Brightness.dark
      ? Colors.white.withValues(alpha: .075)
      : theme.colorScheme.outlineVariant.withValues(alpha: lightAlpha);
}

/// Architectural matte card: crisp pure white with soft whisper shadow in light
/// mode; flat matte obsidian with hairline edge in dark mode (zero neon glow).
class SaldoMatteCard extends StatelessWidget {
  const SaldoMatteCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.radius = 14,
    this.color,
    this.borderColor,
    this.selected = false,
    this.onTap,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final Color? color;
  final Color? borderColor;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final colors = Theme.of(context).colorScheme;
    final bg = color ?? colors.surface;
    final effectiveBorder = selected
        ? (dark ? colors.onSurface.withValues(alpha: .35) : colors.onSurface)
        : (borderColor ?? saldoHairlineBorder(context));

    final decoration = BoxDecoration(
      color: bg,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: effectiveBorder, width: selected ? 1.4 : 1.0),
      boxShadow: dark
          ? null
          : [
              BoxShadow(
                color: const Color(0xff0F172A).withValues(alpha: .04),
                blurRadius: 12,
                offset: const Offset(0, 2),
              ),
              BoxShadow(
                color: const Color(0xff0F172A).withValues(alpha: .025),
                blurRadius: 2,
                offset: const Offset(0, 1),
              ),
            ],
    );

    if (onTap == null) {
      return Container(
        decoration: decoration,
        clipBehavior: Clip.antiAlias,
        padding: padding,
        child: child,
      );
    }

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(radius),
      clipBehavior: Clip.antiAlias,
      child: Ink(
        decoration: decoration,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(radius),
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}

/// Subtle container surface used for nested tiles, chips, and stat pills.
class SurfacePanel extends StatelessWidget {
  const SurfacePanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.radius = 12,
    this.color,
    this.borderColor,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final Color? color;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: color ?? colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: borderColor ?? saldoHairlineBorder(context)),
      ),
      child: child,
    );
  }
}

/// Crisp segmented pill toggle used across desktop & mobile headers
/// (e.g. `[Tradicional | Tabular]`, `[Lista | Por banco | Agenda]`).
class SegmentedPillToggle<T> extends StatelessWidget {
  const SegmentedPillToggle({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final T value;
  final List<({T value, String label, IconData? icon})> options;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final colors = Theme.of(context).colorScheme;
    return Container(
      height: 40,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSidebar : SaldoBrandColors.beige100,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final option in options)
            _PillOption(
              label: option.label,
              icon: option.icon,
              selected: option.value == value,
              onTap: () => onChanged(option.value),
              colors: colors,
              dark: dark,
            ),
        ],
      ),
    );
  }
}

class _PillOption extends StatelessWidget {
  const _PillOption({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
    required this.colors,
    required this.dark,
  });

  final String label;
  final IconData? icon;
  final bool selected;
  final VoidCallback onTap;
  final ColorScheme colors;
  final bool dark;

  @override
  Widget build(BuildContext context) {
    final bg = selected
        ? (dark ? SaldoBrandColors.darkSurfaceHigh : SaldoBrandColors.white)
        : Colors.transparent;
    final fg = selected ? colors.onSurface : colors.onSurfaceVariant;
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(7),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(7),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 14, color: fg),
                const SizedBox(width: 5),
              ],
              Text(
                label,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  color: fg,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Crisp keyboard shortcut badge (e.g. `Ctrl K`).
class ShortcutKeyBadge extends StatelessWidget {
  const ShortcutKeyBadge(this.label, {super.key});

  final String label;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSurfaceHigh : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Text(
        label,
        style: SaldoTextStyles.monoMeta(
          context,
          fontSize: 11.5,
          color: colors.onSurfaceVariant,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}

/// Desktop bottom keyboard hint strip matching the native desktop ergonomics.
class DesktopKeyboardFooter extends StatelessWidget {
  const DesktopKeyboardFooter({
    super.key,
    required this.hints,
    this.trailingText,
  });

  final List<({String keys, String label})> hints;
  final String? trailingText;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final colors = Theme.of(context).colorScheme;
    return Container(
      height: 34,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSidebar : SaldoBrandColors.beige100,
        border: Border(top: BorderSide(color: saldoHairlineBorder(context))),
      ),
      child: Row(
        children: [
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (var i = 0; i < hints.length; i++) ...[
                    if (i > 0) const SizedBox(width: 14),
                    ShortcutKeyBadge(hints[i].keys),
                    const SizedBox(width: 6),
                    Text(
                      hints[i].label,
                      style: TextStyle(
                        fontSize: 12,
                        color: colors.onSurfaceVariant,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (trailingText != null) ...[
            const SizedBox(width: 12),
            Text(
              trailingText!,
              style: TextStyle(
                fontSize: 11.5,
                color: colors.onSurfaceVariant,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Native Desktop Master-Detail layout with a live right inspector panel
/// (visible on wide desktop screens >= 1120px) and optional keyboard hint bar.
class DesktopMasterDetailView extends StatelessWidget {
  const DesktopMasterDetailView({
    super.key,
    required this.body,
    this.inspector,
    this.inspectorWidth = 328,
    this.footerHints,
    this.footerTrailing,
  });

  final Widget body;
  final Widget? inspector;
  final double inspectorWidth;
  final List<({String keys, String label})>? footerHints;
  final String? footerTrailing;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final showInspector = inspector != null && width >= 1120;
    final showFooter = footerHints != null && width >= 920;
    final dark = Theme.of(context).brightness == Brightness.dark;

    return Column(
      children: [
        Expanded(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: body),
              if (showInspector)
                Container(
                  width: inspectorWidth,
                  decoration: BoxDecoration(
                    color: dark
                        ? SaldoBrandColors.darkSidebar
                        : SaldoBrandColors.white,
                    border: Border(
                      left: BorderSide(color: saldoHairlineBorder(context)),
                    ),
                  ),
                  child: inspector,
                ),
            ],
          ),
        ),
        if (showFooter)
          DesktopKeyboardFooter(
            hints: footerHints!,
            trailingText: footerTrailing,
          ),
      ],
    );
  }
}

/// Shows a sleek right-aligned side drawer on wide desktop/web screens and a
/// structured modal bottom sheet on mobile viewports.
Future<T?> showAdaptiveSheet<T>({
  required BuildContext context,
  required WidgetBuilder builder,
  double desktopWidth = 520,
}) {
  final isWide = MediaQuery.sizeOf(context).width >= 760;
  if (!isWide) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: builder,
    );
  }
  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: true,
    barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
    barrierColor: Colors.black54,
    transitionDuration: const Duration(milliseconds: 220),
    pageBuilder: (dialogContext, _, _) => Align(
      alignment: Alignment.centerRight,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: desktopWidth),
        child: Material(
          color: Theme.of(dialogContext).scaffoldBackgroundColor,
          elevation: 16,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: const BorderRadius.horizontal(
              left: Radius.circular(18),
            ),
            side: BorderSide(color: saldoHairlineBorder(dialogContext)),
          ),
          child: SafeArea(child: builder(dialogContext)),
        ),
      ),
    ),
    transitionBuilder: (_, animation, _, child) {
      final curved = CurvedAnimation(
        parent: animation,
        curve: Curves.easeOutCubic,
      );
      return SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(0.18, 0),
          end: Offset.zero,
        ).animate(curved),
        child: FadeTransition(opacity: curved, child: child),
      );
    },
  );
}

import 'package:flutter/material.dart';

/// Shared typography and layout tokens for the O Saldo UI.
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
    double letterSpacing = 0.35,
  }) => TextStyle(
    fontFamily: 'monospace',
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color ?? Theme.of(context).colorScheme.onSurfaceVariant,
    letterSpacing: letterSpacing,
    fontFeatures: tabularFeatures,
  );
}

/// Centers content within a readable maximum width on wide desktop/web screens.
class ResponsivePageBody extends StatelessWidget {
  const ResponsivePageBody({
    super.key,
    required this.child,
    this.maxWidth = 1280,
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
        padding ?? EdgeInsets.fromLTRB(horizontal, 12, horizontal, 108);
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth + horizontal * 2),
        child: Padding(padding: resolvedPadding, child: child),
      ),
    );
  }
}

/// Subtle hairline border color tuned for light beige and dark forest surfaces.
Color saldoHairlineBorder(BuildContext context, {double lightAlpha = 1.0}) {
  final theme = Theme.of(context);
  return theme.brightness == Brightness.dark
      ? theme.colorScheme.outlineVariant
      : theme.colorScheme.outlineVariant.withValues(alpha: lightAlpha);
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

/// Crisp keyboard shortcut badge (e.g. `Ctrl K`).
class ShortcutKeyBadge extends StatelessWidget {
  const ShortcutKeyBadge(this.label, {super.key});

  final String label;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: colors.outline.withValues(alpha: .4)),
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
              left: Radius.circular(20),
            ),
            side: BorderSide(
              color: Theme.of(dialogContext).colorScheme.outline
                  .withValues(alpha: .35),
            ),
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

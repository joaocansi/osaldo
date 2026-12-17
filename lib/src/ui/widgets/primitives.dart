import 'package:flutter/material.dart';

import 'design_system.dart';
import 'saldo_mark.dart';

/// Compact card/section title bar with an optional inline text action or
/// custom trailing widget.
class SaldoSectionHeader extends StatelessWidget {
  const SaldoSectionHeader({
    super.key,
    required this.title,
    this.fontSize = 15.5,
    this.actionLabel,
    this.onAction,
    this.trailing,
  });

  final String title;
  final double fontSize;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      spacing: 8,
      children: [
        Expanded(
          child: Text(
            title,
            style: TextStyle(fontSize: fontSize, fontWeight: FontWeight.w700),
          ),
        ),
        if (trailing != null)
          trailing!
        else if (actionLabel != null && onAction != null)
          TextButton(
            style: TextButton.styleFrom(
              minimumSize: Size.zero,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onAction,
            child: Text(actionLabel!),
          ),
      ],
    );
  }
}

/// Small circular semantic status/category indicator dot.
class SaldoColorDot extends StatelessWidget {
  const SaldoColorDot({super.key, required this.color, this.size = 7});

  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(color: color, shape: BoxShape.circle),
    child: SizedBox.square(dimension: size),
  );
}

/// Square matte day-of-month badge with tabular numerals (used in upcoming
/// bills and agenda rows).
class SaldoDayBadge extends StatelessWidget {
  const SaldoDayBadge({super.key, required this.day, this.size = 34});

  final int day;
  final double size;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(9),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      alignment: Alignment.center,
      child: Text(
        day.toString().padLeft(2, '0'),
        style: SaldoTextStyles.money(
          context,
          fontSize: 13,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

/// Pill-shaped progress bar tuned for matte light/dark tracks.
class SaldoProgressBar extends StatelessWidget {
  const SaldoProgressBar({
    super.key,
    required this.value,
    required this.color,
    this.height = 5,
  });

  final double value;
  final Color color;
  final double height;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDarkMode;
    return ClipRRect(
      borderRadius: BorderRadius.circular(99),
      child: LinearProgressIndicator(
        value: value.clamp(0.0, 1.0),
        minHeight: height,
        backgroundColor: dark
            ? Colors.white.withValues(alpha: .08)
            : SaldoBrandColors.beige200,
        color: color,
      ),
    );
  }
}

/// Renders a vertical list of items separated by hairline [Divider]s.
class SaldoDividedList extends StatelessWidget {
  const SaldoDividedList({
    super.key,
    required this.children,
    this.dividerHeight = 12,
    this.dividerIndent = 0,
  });

  final List<Widget> children;
  final double dividerHeight;
  final double dividerIndent;

  @override
  Widget build(BuildContext context) {
    final border = saldoHairlineBorder(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < children.length; i++) ...[
          if (i > 0)
            Divider(
              height: dividerHeight,
              indent: dividerIndent,
              color: border,
            ),
          children[i],
        ],
      ],
    );
  }
}

/// Selectable rounded matte filter chip (use inside `Row(spacing: 8)`).
class SaldoFilterPill extends StatelessWidget {
  const SaldoFilterPill({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.icon,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final activeBg = colors.primary;
    final activeFg = colors.onPrimary;
    final fgColor = selected ? activeFg : colors.onSurfaceVariant;

    return Material(
      color: selected ? activeBg : colors.surface,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: icon != null ? 12 : 14,
            vertical: 7,
          ),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: selected ? activeBg : saldoHairlineBorder(context),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 6,
            children: [
              if (icon != null) Icon(icon, size: 15, color: fgColor),
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  color: fgColor,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Label + tabular value row for inspectors, cards, and summaries.
class SaldoMetricRow extends StatelessWidget {
  const SaldoMetricRow({
    super.key,
    required this.label,
    required this.value,
    this.valueColor,
    this.fontSize = 13.5,
  });

  final String label;
  final String value;
  final Color? valueColor;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      spacing: 12,
      children: [
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: fontSize,
              color: colors.onSurfaceVariant,
            ),
          ),
        ),
        Text(
          value,
          style: SaldoTextStyles.money(
            context,
            fontSize: fontSize,
            fontWeight: FontWeight.w700,
            color: valueColor ?? colors.onSurface,
          ),
        ),
      ],
    );
  }
}

/// Matte empty-state card with optional icon badge and primary action button.
class SaldoEmptyState extends StatelessWidget {
  const SaldoEmptyState({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 10,
        children: [
          if (icon != null)
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: saldoHairlineBorder(context)),
              ),
              child: Icon(icon, size: 22, color: context.accentBlue),
            ),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
          ),
          if (subtitle != null)
            Text(
              subtitle!,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
            ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 2),
            FilledButton(onPressed: onAction, child: Text(actionLabel!)),
          ],
        ],
      ),
    );
  }
}

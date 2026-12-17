import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../../ai/inline_voice_capture.dart';
import '../extensions/transaction_style.dart';
import 'card_visual_themes.dart';

part 'cash_flow_cards.dart';
part 'finance_chrome_widgets.dart';
part 'finance_summary_tiles.dart';

class MonthSelector extends StatelessWidget {
  const MonthSelector({
    super.key,
    required this.month,
    required this.onChanged,
    this.compact = false,
  });

  final DateTime month;
  final ValueChanged<DateTime> onChanged;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final labelWidget = TextButton(
      style: TextButton.styleFrom(
        padding: EdgeInsets.symmetric(horizontal: compact ? 10 : 12),
        minimumSize: const Size(0, 36),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
      onPressed: () async {
        final selected = await showDatePicker(
          context: context,
          initialDate: month,
          firstDate: DateTime(1),
          lastDate: DateTime(9999, 12, 31),
          initialDatePickerMode: DatePickerMode.year,
          helpText: 'Escolha o mês',
        );
        if (selected != null) onChanged(monthStart(selected));
      },
      child: Text(
        monthLabel(month),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: colors.onSurface,
        ),
      ),
    );

    return Container(
      height: 40,
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Row(
        mainAxisSize: compact ? MainAxisSize.min : MainAxisSize.max,
        children: [
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 34, height: 36),
            padding: EdgeInsets.zero,
            tooltip: 'Mês anterior',
            onPressed: () => onChanged(addMonths(month, -1)),
            icon: Icon(
              Icons.chevron_left_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
          if (compact) labelWidget else Expanded(child: labelWidget),
          IconButton(
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 34, height: 36),
            padding: EdgeInsets.zero,
            tooltip: 'Próximo mês',
            onPressed: () => onChanged(addMonths(month, 1)),
            icon: Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class SummaryCard extends StatelessWidget {
  const SummaryCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
    required this.footer,
    this.highlighted = false,
    this.valueColor,
    this.badgeText,
    this.badgeColor,
    this.showFooter = true,
  });

  final String label, value, footer;
  final IconData icon;
  final Color color;
  final bool highlighted;
  final Color? valueColor;
  final String? badgeText;
  final Color? badgeColor;
  final bool showFooter;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final resolvedBadgeColor = badgeColor ?? color;

    final isDarkHighlighted = highlighted && dark;
    final labelColor = isDarkHighlighted
        ? SaldoBrandColors.beige50.withValues(alpha: .88)
        : colors.onSurfaceVariant;
    final primaryValueColor = isDarkHighlighted
        ? SaldoBrandColors.white
        : (valueColor ?? colors.onSurface);
    final footerColor = isDarkHighlighted
        ? SaldoBrandColors.beige50.withValues(alpha: .82)
        : colors.onSurfaceVariant;

    final content = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: labelColor,
                  ),
                ),
              ),
              if (badgeText != null) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: isDarkHighlighted
                        ? Colors.white.withValues(alpha: .16)
                        : resolvedBadgeColor.withValues(alpha: .12),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    badgeText!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: isDarkHighlighted
                          ? SaldoBrandColors.white
                          : resolvedBadgeColor,
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: 10),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: SaldoTextStyles.money(
                context,
                fontSize: highlighted ? 32 : 28,
                fontWeight: highlighted ? FontWeight.w700 : FontWeight.w600,
                color: primaryValueColor,
              ),
            ),
          ),
          if (showFooter && footer.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              footer,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 13.5,
                color: footerColor,
                fontWeight: FontWeight.w500,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
          ],
        ],
      ),
    );

    if (highlighted) {
      return Container(
        decoration: BoxDecoration(
          gradient: dark
              ? null
              : const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [SaldoBrandColors.white, Color(0xffF5F7FA)],
                ),
          color: dark ? const Color(0xff161A24) : null,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: dark
                ? Colors.white.withValues(alpha: .10)
                : SaldoBrandColors.beige300,
          ),
          boxShadow: dark
              ? null
              : [
                  BoxShadow(
                    color: const Color(0xff0F172A).withValues(alpha: .04),
                    blurRadius: 10,
                    offset: const Offset(0, 2),
                  ),
                ],
        ),
        child: content,
      );
    }

    return Card(child: content);
  }
}

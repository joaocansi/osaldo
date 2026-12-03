import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';

class DateButton extends StatefulWidget {
  const DateButton({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
    this.errorText,
    this.inline = false,
  });

  final String label;
  final DateTime value;
  final ValueChanged<DateTime> onChanged;
  final String? errorText;
  final bool inline;

  @override
  State<DateButton> createState() => _DateButtonState();
}

class _DateButtonState extends State<DateButton> {
  bool _hovered = false;

  Future<void> _pickDate(BuildContext context) async {
    final firstDate = DateTime(2000);
    final lastDate = DateTime(2100, 12, 31);
    final initialDate = widget.value.isBefore(firstDate)
        ? firstDate
        : widget.value.isAfter(lastDate)
        ? lastDate
        : widget.value;
    final picked = await showDatePicker(
      context: context,
      firstDate: firstDate,
      lastDate: lastDate,
      initialDate: initialDate,
    );
    if (picked != null) widget.onChanged(picked);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;

    if (widget.inline) {
      return Semantics(
        button: true,
        label: widget.label,
        value: shortDate(widget.value),
        child: InkWell(
          onTap: () => _pickDate(context),
          borderRadius: BorderRadius.circular(9),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Flexible(
                  child: Text(
                    shortDate(widget.value),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurface,
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ),
                const SizedBox(width: 5),
                Icon(
                  Icons.calendar_today_outlined,
                  size: 14,
                  color: colors.onSurfaceVariant,
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label.isNotEmpty) ...[
          SaldoFieldLabel(widget.label),
          const SizedBox(height: 6),
        ],
        Semantics(
          button: true,
          label: widget.label,
          value: shortDate(widget.value),
          child: MouseRegion(
            onEnter: (_) => setState(() => _hovered = true),
            onExit: (_) => setState(() => _hovered = false),
            child: InkWell(
              onTap: () => _pickDate(context),
              borderRadius: BorderRadius.circular(11),
              child: SaldoInputSurface(
                hovered: _hovered,
                hasError: hasError,
                radius: 11,
                minHeight: 44,
                padding: const EdgeInsets.symmetric(horizontal: 13),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        shortDate(widget.value),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w500,
                          color: colors.onSurface,
                          fontFeatures: SaldoTextStyles.tabularFeatures,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Icon(
                      Icons.calendar_today_outlined,
                      size: 16,
                      color: colors.onSurfaceVariant,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        if (hasError) ...[
          const SizedBox(height: 5),
          Padding(
            padding: const EdgeInsets.only(left: 2),
            child: Text(
              widget.errorText!,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w500,
                color: colors.error,
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class NumberField extends StatelessWidget {
  const NumberField({
    super.key,
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });

  final String label;
  final int value, min, max;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final buttonBg = dark
        ? SaldoBrandColors.darkSurfaceHigh
        : SaldoBrandColors.beige100;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (label.isNotEmpty) ...[
          SaldoFieldLabel(label),
          const SizedBox(height: 6),
        ],
        SaldoInputSurface(
          radius: 11,
          minHeight: 44,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          child: Row(
            children: [
              _StepperButton(
                icon: Icons.remove_rounded,
                tooltip: 'Diminuir $label',
                background: buttonBg,
                onTap: value > min ? () => onChanged(value - 1) : null,
              ),
              Expanded(
                child: Text(
                  '$value',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: colors.onSurface,
                    fontFeatures: SaldoTextStyles.tabularFeatures,
                  ),
                ),
              ),
              _StepperButton(
                icon: Icons.add_rounded,
                tooltip: 'Aumentar $label',
                background: buttonBg,
                onTap: value < max ? () => onChanged(value + 1) : null,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _StepperButton extends StatelessWidget {
  const _StepperButton({
    required this.icon,
    required this.tooltip,
    required this.background,
    required this.onTap,
  });

  final IconData icon;
  final String tooltip;
  final Color background;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: onTap == null ? Colors.transparent : background,
        borderRadius: BorderRadius.circular(8),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            width: 32,
            height: 32,
            child: Icon(
              icon,
              size: 18,
              color: onTap == null
                  ? colors.onSurfaceVariant.withValues(alpha: .35)
                  : colors.onSurface,
            ),
          ),
        ),
      ),
    );
  }
}

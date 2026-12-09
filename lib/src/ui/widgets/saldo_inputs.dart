import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'design_system.dart';
import 'saldo_mark.dart';

part 'saldo_amount_and_grouped_fields.dart';
part 'saldo_text_fields.dart';

/// Parses Brazilian and international currency input strings (e.g. `1.200,50`,
/// `1200,50`, `1200.50`, `40`) into a finite [double], or `null` when invalid.
double? parseBrAmount(String raw) {
  var normalized = raw.trim().replaceAll(' ', '');
  if (normalized.isEmpty) return null;
  if (normalized.contains(',')) {
    normalized = normalized.replaceAll('.', '').replaceAll(',', '.');
  }
  if (!RegExp(r'^-?\d+(\.\d{1,2})?$').hasMatch(normalized)) return null;
  final value = double.tryParse(normalized);
  if (value == null || !value.isFinite || value.abs() > 1000000000) {
    return null;
  }
  return value;
}

/// Formats a numeric amount into Brazilian input notation (`150,00`).
String formatBrInputAmount(double value) =>
    value.toStringAsFixed(2).replaceAll('.', ',');

/// Formats integer cents into Brazilian currency display without the currency
/// symbol (e.g. `23` -> `0,23`, `230` -> `2,30`, `230050` -> `2.300,50`).
String formatBrCentsInput(int cents, {bool negative = false}) {
  final abs = cents.abs();
  final intPart = (abs ~/ 100).toString();
  final decPart = (abs % 100).toString().padLeft(2, '0');
  final grouped = StringBuffer();
  for (var i = 0; i < intPart.length; i++) {
    if (i > 0 && (intPart.length - i) % 3 == 0) {
      grouped.write('.');
    }
    grouped.write(intPart[i]);
  }
  final sign = negative && abs > 0 ? '-' : '';
  return '$sign${grouped.toString()},$decPart';
}

/// Digits-only Brazilian currency formatter (right-to-left cents entry):
/// typing `2` -> `0,02`, `23` -> `0,23`, `230` -> `2,30`, `2300` -> `23,00`.
class BrCurrencyInputFormatter extends TextInputFormatter {
  const BrCurrencyInputFormatter({
    this.allowNegative = false,
    this.maxDigits = 11,
  });

  final bool allowNegative;
  final int maxDigits;

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final raw = newValue.text;
    final minusCount = '-'.allMatches(raw).length;
    final isNegative = allowNegative && minusCount.isOdd;

    var digits = raw.replaceAll(RegExp(r'\D'), '');
    // Strip leading zeros so backspacing/appending behaves naturally.
    digits = digits.replaceFirst(RegExp(r'^0+'), '');

    if (digits.isEmpty) {
      if (isNegative && raw.trim() == '-') {
        return const TextEditingValue(
          text: '-',
          selection: TextSelection.collapsed(offset: 1),
        );
      }
      return const TextEditingValue(
        text: '',
        selection: TextSelection.collapsed(offset: 0),
      );
    }

    if (digits.length > maxDigits) {
      return oldValue;
    }

    final cents = int.tryParse(digits);
    if (cents == null) return oldValue;

    final formatted = formatBrCentsInput(cents, negative: isNegative);
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

/// Static top label inspired by Mercury / Stripe / Untitled UI.
/// Never floats or cuts through the input border.
class SaldoFieldLabel extends StatelessWidget {
  const SaldoFieldLabel(this.label, {super.key, this.trailing});

  final String label;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final color = dark ? const Color(0xffC5D5CC) : const Color(0xff3B4A43);
    final labelText = Text(
      label,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: color,
        letterSpacing: -0.1,
      ),
    );
    if (trailing == null) return labelText;
    return Row(
      children: [
        Expanded(child: labelText),
        const SizedBox(width: 8),
        trailing!,
      ],
    );
  }
}

/// Tactile white input container with subtle elevation and a diffused focus ring
/// in OSaldo forest green (Untitled UI / Stripe / Mercury pattern).
class SaldoInputSurface extends StatelessWidget {
  const SaldoInputSurface({
    super.key,
    required this.child,
    this.focused = false,
    this.hovered = false,
    this.hasError = false,
    this.enabled = true,
    this.radius = 11,
    this.minHeight = 44,
    this.padding = const EdgeInsets.symmetric(horizontal: 13),
  });

  final Widget child;
  final bool focused;
  final bool hovered;
  final bool hasError;
  final bool enabled;
  final double radius;
  final double minHeight;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;

    final bg = !enabled
        ? (dark ? const Color(0xff14201B) : SaldoBrandColors.beige100)
        : (dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white);

    final borderColor = hasError
        ? colors.error
        : focused
        ? colors.primary
        : hovered
        ? (dark ? const Color(0xff476456) : const Color(0xffC3B8A3))
        : (dark ? SaldoBrandColors.darkBorder : const Color(0xffDDD5C7));

    final shadows = <BoxShadow>[
      if (!dark && enabled)
        BoxShadow(
          color: SaldoBrandColors.forestDeep.withValues(alpha: .05),
          blurRadius: 2,
          offset: const Offset(0, 1),
        ),
      if (hasError && focused)
        BoxShadow(
          color: colors.error.withValues(alpha: .16),
          spreadRadius: 3,
          blurRadius: 0,
        )
      else if (focused)
        BoxShadow(
          color: colors.primary.withValues(alpha: dark ? .22 : .14),
          spreadRadius: 3,
          blurRadius: 0,
        ),
    ];

    return AnimatedContainer(
      duration: const Duration(milliseconds: 140),
      curve: Curves.easeOut,
      constraints: BoxConstraints(minHeight: minHeight),
      padding: padding,
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(
          color: borderColor,
          width: focused || hasError ? 1.5 : 1,
        ),
        boxShadow: shadows,
      ),
      child: child,
    );
  }
}

/// Editorial text form field with a static top label, crisp white surface,
/// green focus ring, and synchronous inline validation below the box.

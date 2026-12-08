import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'design_system.dart';
import 'saldo_mark.dart';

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
class SaldoTextFormField extends StatefulWidget {
  const SaldoTextFormField({
    super.key,
    required this.label,
    this.controller,
    this.focusNode,
    this.hintText,
    this.helperText,
    this.prefixText,
    this.prefixIcon,
    this.suffix,
    this.labelTrailing,
    this.validator,
    this.onChanged,
    this.onFieldSubmitted,
    this.keyboardType,
    this.textInputAction,
    this.textCapitalization = TextCapitalization.none,
    this.inputFormatters,
    this.obscureText = false,
    this.enabled = true,
    this.autofocus = false,
    this.minLines = 1,
    this.maxLines = 1,
    this.fieldKey,
    this.style,
  });

  final String label;
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String? hintText;
  final String? helperText;
  final String? prefixText;
  final Widget? prefixIcon;
  final Widget? suffix;
  final Widget? labelTrailing;
  final FormFieldValidator<String>? validator;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onFieldSubmitted;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final TextCapitalization textCapitalization;
  final List<TextInputFormatter>? inputFormatters;
  final bool obscureText;
  final bool enabled;
  final bool autofocus;
  final int minLines;
  final int maxLines;
  final Key? fieldKey;
  final TextStyle? style;

  @override
  State<SaldoTextFormField> createState() => _SaldoTextFormFieldState();
}

class _SaldoTextFormFieldState extends State<SaldoTextFormField> {
  FocusNode? _internalFocusNode;
  bool _focused = false;
  bool _hovered = false;

  FocusNode get _focusNode => widget.focusNode ?? _internalFocusNode!;

  @override
  void initState() {
    super.initState();
    if (widget.focusNode == null) {
      _internalFocusNode = FocusNode();
    }
    _focusNode.addListener(_handleFocusChange);
    _focused = _focusNode.hasFocus;
  }

  @override
  void didUpdateWidget(covariant SaldoTextFormField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.focusNode != widget.focusNode) {
      (oldWidget.focusNode ?? _internalFocusNode)?.removeListener(
        _handleFocusChange,
      );
      if (widget.focusNode == null && _internalFocusNode == null) {
        _internalFocusNode = FocusNode();
      }
      _focusNode.addListener(_handleFocusChange);
      _focused = _focusNode.hasFocus;
    }
  }

  @override
  void dispose() {
    _focusNode.removeListener(_handleFocusChange);
    _internalFocusNode?.dispose();
    super.dispose();
  }

  void _handleFocusChange() {
    if (!mounted) return;
    final next = _focusNode.hasFocus;
    if (_focused != next) setState(() => _focused = next);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final multiline = widget.maxLines > 1 || widget.minLines > 1;

    final fillColor = !widget.enabled
        ? (dark ? const Color(0xff14201B) : SaldoBrandColors.beige100)
        : (dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white);

    final idleBorderColor = _hovered
        ? (dark ? const Color(0xff476456) : const Color(0xffC3B8A3))
        : (dark ? SaldoBrandColors.darkBorder : const Color(0xffDDD5C7));

    OutlineInputBorder boxBorder(Color color, {double width = 1}) =>
        OutlineInputBorder(
          borderRadius: BorderRadius.circular(11),
          borderSide: BorderSide(color: color, width: width),
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label.isNotEmpty) ...[
          SaldoFieldLabel(widget.label, trailing: widget.labelTrailing),
          const SizedBox(height: 6),
        ],
        MouseRegion(
          onEnter: (_) => setState(() => _hovered = true),
          onExit: (_) => setState(() => _hovered = false),
          child: Stack(
            children: [
              if (_focused)
                Positioned(
                  left: 0,
                  right: 0,
                  top: 0,
                  height: multiline ? 76 : 46,
                  child: IgnorePointer(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(11),
                        boxShadow: [
                          BoxShadow(
                            color: colors.primary.withValues(
                              alpha: dark ? .22 : .14,
                            ),
                            spreadRadius: 3,
                            blurRadius: 0,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              TextFormField(
                key: widget.fieldKey,
                controller: widget.controller,
                focusNode: _focusNode,
                enabled: widget.enabled,
                autofocus: widget.autofocus,
                obscureText: widget.obscureText,
                keyboardType: widget.keyboardType,
                textInputAction: widget.textInputAction,
                textCapitalization: widget.textCapitalization,
                inputFormatters: widget.inputFormatters,
                minLines: widget.minLines,
                maxLines: widget.maxLines,
                onChanged: widget.onChanged,
                onFieldSubmitted: widget.onFieldSubmitted,
                validator: widget.validator,
                style:
                    widget.style ??
                    TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w500,
                      color: colors.onSurface,
                    ),
                decoration: InputDecoration(
                  filled: true,
                  fillColor: fillColor,
                  hintText: widget.hintText,
                  helperText: widget.helperText,
                  helperStyle: TextStyle(
                    fontSize: 12,
                    color: colors.onSurfaceVariant,
                  ),
                  errorStyle: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w500,
                    color: colors.error,
                  ),
                  hintStyle: TextStyle(
                    fontSize: 14.5,
                    color: colors.onSurfaceVariant.withValues(alpha: .72),
                  ),
                  prefixIcon:
                      widget.prefixIcon ??
                      (widget.prefixText != null
                          ? Padding(
                              padding: const EdgeInsets.only(
                                left: 13,
                                right: 6,
                              ),
                              child: Text(
                                widget.prefixText!,
                                style: TextStyle(
                                  fontSize: 14.5,
                                  fontWeight: FontWeight.w600,
                                  color: colors.onSurfaceVariant,
                                ),
                              ),
                            )
                          : null),
                  prefixIconConstraints:
                      widget.prefixIcon == null && widget.prefixText != null
                      ? const BoxConstraints(minWidth: 0, minHeight: 0)
                      : null,
                  suffixIcon: widget.suffix,
                  isDense: true,
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 13,
                    vertical: multiline ? 12 : 12.5,
                  ),
                  border: boxBorder(idleBorderColor),
                  enabledBorder: boxBorder(idleBorderColor),
                  disabledBorder: boxBorder(
                    idleBorderColor.withValues(alpha: .6),
                  ),
                  focusedBorder: boxBorder(colors.primary, width: 1.5),
                  errorBorder: boxBorder(colors.error, width: 1.4),
                  focusedErrorBorder: boxBorder(colors.error, width: 1.6),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Editorial search / plain text field matching [SaldoTextFormField].
class SaldoTextField extends StatefulWidget {
  const SaldoTextField({
    super.key,
    this.label,
    required this.controller,
    this.focusNode,
    this.hintText,
    this.helperText,
    this.prefixIcon,
    this.suffix,
    this.onChanged,
    this.onSubmitted,
    this.keyboardType,
    this.textInputAction,
    this.inputFormatters,
    this.obscureText = false,
    this.enabled = true,
    this.minLines = 1,
    this.maxLines = 1,
  });

  final String? label;
  final TextEditingController controller;
  final FocusNode? focusNode;
  final String? hintText;
  final String? helperText;
  final Widget? prefixIcon;
  final Widget? suffix;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final List<TextInputFormatter>? inputFormatters;
  final bool obscureText;
  final bool enabled;
  final int minLines;
  final int maxLines;

  @override
  State<SaldoTextField> createState() => _SaldoTextFieldState();
}

class _SaldoTextFieldState extends State<SaldoTextField> {
  FocusNode? _internalFocusNode;
  bool _focused = false;
  bool _hovered = false;

  FocusNode get _focusNode => widget.focusNode ?? _internalFocusNode!;

  @override
  void initState() {
    super.initState();
    if (widget.focusNode == null) {
      _internalFocusNode = FocusNode();
    }
    _focusNode.addListener(_handleFocusChange);
    _focused = _focusNode.hasFocus;
  }

  @override
  void dispose() {
    _focusNode.removeListener(_handleFocusChange);
    _internalFocusNode?.dispose();
    super.dispose();
  }

  void _handleFocusChange() {
    if (!mounted) return;
    final next = _focusNode.hasFocus;
    if (_focused != next) setState(() => _focused = next);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final multiline = widget.maxLines > 1 || widget.minLines > 1;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label != null && widget.label!.isNotEmpty) ...[
          SaldoFieldLabel(widget.label!),
          const SizedBox(height: 6),
        ],
        MouseRegion(
          onEnter: (_) => setState(() => _hovered = true),
          onExit: (_) => setState(() => _hovered = false),
          child: SaldoInputSurface(
            focused: _focused,
            hovered: _hovered,
            enabled: widget.enabled,
            minHeight: multiline ? 72 : 44,
            padding: EdgeInsets.symmetric(
              horizontal: 13,
              vertical: multiline ? 10 : 0,
            ),
            child: Row(
              crossAxisAlignment: multiline
                  ? CrossAxisAlignment.start
                  : CrossAxisAlignment.center,
              children: [
                if (widget.prefixIcon != null) ...[
                  Padding(
                    padding: EdgeInsets.only(top: multiline ? 2 : 0, right: 8),
                    child: IconTheme(
                      data: IconThemeData(
                        size: 18,
                        color: _focused
                            ? colors.primary
                            : colors.onSurfaceVariant,
                      ),
                      child: widget.prefixIcon!,
                    ),
                  ),
                ],
                Expanded(
                  child: TextField(
                    controller: widget.controller,
                    focusNode: _focusNode,
                    enabled: widget.enabled,
                    obscureText: widget.obscureText,
                    keyboardType: widget.keyboardType,
                    textInputAction: widget.textInputAction,
                    inputFormatters: widget.inputFormatters,
                    minLines: widget.minLines,
                    maxLines: widget.maxLines,
                    onChanged: widget.onChanged,
                    onSubmitted: widget.onSubmitted,
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w500,
                      color: colors.onSurface,
                    ),
                    decoration: InputDecoration(
                      hintText: widget.hintText,
                      hintStyle: TextStyle(
                        fontSize: 14.5,
                        color: colors.onSurfaceVariant.withValues(alpha: .72),
                      ),
                      filled: false,
                      isDense: true,
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      errorBorder: InputBorder.none,
                      focusedErrorBorder: InputBorder.none,
                      disabledBorder: InputBorder.none,
                      contentPadding: EdgeInsets.symmetric(
                        vertical: multiline ? 2 : 11,
                      ),
                    ),
                  ),
                ),
                if (widget.suffix != null) ...[
                  const SizedBox(width: 8),
                  widget.suffix!,
                ],
              ],
            ),
          ),
        ),
        if (widget.helperText != null) ...[
          const SizedBox(height: 5),
          Padding(
            padding: const EdgeInsets.only(left: 2),
            child: Text(
              widget.helperText!,
              style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
            ),
          ),
        ],
      ],
    );
  }
}

/// Wise-inspired hero monetary input with aligned currency prefix, large
/// tabular digits, green focus ring, and optional live calculation footer.
class SaldoAmountHeroField extends StatefulWidget {
  const SaldoAmountHeroField({
    super.key,
    required this.controller,
    required this.kicker,
    this.validator,
    this.onChanged,
    this.accentColor,
    this.footer,
    this.autofocus = false,
    this.compact = false,
  });

  final TextEditingController controller;
  final String kicker;
  final FormFieldValidator<String>? validator;
  final ValueChanged<String>? onChanged;
  final Color? accentColor;
  final Widget? footer;
  final bool autofocus;
  final bool compact;

  @override
  State<SaldoAmountHeroField> createState() => _SaldoAmountHeroFieldState();
}

class _SaldoAmountHeroFieldState extends State<SaldoAmountHeroField> {
  final _focusNode = FocusNode();
  bool _focused = false;
  bool _hovered = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void dispose() {
    _focusNode
      ..removeListener(_onFocusChange)
      ..dispose();
    super.dispose();
  }

  void _onFocusChange() {
    if (!mounted) return;
    final next = _focusNode.hasFocus;
    if (_focused != next) setState(() => _focused = next);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    final digitSize = widget.compact ? 28.0 : 34.0;
    final prefixSize = widget.compact ? 19.0 : 22.0;

    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: SaldoInputSurface(
        focused: _focused,
        hovered: _hovered,
        radius: 16,
        minHeight: widget.compact ? 80 : 96,
        padding: EdgeInsets.fromLTRB(
          16,
          widget.compact ? 10 : 12,
          16,
          widget.compact ? 10 : 12,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              widget.kicker.toUpperCase(),
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.7,
                color: _focused
                    ? (widget.accentColor ?? colors.primary)
                    : colors.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 2),
            TextFormField(
              controller: widget.controller,
              focusNode: _focusNode,
              autofocus: widget.autofocus,
              onChanged: widget.onChanged,
              textAlign: TextAlign.center,
              keyboardType: TextInputType.number,
              inputFormatters: const [BrCurrencyInputFormatter()],
              style: SaldoTextStyles.money(
                context,
                fontSize: digitSize,
                fontWeight: FontWeight.w700,
                color: widget.accentColor ?? colors.onSurface,
              ),
              validator: widget.validator,
              decoration: InputDecoration(
                hintText: '0,00',
                hintStyle: SaldoTextStyles.money(
                  context,
                  fontSize: digitSize,
                  fontWeight: FontWeight.w600,
                  color: colors.onSurfaceVariant.withValues(alpha: .35),
                ),
                prefixIcon: Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: Text(
                    'R\$',
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: prefixSize,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurfaceVariant.withValues(alpha: .72),
                    ),
                  ),
                ),
                prefixIconConstraints: const BoxConstraints(
                  minWidth: 0,
                  minHeight: 0,
                ),
                suffixIcon: const SizedBox(width: 28),
                suffixIconConstraints: const BoxConstraints(
                  minWidth: 0,
                  minHeight: 0,
                ),
                errorStyle: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                  color: colors.error,
                ),
                filled: false,
                isDense: true,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                errorBorder: InputBorder.none,
                focusedErrorBorder: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(vertical: 4),
              ),
            ),
            if (widget.footer != null) ...[
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: dark
                      ? SaldoBrandColors.darkSurfaceHigh
                      : SaldoBrandColors.beige50,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: widget.footer!,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Copilot Money / Monarch inspired grouped card for structured form metadata
/// (account, dates, status, repetition) separated by fine beige hairlines.
class SaldoGroupedSection extends StatelessWidget {
  const SaldoGroupedSection({
    super.key,
    required this.children,
    this.title,
    this.hasError = false,
  });

  final String? title;
  final List<Widget> children;
  final bool hasError;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final dividerColor = dark
        ? SaldoBrandColors.darkBorder
        : const Color(0xffEFE9DD);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (title != null && title!.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.only(left: 2, bottom: 7),
            child: SaldoFieldLabel(title!),
          ),
        ],
        Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: hasError
                  ? colors.error
                  : (dark
                        ? SaldoBrandColors.darkBorder
                        : SaldoBrandColors.beige200),
              width: hasError ? 1.4 : 1,
            ),
            boxShadow: dark
                ? null
                : [
                    BoxShadow(
                      color: SaldoBrandColors.forestDeep.withValues(alpha: .04),
                      blurRadius: 3,
                      offset: const Offset(0, 1),
                    ),
                  ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < children.length; i++) ...[
                if (i > 0) Divider(height: 1, indent: 16, color: dividerColor),
                children[i],
              ],
            ],
          ),
        ),
      ],
    );
  }
}

/// Single clean horizontal row inside a [SaldoGroupedSection].
class SaldoGroupedRow extends StatelessWidget {
  const SaldoGroupedRow({
    super.key,
    required this.label,
    required this.trailing,
    this.onTap,
    this.errorText,
    this.subtitle,
  });

  final String label;
  final Widget trailing;
  final VoidCallback? onTap;
  final String? errorText;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final body = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 11),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                flex: 4,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          color: colors.onSurfaceVariant.withValues(alpha: .78),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Flexible(
                flex: 6,
                child: Align(alignment: Alignment.centerRight, child: trailing),
              ),
            ],
          ),
          if (errorText != null) ...[
            const SizedBox(height: 5),
            Text(
              errorText!,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w500,
                color: colors.error,
              ),
            ),
          ],
        ],
      ),
    );

    if (onTap == null) return body;
    return Material(
      color: Colors.transparent,
      child: InkWell(onTap: onTap, child: body),
    );
  }
}

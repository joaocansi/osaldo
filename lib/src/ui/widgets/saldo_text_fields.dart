part of 'saldo_inputs.dart';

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

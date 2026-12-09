part of 'saldo_inputs.dart';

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

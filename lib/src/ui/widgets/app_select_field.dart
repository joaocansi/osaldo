import 'package:flutter/material.dart';

import 'saldo_inputs.dart';

class AppSelectOption<T> {
  const AppSelectOption({
    required this.value,
    required this.label,
    this.enabled = true,
  });

  final T value;
  final String label;
  final bool enabled;
}

/// Controlled select field whose menu opens directly below the trigger.
///
/// Uses a static top label (Mercury / Untitled UI style) by default, or renders
/// as a clean inline trigger inside a [SaldoGroupedRow] when [inline] is true.
class AppSelectField<T> extends StatefulWidget {
  const AppSelectField({
    super.key,
    required this.value,
    required this.label,
    required this.options,
    required this.onChanged,
    this.hint,
    this.errorText,
    this.menuMaxHeight = 320,
    this.showLabel = true,
    this.inline = false,
  });

  final T? value;
  final String label;
  final String? hint;
  final String? errorText;
  final List<AppSelectOption<T>> options;
  final ValueChanged<T>? onChanged;
  final double menuMaxHeight;
  final bool showLabel;
  final bool inline;

  @override
  State<AppSelectField<T>> createState() => _AppSelectFieldState<T>();
}

class _AppSelectFieldState<T> extends State<AppSelectField<T>> {
  bool _menuOpen = false;
  bool _hovered = false;

  AppSelectOption<T>? get _selectedOption {
    for (final option in widget.options) {
      if (option.value == widget.value) return option;
    }
    return null;
  }

  void _setMenuOpen(bool value) {
    if (!mounted || _menuOpen == value) return;
    setState(() => _menuOpen = value);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final enabled = widget.onChanged != null && widget.options.isNotEmpty;
    final selected = _selectedOption;
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;
    final triggerRadius = BorderRadius.circular(widget.inline ? 9 : 11);

    final popup = PopupMenuButton<T>(
      enabled: enabled,
      initialValue: widget.value,
      position: PopupMenuPosition.under,
      offset: const Offset(0, 6),
      padding: EdgeInsets.zero,
      borderRadius: triggerRadius,
      clipBehavior: Clip.antiAlias,
      style: ButtonStyle(
        shape: WidgetStatePropertyAll(
          RoundedRectangleBorder(borderRadius: triggerRadius),
        ),
        overlayColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.pressed)) {
            return colors.primary.withValues(alpha: .10);
          }
          if (states.contains(WidgetState.focused) ||
              states.contains(WidgetState.hovered)) {
            return colors.primary.withValues(alpha: .06);
          }
          return null;
        }),
      ),
      tooltip: widget.label,
      constraints: BoxConstraints(
        maxWidth: 360,
        maxHeight: widget.menuMaxHeight,
      ),
      onOpened: () => _setMenuOpen(true),
      onCanceled: () => _setMenuOpen(false),
      onSelected: (value) {
        _setMenuOpen(false);
        widget.onChanged?.call(value);
      },
      itemBuilder: (context) => [
        for (final option in widget.options)
          PopupMenuItem<T>(
            value: option.value,
            enabled: option.enabled,
            child: Row(
              children: [
                SizedBox(
                  width: 26,
                  child: option.value == widget.value
                      ? Icon(
                          Icons.check_rounded,
                          size: 18,
                          color: colors.primary,
                        )
                      : null,
                ),
                Expanded(
                  child: Text(
                    option.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: option.value == widget.value
                          ? FontWeight.w700
                          : FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
      child: Semantics(
        button: true,
        expanded: _menuOpen,
        label: widget.label,
        value: selected?.label,
        child: widget.inline
            ? Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: Text(
                        selected?.label ?? widget.hint ?? 'Selecione',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: selected == null
                              ? FontWeight.w500
                              : FontWeight.w600,
                          color: selected == null
                              ? colors.onSurfaceVariant.withValues(alpha: .78)
                              : colors.onSurface,
                        ),
                      ),
                    ),
                    const SizedBox(width: 4),
                    AnimatedRotation(
                      turns: _menuOpen ? .5 : 0,
                      duration: const Duration(milliseconds: 160),
                      child: Icon(
                        Icons.keyboard_arrow_down_rounded,
                        size: 20,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              )
            : MouseRegion(
                onEnter: (_) => setState(() => _hovered = true),
                onExit: (_) => setState(() => _hovered = false),
                child: SaldoInputSurface(
                  focused: _menuOpen,
                  hovered: _hovered,
                  hasError: hasError,
                  enabled: enabled,
                  radius: 11,
                  minHeight: 44,
                  padding: const EdgeInsets.symmetric(horizontal: 13),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          selected?.label ?? widget.hint ?? 'Selecione',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14.5,
                            fontWeight: FontWeight.w500,
                            color: selected == null
                                ? colors.onSurfaceVariant.withValues(alpha: .78)
                                : colors.onSurface,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      AnimatedRotation(
                        turns: _menuOpen ? .5 : 0,
                        duration: const Duration(milliseconds: 160),
                        child: Icon(
                          Icons.keyboard_arrow_down_rounded,
                          size: 20,
                          color: _menuOpen
                              ? colors.primary
                              : colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
      ),
    );

    if (widget.inline) return popup;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.showLabel && widget.label.isNotEmpty) ...[
          SaldoFieldLabel(widget.label),
          const SizedBox(height: 6),
        ],
        popup,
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

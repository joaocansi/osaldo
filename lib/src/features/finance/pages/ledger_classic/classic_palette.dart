import 'package:flutter/material.dart';

/// Shared color & typography tokens for all Ledger Classic screens and dialogs.
class LedgerPalette {
  const LedgerPalette({
    required this.dark,
    required this.bg,
    required this.toolbar,
    required this.head,
    required this.rowEven,
    required this.rowOdd,
    required this.border,
    required this.grid,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.blue,
    required this.amber,
    required this.accentBg,
    required this.accentInk,
  });

  factory LedgerPalette.of(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return dark
        ? const LedgerPalette(
            dark: true,
            bg: Color(0xff0B0E14),
            toolbar: Color(0xff131822),
            head: Color(0xff141A24),
            rowEven: Color(0xff0C1017),
            rowOdd: Color(0xff10141D),
            border: Color(0xff273042),
            grid: Color(0xff1B2230),
            ink: Color(0xffE8ECF4),
            muted: Color(0xff929CAE),
            green: Color(0xff34D399),
            red: Color(0xffF87171),
            blue: Color(0xff60A5FA),
            amber: Color(0xffFBBF24),
            accentBg: Color(0xffF4F5F7),
            accentInk: Color(0xff0C0F14),
          )
        : const LedgerPalette(
            dark: false,
            bg: Color(0xffFFFFFF),
            toolbar: Color(0xffF5F7FA),
            head: Color(0xffEEF2F6),
            rowEven: Color(0xffFFFFFF),
            rowOdd: Color(0xffF9FAFB),
            border: Color(0xffBFC7D2),
            grid: Color(0xffE5E7EB),
            ink: Color(0xff111827),
            muted: Color(0xff4B5563),
            green: Color(0xff047857),
            red: Color(0xffB91C1C),
            blue: Color(0xff1D4ED8),
            amber: Color(0xffB45309),
            accentBg: Color(0xff1E3A5F),
            accentInk: Color(0xffFFFFFF),
          );
  }

  final bool dark;
  final Color bg, toolbar, head, rowEven, rowOdd, border, grid;
  final Color ink, muted, green, red, blue, amber, accentBg, accentInk;

  TextStyle mono({
    double size = 12,
    FontWeight weight = FontWeight.w500,
    Color? color,
  }) => TextStyle(
    fontSize: size,
    fontWeight: weight,
    color: color ?? ink,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
}

/// Compact sharp-bordered toolbar strip used at the top of Classic tabs.
class LedgerBar extends StatelessWidget {
  const LedgerBar({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    return Container(
      height: 40,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: c.toolbar,
        border: Border(bottom: BorderSide(color: c.border)),
      ),
      child: Row(children: children),
    );
  }
}

/// Sharp 3px Classic button (primary or outline).
class LedgerButton extends StatelessWidget {
  const LedgerButton({
    super.key,
    required this.label,
    required this.onTap,
    this.primary = false,
    this.danger = false,
    this.icon,
  });

  final String label;
  final VoidCallback? onTap;
  final bool primary;
  final bool danger;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final bg = danger
        ? c.red
        : primary
        ? c.accentBg
        : c.bg;
    final fg = danger
        ? Colors.white
        : primary
        ? c.accentInk
        : c.ink;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(3),
      child: Opacity(
        opacity: onTap == null ? 0.45 : 1,
        child: Container(
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(3),
            border: Border.all(
              color: danger
                  ? c.red
                  : primary
                  ? c.accentBg
                  : c.border,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 13, color: fg),
                const SizedBox(width: 5),
              ],
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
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

/// Hairline box with a classic shaded header bar.
class LedgerPanel extends StatelessWidget {
  const LedgerPanel({
    super.key,
    required this.title,
    this.trailing,
    required this.child,
  });

  final String title;
  final Widget? trailing;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    return Container(
      decoration: BoxDecoration(
        color: c.bg,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            height: 28,
            padding: const EdgeInsets.symmetric(horizontal: 10),
            decoration: BoxDecoration(
              color: c.head,
              border: Border(bottom: BorderSide(color: c.border)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.4,
                      color: c.muted,
                    ),
                  ),
                ),
                if (trailing != null) ...[
                  const SizedBox(width: 8),
                  trailing!,
                ],
              ],
            ),
          ),
          child,
        ],
      ),
    );
  }
}

/// Option pair rendered inside [LedgerSelectField].
typedef LedgerSelectOption<T> = ({T value, String label});

/// Sharp-bordered desktop select control whose popup menu always anchors
/// directly below (or above if near the bottom edge) the trigger field with
/// identical width and compact 30px rows — never covering the trigger itself.
class LedgerSelectField<T> extends StatelessWidget {
  const LedgerSelectField({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
    this.label,
    this.hint = 'Selecione...',
    this.maxMenuHeight = 230,
  });

  final T? value;
  final List<LedgerSelectOption<T>> options;
  final ValueChanged<T>? onChanged;
  final String? label;
  final String hint;
  final double maxMenuHeight;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final enabled = onChanged != null && options.isNotEmpty;
    String? selectedLabel;
    for (final opt in options) {
      if (opt.value == value) {
        selectedLabel = opt.label;
        break;
      }
    }

    final trigger = LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : 220.0;
        return PopupMenuButton<T>(
          enabled: enabled,
          tooltip: '',
          position: PopupMenuPosition.under,
          offset: const Offset(0, 2),
          padding: EdgeInsets.zero,
          color: c.bg,
          surfaceTintColor: Colors.transparent,
          elevation: 3,
          menuPadding: const EdgeInsets.symmetric(vertical: 2),
          constraints: BoxConstraints(
            minWidth: width,
            maxWidth: width,
            maxHeight: maxMenuHeight,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(3),
            side: BorderSide(color: c.border),
          ),
          onSelected: (selected) => onChanged?.call(selected),
          itemBuilder: (_) => [
            for (final opt in options)
              PopupMenuItem<T>(
                value: opt.value,
                height: 30,
                padding: const EdgeInsets.symmetric(horizontal: 10),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        opt.label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: opt.value == value
                              ? FontWeight.w700
                              : FontWeight.w500,
                          color: opt.value == value ? c.blue : c.ink,
                        ),
                      ),
                    ),
                    if (opt.value == value) ...[
                      const SizedBox(width: 6),
                      Icon(Icons.check, size: 13, color: c.blue),
                    ],
                  ],
                ),
              ),
          ],
          child: Opacity(
            opacity: enabled ? 1 : 0.55,
            child: Container(
              height: 34,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: c.bg,
                borderRadius: BorderRadius.circular(3),
                border: Border.all(color: c.border),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      selectedLabel ?? hint,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12.5,
                        color: selectedLabel == null ? c.muted : c.ink,
                      ),
                    ),
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    Icons.keyboard_arrow_down_rounded,
                    size: 16,
                    color: c.muted,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );

    if (label == null) return trigger;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label!,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: c.muted,
          ),
        ),
        const SizedBox(height: 4),
        trigger,
      ],
    );
  }
}

/// Sharp-bordered 34px Ledger Classic text input with a static top label,
/// matching [LedgerSelectField] pixel-for-pixel when placed side by side.
class LedgerTextField extends StatelessWidget {
  const LedgerTextField({
    super.key,
    required this.controller,
    this.label,
    this.hint,
    this.autofocus = false,
    this.obscureText = false,
    this.mono = false,
    this.keyboardType,
    this.maxLength,
    this.onSubmitted,
  });

  final TextEditingController controller;
  final String? label;
  final String? hint;
  final bool autofocus;
  final bool obscureText;
  final bool mono;
  final TextInputType? keyboardType;
  final int? maxLength;
  final ValueChanged<String>? onSubmitted;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(3),
      borderSide: BorderSide(color: c.border),
    );
    final field = SizedBox(
      height: 34,
      child: TextField(
        controller: controller,
        autofocus: autofocus,
        obscureText: obscureText,
        keyboardType: keyboardType,
        maxLength: maxLength,
        maxLines: 1,
        textAlignVertical: TextAlignVertical.center,
        style: mono
            ? c.mono(size: 13)
            : TextStyle(fontSize: 12.5, color: c.ink),
        onSubmitted: onSubmitted,
        decoration: InputDecoration(
          hintText: hint,
          hintStyle: TextStyle(fontSize: 12, color: c.muted),
          counterText: '',
          filled: true,
          fillColor: c.bg,
          isDense: true,
          constraints: const BoxConstraints.tightFor(height: 34),
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 10,
            vertical: 0,
          ),
          border: border,
          enabledBorder: border,
          focusedBorder: border.copyWith(
            borderSide: BorderSide(color: c.blue, width: 1.5),
          ),
        ),
      ),
    );
    if (label == null) return field;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label!,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: c.muted,
          ),
        ),
        const SizedBox(height: 4),
        field,
      ],
    );
  }
}

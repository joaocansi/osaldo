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
          height: 28,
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

part of '../../ledger_classic_tabs.dart';

/// Shared light/dark hairline table color tokens for Ledger Classic tabs.
class _ClassicTabColors {
  const _ClassicTabColors({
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
  });

  factory _ClassicTabColors.of(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return dark
        ? const _ClassicTabColors(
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
          )
        : const _ClassicTabColors(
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
          );
  }

  final Color bg, toolbar, head, rowEven, rowOdd, border, grid;
  final Color ink, muted, green, red, blue, amber;
}

/// Top 44px tab toolbar with horizontally scrollable left controls and a
/// pinned right slot (typically [_InlineMonthStepper]).
class _TabToolbar extends StatelessWidget {
  const _TabToolbar({required this.c, required this.left, required this.right});

  final _ClassicTabColors c;
  final List<Widget> left;
  final Widget right;

  @override
  Widget build(BuildContext context) => Container(
    height: 44,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: c.toolbar,
      border: Border(bottom: BorderSide(color: c.border)),
    ),
    child: Row(
      children: [
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(spacing: 6, children: left),
          ),
        ),
        const SizedBox(width: 8),
        right,
      ],
    ),
  );
}

/// Compact `‹ Mês Ano ›` month switcher embedded in tab toolbars.
class _InlineMonthStepper extends StatelessWidget {
  const _InlineMonthStepper({
    required this.c,
    required this.month,
    required this.onChanged,
  });

  final _ClassicTabColors c;
  final DateTime month;
  final ValueChanged<DateTime> onChanged;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: 4,
    children: [
      _stepperBtn('‹', () => onChanged(addMonths(month, -1))),
      Container(
        height: 30,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: c.rowEven,
          border: Border.all(color: c.border),
          borderRadius: BorderRadius.circular(3),
        ),
        child: Text(
          monthLabel(month),
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: c.ink,
          ),
        ),
      ),
      _stepperBtn('›', () => onChanged(addMonths(month, 1))),
    ],
  );

  Widget _stepperBtn(String glyph, VoidCallback onTap) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(3),
    child: Container(
      width: 30,
      height: 30,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: c.rowEven,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Text(
        glyph,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w600,
          color: c.ink,
        ),
      ),
    ),
  );
}

/// Sharp-cornered 30px filter toggle chip used in tab toolbars.
class _TabFilterChip extends StatelessWidget {
  const _TabFilterChip({
    required this.c,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final _ClassicTabColors c;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final activeBorder = dark
        ? const Color(0xff60A5FA)
        : const Color(0xff1E3A5F);
    final activeBg = dark
        ? const Color(0xff1A2438)
        : const Color(0xffE5ECF5);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(3),
      child: Container(
        height: 30,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? activeBg : c.rowEven,
          border: Border.all(color: selected ? activeBorder : c.border),
          borderRadius: BorderRadius.circular(3),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? c.ink : c.muted,
          ),
        ),
      ),
    );
  }
}

/// Keeps spreadsheet headers and rows aligned while enabling smooth horizontal
/// scrolling when the desktop window is narrower than [minWidth].
class _ResponsiveSheet extends StatelessWidget {
  const _ResponsiveSheet({
    required this.minWidth,
    required this.header,
    required this.body,
  });

  final double minWidth;
  final Widget header;
  final Widget body;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      final w = constraints.maxWidth > minWidth
          ? constraints.maxWidth
          : minWidth;
      return SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SizedBox(
          width: w,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              header,
              Expanded(child: body),
            ],
          ),
        ),
      );
    },
  );
}

/// Sticky table column header row shared by all Classic spreadsheet tabs.
class _SheetHeader extends StatelessWidget {
  const _SheetHeader({required this.c, required this.cells});

  final _ClassicTabColors c;
  final List<({String label, int flex, bool right})> cells;

  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(
      color: c.head,
      border: Border(bottom: BorderSide(color: c.border)),
    ),
    child: Row(
      children: [
        for (var i = 0; i < cells.length; i++)
          Expanded(
            flex: cells[i].flex,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
              decoration: BoxDecoration(
                border: i == cells.length - 1
                    ? null
                    : Border(right: BorderSide(color: c.grid)),
              ),
              child: Text(
                cells[i].label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: cells[i].right ? TextAlign.right : TextAlign.left,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  color: c.muted,
                  letterSpacing: 0.35,
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

/// Single flex-sized spreadsheet data cell with tabular numerals.
class _Cell extends StatelessWidget {
  const _Cell(
    this.c,
    this.text, {
    required this.flex,
    this.right = false,
    this.bold = false,
    this.color,
  });

  final _ClassicTabColors c;
  final String text;
  final int flex;
  final bool right;
  final bool bold;
  final Color? color;

  @override
  Widget build(BuildContext context) => Expanded(
    flex: flex,
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        border: Border(right: BorderSide(color: c.grid)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: right ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 13,
          fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
          color: color ?? c.ink,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    ),
  );
}

/// Inline row action button (`Extrato`, `Editar`, `Pagar`).
class _MiniAction extends StatelessWidget {
  const _MiniAction(this.c, this.label, this.onTap, {this.accent = false});

  final _ClassicTabColors c;
  final String label;
  final VoidCallback onTap;
  final bool accent;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: accent ? c.green.withValues(alpha: .14) : c.toolbar,
        border: Border.all(color: accent ? c.green : c.border),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w600,
          color: accent ? c.green : c.ink,
        ),
      ),
    ),
  );
}

part of '../../ledger_classic_desktop_shell.dart';

/// Light and Dark high-contrast color tokens for the Ledger Classic desktop
/// workspace. Colors are intentionally flat with crisp 1px gridlines.
class _LedgerPalette {
  const _LedgerPalette({
    required this.canvas,
    required this.chrome,
    required this.toolbar,
    required this.treeBg,
    required this.paneHead,
    required this.subHead,
    required this.rowOdd,
    required this.rowEven,
    required this.rowSelected,
    required this.border,
    required this.gridLine,
    required this.inputBg,
    required this.primaryBtnBg,
    required this.primaryBtnFg,
    required this.primaryBtnBorder,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.blue,
    required this.amber,
    required this.badgePaidBg,
    required this.badgePaidBorder,
    required this.badgePendBg,
    required this.badgePendBorder,
  });

  factory _LedgerPalette.of(bool dark) => dark
      ? const _LedgerPalette(
          canvas: Color(0xff090B10),
          chrome: Color(0xff0F131B),
          toolbar: Color(0xff131822),
          treeBg: Color(0xff0D1017),
          paneHead: Color(0xff141A24),
          subHead: Color(0xff181F2B),
          rowOdd: Color(0xff10141D),
          rowEven: Color(0xff0C1017),
          rowSelected: Color(0xff1A2840),
          border: Color(0xff273042),
          gridLine: Color(0xff1B2230),
          inputBg: Color(0xff0A0D13),
          primaryBtnBg: Color(0xffF4F5F7),
          primaryBtnFg: Color(0xff0C0F14),
          primaryBtnBorder: Color(0xffF4F5F7),
          ink: Color(0xffE8ECF4),
          muted: Color(0xff929CAE),
          green: Color(0xff34D399),
          red: Color(0xffF87171),
          blue: Color(0xff60A5FA),
          amber: Color(0xffFBBF24),
          badgePaidBg: Color(0xff0F2920),
          badgePaidBorder: Color(0xff1E5E46),
          badgePendBg: Color(0xff2B210E),
          badgePendBorder: Color(0xff6E4F16),
        )
      : const _LedgerPalette(
          canvas: Color(0xffDFE3E8),
          chrome: Color(0xffEAEFF4),
          toolbar: Color(0xffF5F7FA),
          treeBg: Color(0xffF8FAFC),
          paneHead: Color(0xffE5EAF0),
          subHead: Color(0xffEEF2F6),
          rowOdd: Color(0xffF9FAFB),
          rowEven: Color(0xffFFFFFF),
          rowSelected: Color(0xffDBEAFE),
          border: Color(0xffBFC7D2),
          gridLine: Color(0xffE5E7EB),
          inputBg: Color(0xffFFFFFF),
          primaryBtnBg: Color(0xff1E3A5F),
          primaryBtnFg: Color(0xffFFFFFF),
          primaryBtnBorder: Color(0xff152943),
          ink: Color(0xff111827),
          muted: Color(0xff4B5563),
          green: Color(0xff047857),
          red: Color(0xffB91C1C),
          blue: Color(0xff1D4ED8),
          amber: Color(0xffB45309),
          badgePaidBg: Color(0xffECFDF5),
          badgePaidBorder: Color(0xffA7F3D0),
          badgePendBg: Color(0xffFFFBEB),
          badgePendBorder: Color(0xffFDE68A),
        );

  final Color canvas, chrome, toolbar, treeBg, paneHead, subHead;
  final Color rowOdd, rowEven, rowSelected, border, gridLine, inputBg;
  final Color primaryBtnBg, primaryBtnFg, primaryBtnBorder;
  final Color ink, muted, green, red, blue, amber;
  final Color badgePaidBg, badgePaidBorder, badgePendBg, badgePendBorder;
}

/// Compact 30px desktop toolbar button with sharp 3px borders.
class _ClassicBtn extends StatelessWidget {
  const _ClassicBtn({
    required this.palette,
    required this.label,
    this.onTap,
    this.primary = false,
  });

  final _LedgerPalette palette;
  final String label;
  final VoidCallback? onTap;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    return Material(
      color: primary ? palette.primaryBtnBg : palette.inputBg,
      borderRadius: BorderRadius.circular(3),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(3),
        child: Container(
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(3),
            border: Border.all(
              color: primary ? palette.primaryBtnBorder : palette.border,
            ),
          ),
          child: Center(
            widthFactor: 1,
            child: Text(
              label,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: primary
                    ? palette.primaryBtnFg
                    : (enabled
                          ? palette.ink
                          : palette.muted.withValues(alpha: .5)),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Single cell inside the top 6-KPI financial summary strip.
class _KpiCell extends StatelessWidget {
  const _KpiCell({
    required this.palette,
    required this.label,
    required this.value,
    required this.sub,
    this.valueColor,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final String sub;
  final Color? valueColor;
  final bool last;

  @override
  Widget build(BuildContext context) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: palette.muted,
              letterSpacing: 0.45,
            ),
          ),
          const SizedBox(height: 3),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: TextStyle(
                fontSize: 17.5,
                fontWeight: FontWeight.w800,
                color: valueColor ?? palette.ink,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
          const SizedBox(height: 1),
          Text(
            sub,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11, color: palette.muted),
          ),
        ],
      ),
    ),
  );
}

/// Shaded 30px title strip rendered at the top of each desktop pane.
class _PaneHeader extends StatelessWidget {
  const _PaneHeader({
    required this.palette,
    required this.left,
    required this.right,
  });

  final _LedgerPalette palette;
  final String left;
  final String right;

  @override
  Widget build(BuildContext context) => Container(
    height: 30,
    padding: const EdgeInsets.symmetric(horizontal: 12),
    decoration: BoxDecoration(
      color: palette.paneHead,
      border: Border(bottom: BorderSide(color: palette.border)),
    ),
    child: Row(
      children: [
        Expanded(
          child: Text(
            left,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: palette.muted,
              letterSpacing: 0.45,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          right,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: palette.ink,
            fontFeatures: const [FontFeature.tabularFigures()],
          ),
        ),
      ],
    ),
  );
}

/// Group header row inside the left account tree (e.g. Assets, Liabilities).
class _TreeSection extends StatelessWidget {
  const _TreeSection({
    required this.palette,
    required this.label,
    required this.value,
    this.valueColor,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
    decoration: BoxDecoration(
      color: palette.subHead,
      border: Border.symmetric(
        horizontal: BorderSide(color: palette.gridLine),
      ),
    ),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: palette.muted,
            ),
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: valueColor ?? palette.ink,
            fontFeatures: const [FontFeature.tabularFigures()],
          ),
        ),
      ],
    ),
  );
}

/// Clickable account/card/fixed leaf item inside the left account tree.
class _TreeRow extends StatelessWidget {
  const _TreeRow({
    required this.palette,
    required this.label,
    required this.value,
    this.valueColor,
    this.selected = false,
    this.indent = 20,
    this.onTap,
    this.onDoubleTap,
  });

  final _LedgerPalette palette;
  final String label;
  final String value;
  final Color? valueColor;
  final bool selected;
  final double indent;
  final VoidCallback? onTap;
  final VoidCallback? onDoubleTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    onDoubleTap: onDoubleTap,
    child: Container(
      padding: EdgeInsets.fromLTRB(indent, 7, 12, 7),
      decoration: BoxDecoration(
        color: selected ? palette.rowSelected : Colors.transparent,
        border: Border(bottom: BorderSide(color: palette.gridLine)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: palette.ink,
              ),
            ),
          ),
          const SizedBox(width: 8),
          Text(
            value,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
              color: valueColor ?? palette.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    ),
  );
}

/// Dense spreadsheet column header cell (`<th>`).
class _Th extends StatelessWidget {
  const _Th({
    required this.palette,
    required this.text,
    this.width,
    this.alignRight = false,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String text;
  final double? width;
  final bool alignRight;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final child = Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: alignRight ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: palette.muted,
          letterSpacing: 0.35,
        ),
      ),
    );
    return width == null ? child : SizedBox(width: width, child: child);
  }
}

/// Dense spreadsheet data cell (`<td>`) with tabular numerals enabled.
class _Td extends StatelessWidget {
  const _Td({
    required this.palette,
    required this.text,
    this.width,
    this.alignRight = false,
    this.bold = false,
    this.color,
    this.last = false,
  });

  final _LedgerPalette palette;
  final String text;
  final double? width;
  final bool alignRight;
  final bool bold;
  final Color? color;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final child = Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(right: BorderSide(color: palette.gridLine)),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: alignRight ? TextAlign.right : TextAlign.left,
        style: TextStyle(
          fontSize: 13,
          fontWeight: bold ? FontWeight.w700 : FontWeight.w500,
          color: color ?? palette.ink,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
    return width == null ? child : SizedBox(width: width, child: child);
  }
}

import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the OSaldo identity (Matte Obsidian Dark, Architectural
/// Stone Light, and restrained Blue/Green semantic accents).
abstract final class SaldoBrandColors {
  // Primary neutral ink & restrained accents
  static const forestDeep = Color(0xff111318);
  static const forest = Color(0xff181B22);
  static const moss = Color(0xff1D4ED8);
  static const sageSoft = Color(0xffEAF0FF);
  static const sageBorder = Color(0xffCBD5E1);
  static const sageDark = Color(0xffF4F5F7);
  static const sageDarkContainer = Color(0xff1C212C);

  // Restrained semantic accents (sober blue & green only)
  static const accentBlueDark = Color(0xff3B82F6);
  static const accentBlueLight = Color(0xff1D4ED8);
  static const accentGreenDark = Color(0xff34D399);
  static const accentGreenLight = Color(0xff15803D);
  static const accentRedDark = Color(0xffF87171);
  static const accentRedLight = Color(0xffC83E3B);
  static const accentAmberDark = Color(0xffFBBF24);
  static const accentAmberLight = Color(0xffB45309);

  // Official 4A Emerald brand ramp
  static const emeraldDeep = Color(0xff059669);
  static const emeraldCore = Color(0xff10B981);
  static const emeraldMint = Color(0xff6EE7B7);

  // Architectural stone / zinc light neutrals
  static const beige50 = Color(0xffF1F2F4);
  static const beige100 = Color(0xffE9EBEF);
  static const beige200 = Color(0xffE2E5EB);
  static const beige300 = Color(0xffCBD1DC);

  // White & light gray
  static const white = Color(0xffFFFFFF);
  static const offWhite = Color(0xffF6F7F9);
  static const gray100 = Color(0xffECEEF2);
  static const gray200 = Color(0xffDFE3EA);

  // Ink & matte obsidian dark surfaces (zero luminescence)
  static const ink = Color(0xff111318);
  static const muted = Color(0xff636A78);
  static const darkCanvas = Color(0xff0B0D11);
  static const darkSidebar = Color(0xff0F1218);
  static const darkSurface = Color(0xff13161E);
  static const darkSurfaceHigh = Color(0xff1A1E28);
  static const darkBorder = Color(0xff232834);
  static const darkMuted = Color(0xff9097A6);
}

/// Paints the official 4A aerodynamic OSaldo emblem used by [SaldoMark] and
/// launcher icon assets.
void paintSaldoMarkAsset(
  Canvas canvas,
  double size, {
  bool showBackground = true,
  bool monochrome = false,
}) {
  if (showBackground) {
    final rect = Rect.fromLTWH(0, 0, size, size);
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(size * .233));
    canvas.drawRRect(
      rrect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xff191E28), Color(0xff0A0C11)],
        ).createShader(rect),
    );
  }

  if (monochrome) {
    _paintUpperBlade(canvas, size, monochrome: true, darkMode: true);
    _paintLowerBlade(canvas, size, monochrome: true);
    return;
  }

  _paintUpperBlade(canvas, size, monochrome: false, darkMode: true);
  _paintLowerBlade(canvas, size, monochrome: false);
  _paintUpperFacet(canvas, size);
}

class SaldoMark extends StatelessWidget {
  const SaldoMark({
    super.key,
    this.size = 40,
    this.progress = 1,
    this.showEntrancePath = false,
    this.showBackground = true,
  });

  final double size;
  final double progress;
  final bool showEntrancePath;
  final bool showBackground;

  @override
  Widget build(BuildContext context) {
    final value = progress.clamp(0.0, 1.0);
    final dark = Theme.of(context).brightness == Brightness.dark;
    final useLightUpperBlade = showBackground || dark;

    return Semantics(
      image: true,
      label: 'Logo OSaldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: showBackground
              ? const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xff191E28), Color(0xff0A0C11)],
                )
              : null,
          borderRadius: BorderRadius.circular(size * .233),
          border: showBackground
              ? Border.all(
                  color: dark
                      ? Colors.white.withValues(alpha: .13)
                      : Colors.black.withValues(alpha: .08),
                  width: 1,
                )
              : null,
        ),
        child: SizedBox.square(
          dimension: size,
          child: Stack(
            clipBehavior: showEntrancePath ? Clip.none : Clip.hardEdge,
            children: [
              _AnimatedMarkPart(
                key: const ValueKey('saldo-crescent'),
                size: size,
                entrance: _interval(value, 0, .30),
                startOffset: Offset(-size * .85, size * .18),
                startRotation: -math.pi * .45,
                painter: _UpperBladePainter(darkMode: useLightUpperBlade),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-coin'),
                size: size,
                entrance: _interval(value, .25, .58),
                startOffset: Offset(size * .85, -size * .18),
                startRotation: math.pi * .45,
                painter: const _LowerBladePainter(),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-prompt'),
                size: size,
                entrance: _interval(value, .56, .78),
                startOffset: Offset(0, -size * .25),
                startRotation: 0,
                painter: _UpperFacetPainter(visible: useLightUpperBlade),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static double _interval(double value, double start, double end) => Curves
      .easeInOutCubic
      .transform(((value - start) / (end - start)).clamp(0, 1));
}

/// Clean geometric wordmark used beside or below [SaldoMark].
class SaldoWordmark extends StatelessWidget {
  const SaldoWordmark({super.key, this.fontSize = 21, this.color});

  final double fontSize;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final defaultColor = dark
        ? SaldoBrandColors.sageDark
        : SaldoBrandColors.ink;
    return Text(
      'OSaldo',
      maxLines: 1,
      style: TextStyle(
        color: color ?? defaultColor,
        fontSize: fontSize,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.5,
      ),
    );
  }
}

class _AnimatedMarkPart extends StatelessWidget {
  const _AnimatedMarkPart({
    super.key,
    required this.size,
    required this.entrance,
    required this.startOffset,
    required this.startRotation,
    required this.painter,
  });

  final double size;
  final double entrance;
  final Offset startOffset;
  final double startRotation;
  final CustomPainter painter;

  @override
  Widget build(BuildContext context) => Transform.translate(
    offset: Offset.lerp(startOffset, Offset.zero, entrance)!,
    child: Transform.rotate(
      angle: startRotation * (1 - entrance),
      child: Transform.scale(
        scale: .45 + entrance * .55,
        child: Opacity(
          opacity: entrance,
          child: CustomPaint(size: Size.square(size), painter: painter),
        ),
      ),
    ),
  );
}

class _UpperBladePainter extends CustomPainter {
  const _UpperBladePainter({required this.darkMode});

  final bool darkMode;

  @override
  void paint(Canvas canvas, Size size) => _paintUpperBlade(
    canvas,
    size.width,
    monochrome: false,
    darkMode: darkMode,
  );

  @override
  bool shouldRepaint(covariant _UpperBladePainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _LowerBladePainter extends CustomPainter {
  const _LowerBladePainter();

  @override
  void paint(Canvas canvas, Size size) =>
      _paintLowerBlade(canvas, size.width, monochrome: false);

  @override
  bool shouldRepaint(covariant _LowerBladePainter oldDelegate) => false;
}

class _UpperFacetPainter extends CustomPainter {
  const _UpperFacetPainter({required this.visible});

  final bool visible;

  @override
  void paint(Canvas canvas, Size size) {
    if (!visible) return;
    _paintUpperFacet(canvas, size.width);
  }

  @override
  bool shouldRepaint(covariant _UpperFacetPainter oldDelegate) =>
      oldDelegate.visible != visible;
}

/// Official 4A upper pearl-white aerodynamic blade (120×120 coordinate space).
void _paintUpperBlade(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
}) {
  final s = size / 120.0;
  final path = Path()
    ..moveTo(24 * s, 64 * s)
    ..cubicTo(22 * s, 36 * s, 44 * s, 17 * s, 72 * s, 21 * s)
    ..cubicTo(85 * s, 23 * s, 94 * s, 31 * s, 99 * s, 42 * s)
    ..cubicTo(87 * s, 35 * s, 74 * s, 34 * s, 62 * s, 40 * s)
    ..cubicTo(51 * s, 45 * s, 45 * s, 55 * s, 44 * s, 68 * s)
    ..cubicTo(35 * s, 70 * s, 27 * s, 68 * s, 24 * s, 64 * s)
    ..close();

  final rect = Rect.fromLTWH(0, 0, size, size);
  final paint = Paint()..style = PaintingStyle.fill;
  if (monochrome) {
    paint.color = Colors.white;
  } else {
    paint.shader = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: darkMode
          ? const [Color(0xffFFFFFF), Color(0xffC8D2E0)]
          : const [Color(0xff111318), Color(0xff2B313F)],
    ).createShader(rect);
  }
  canvas.drawPath(path, paint);
}

/// Official 4A lower emerald aerodynamic blade (120×120 coordinate space).
void _paintLowerBlade(
  Canvas canvas,
  double size, {
  required bool monochrome,
}) {
  final s = size / 120.0;
  final path = Path()
    ..moveTo(96 * s, 56 * s)
    ..cubicTo(98 * s, 84 * s, 76 * s, 103 * s, 48 * s, 99 * s)
    ..cubicTo(35 * s, 97 * s, 26 * s, 89 * s, 21 * s, 78 * s)
    ..cubicTo(33 * s, 85 * s, 46 * s, 86 * s, 58 * s, 80 * s)
    ..cubicTo(69 * s, 75 * s, 75 * s, 65 * s, 76 * s, 52 * s)
    ..cubicTo(85 * s, 50 * s, 93 * s, 52 * s, 96 * s, 56 * s)
    ..close();

  final rect = Rect.fromLTWH(0, 0, size, size);
  final paint = Paint()..style = PaintingStyle.fill;
  if (monochrome) {
    paint.color = Colors.white;
  } else {
    paint.shader = const LinearGradient(
      begin: Alignment.bottomLeft,
      end: Alignment.topRight,
      stops: [0.0, 0.55, 1.0],
      colors: [
        SaldoBrandColors.emeraldDeep,
        SaldoBrandColors.emeraldCore,
        SaldoBrandColors.emeraldMint,
      ],
    ).createShader(rect);
  }
  canvas.drawPath(path, paint);
}

/// Subtle inner metallic facet highlight on the 4A upper blade.
void _paintUpperFacet(Canvas canvas, double size) {
  final s = size / 120.0;
  final path = Path()
    ..moveTo(33 * s, 58 * s)
    ..cubicTo(35 * s, 40 * s, 50 * s, 28 * s, 69 * s, 29 * s)
    ..cubicTo(56 * s, 34 * s, 46 * s, 44 * s, 43 * s, 58 * s)
    ..close();

  canvas.drawPath(
    path,
    Paint()
      ..style = PaintingStyle.fill
      ..color = Colors.white.withValues(alpha: .42),
  );
}

import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the OSaldo identity (Matte Obsidian Dark, Architectural
/// Stone Light, Warm Ivory + Matte Sand brand mark, and restrained semantic
/// accents).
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

  // Official OSaldo Woven-S Growth brand colors
  static const markCanvas = Color(0xff13171C);
  static const markIvory = Color(0xffEBE8E0);
  static const markSand = Color(0xffC4B090);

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

/// Paints the official OSaldo woven S + upward growth arrow emblem used by
/// [SaldoMark] and launcher icon assets.
void paintSaldoMarkAsset(
  Canvas canvas,
  double size, {
  bool showBackground = true,
  bool monochrome = false,
}) {
  if (showBackground) {
    final rect = Rect.fromLTWH(0, 0, size, size);
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(size * .233));
    canvas.drawRRect(rrect, Paint()..color = SaldoBrandColors.markCanvas);
  }

  canvas.save();
  // Keep adaptive icon foreground/monochrome safely inside Android's 66% mask.
  if (!showBackground) {
    final half = size / 2;
    canvas.translate(half, half);
    canvas.scale(0.72);
    canvas.translate(-half, -half);
  }

  if (monochrome) {
    _paintSandBarFull(canvas, size, monochrome: true);
    _paintIvorySArrow(canvas, size, monochrome: true, darkMode: true);
    canvas.restore();
    return;
  }

  _paintSandBarFull(canvas, size, monochrome: false);
  _paintIvorySArrow(canvas, size, monochrome: false, darkMode: true);
  _paintSandBarWeaveCaps(canvas, size);
  canvas.restore();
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
    final useLightInk = showBackground || dark;

    return Semantics(
      image: true,
      label: 'Logo OSaldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: showBackground ? SaldoBrandColors.markCanvas : null,
          borderRadius: BorderRadius.circular(size * .233),
          border: showBackground
              ? Border.all(
                  color: dark
                      ? Colors.white.withValues(alpha: .10)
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
                key: const ValueKey('saldo-coin'),
                size: size,
                entrance: _interval(value, .25, .58),
                startOffset: Offset(0, size * .55),
                startRotation: 0,
                painter: const _SandBarFullPainter(),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-crescent'),
                size: size,
                entrance: _interval(value, 0, .30),
                startOffset: Offset(-size * .65, size * .18),
                startRotation: -math.pi * .22,
                painter: _IvorySArrowPainter(darkMode: useLightInk),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-prompt'),
                size: size,
                entrance: _interval(value, .56, .78),
                startOffset: Offset(0, -size * .18),
                startRotation: 0,
                painter: const _SandBarWeaveCapsPainter(),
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

class _SandBarFullPainter extends CustomPainter {
  const _SandBarFullPainter();

  @override
  void paint(Canvas canvas, Size size) =>
      _paintSandBarFull(canvas, size.width, monochrome: false);

  @override
  bool shouldRepaint(covariant _SandBarFullPainter oldDelegate) => false;
}

class _IvorySArrowPainter extends CustomPainter {
  const _IvorySArrowPainter({required this.darkMode});

  final bool darkMode;

  @override
  void paint(Canvas canvas, Size size) => _paintIvorySArrow(
    canvas,
    size.width,
    monochrome: false,
    darkMode: darkMode,
  );

  @override
  bool shouldRepaint(covariant _IvorySArrowPainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _SandBarWeaveCapsPainter extends CustomPainter {
  const _SandBarWeaveCapsPainter();

  @override
  void paint(Canvas canvas, Size size) =>
      _paintSandBarWeaveCaps(canvas, size.width);

  @override
  bool shouldRepaint(covariant _SandBarWeaveCapsPainter oldDelegate) => false;
}

/// Full matte-sand vertical bar behind the center crossing of the S (120×120).
void _paintSandBarFull(Canvas canvas, double size, {required bool monochrome}) {
  final s = size / 120.0;
  final paint = Paint()
    ..style = PaintingStyle.fill
    ..color = monochrome ? Colors.white : SaldoBrandColors.markSand;
  canvas.drawRect(Rect.fromLTWH(56.2 * s, 14.5 * s, 7.6 * s, 91.0 * s), paint);
}

/// Top & bottom segments of the sand bar painted OVER the top and bottom arches
/// of the ivory S to recreate the signature woven over-under-over depth.
void _paintSandBarWeaveCaps(Canvas canvas, double size) {
  final s = size / 120.0;
  final paint = Paint()
    ..style = PaintingStyle.fill
    ..color = SaldoBrandColors.markSand;
  // Upper weave (over top arch of S)
  canvas.drawRect(Rect.fromLTWH(56.2 * s, 14.5 * s, 7.6 * s, 30.0 * s), paint);
  // Lower weave (over bottom arch of S)
  canvas.drawRect(Rect.fromLTWH(56.2 * s, 76.0 * s, 7.6 * s, 29.5 * s), paint);
}

/// Warm-ivory geometric "S" sweeping up-right into a sharp growth arrow
/// (120×120 coordinate space).
void _paintIvorySArrow(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
}) {
  final s = size / 120.0;
  final inkColor = monochrome
      ? Colors.white
      : (darkMode ? SaldoBrandColors.markIvory : SaldoBrandColors.ink);

  final strokePaint = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 10.6 * s
    ..strokeCap = StrokeCap.butt
    ..strokeJoin = StrokeJoin.miter
    ..strokeMiterLimit = 6.0
    ..color = inkColor;

  final sPath = Path()
    // Bottom-left open end of the S
    ..moveTo(39.0 * s, 73.5 * s)
    // Lower curve sweeping through bottom apex (60, 92.2) up to right belly (79.8, 74.5)
    ..cubicTo(39.0 * s, 86.2 * s, 48.2 * s, 92.4 * s, 60.0 * s, 92.4 * s)
    ..cubicTo(72.6 * s, 92.4 * s, 79.8 * s, 84.8 * s, 79.8 * s, 75.0 * s)
    // Diagonal crossing over the center sand bar (60, 59.5) to left upper belly (40.4, 42.5)
    ..cubicTo(79.8 * s, 64.5 * s, 70.6 * s, 62.0 * s, 60.0 * s, 59.2 * s)
    ..cubicTo(48.8 * s, 56.2 * s, 40.4 * s, 52.8 * s, 40.4 * s, 42.2 * s)
    // Upper arch sweeping through top apex (60, 26.8) and turning into the arrow elbow
    ..cubicTo(40.4 * s, 32.0 * s, 48.6 * s, 26.4 * s, 60.0 * s, 26.4 * s)
    ..cubicTo(68.2 * s, 26.4 * s, 74.6 * s, 29.8 * s, 78.6 * s, 36.2 * s)
    // Sharp upward-right diagonal arrow shaft
    ..lineTo(90.5 * s, 25.0 * s);

  canvas.drawPath(sPath, strokePaint);

  // Crisp arrowhead pointing up-right (~42°)
  final arrowHead = Path()
    ..moveTo(99.5 * s, 17.5 * s)
    ..lineTo(81.5 * s, 21.8 * s)
    ..lineTo(94.6 * s, 36.2 * s)
    ..close();

  canvas.drawPath(
    arrowHead,
    Paint()
      ..style = PaintingStyle.fill
      ..color = inkColor,
  );
}

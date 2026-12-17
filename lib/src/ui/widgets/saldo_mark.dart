import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the OSaldo identity (Matte Obsidian Dark, Architectural
/// Stone Light, Warm Ivory + Brushed Champagne-Sand brand mark, and restrained
/// semantic accents).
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
  static const markCanvasTop = Color(0xff1B202A);
  static const markCanvas = Color(0xff13171C);
  static const markCanvasBottom = Color(0xff0B0E13);
  static const markIvoryTop = Color(0xffFFFFFF);
  static const markIvory = Color(0xffEAE6DC);
  static const markSandTop = Color(0xffE5CFA3);
  static const markSand = Color(0xffC6A97B);
  static const markSandDeep = Color(0xff967B52);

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

/// Paints the official refined OSaldo woven S + upward growth arrow emblem used
/// by [SaldoMark], launcher icons, and brand export packs.
void paintSaldoMarkAsset(
  Canvas canvas,
  double size, {
  bool showBackground = true,
  bool monochrome = false,
  bool darkMode = true,
}) {
  final bounds = Rect.fromLTWH(0, 0, size, size);
  if (showBackground) {
    final rrect = RRect.fromRectAndRadius(bounds, Radius.circular(size * .233));
    canvas.drawRRect(
      rrect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            SaldoBrandColors.markCanvasTop,
            SaldoBrandColors.markCanvasBottom,
          ],
        ).createShader(bounds),
    );
    if (size >= 48) {
      canvas.drawRRect(
        rrect.deflate(size * .006),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = size * .012
          ..color = Colors.white.withValues(alpha: .06),
      );
    }
  }

  // Isolate the woven mark in its own layer so negative-space weave cutouts
  // use true transparency (BlendMode.clear) and never leave dark artifacts on
  // transparent foregrounds or gradient backgrounds.
  canvas.saveLayer(bounds, Paint());
  if (!showBackground) {
    final half = size / 2;
    canvas.translate(half, half);
    canvas.scale(0.76);
    canvas.translate(-half, -half);
  }

  _paintWovenMark(
    canvas,
    size,
    monochrome: monochrome,
    darkMode: showBackground || darkMode,
  );
  canvas.restore();
}

void _paintWovenMark(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
}) {
  _paintSandPillarFull(canvas, size, monochrome: monochrome);
  _paintIvorySArrow(
    canvas,
    size,
    monochrome: monochrome,
    darkMode: darkMode,
    useClearCut: !monochrome,
  );
  if (!monochrome) {
    _paintSandPillarWeaveCaps(canvas, size, useClearCut: true);
  }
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
          gradient: showBackground
              ? const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    SaldoBrandColors.markCanvasTop,
                    SaldoBrandColors.markCanvasBottom,
                  ],
                )
              : null,
          borderRadius: BorderRadius.circular(size * .233),
          border: showBackground
              ? Border.all(
                  color: dark
                      ? Colors.white.withValues(alpha: .12)
                      : Colors.black.withValues(alpha: .08),
                  width: 1,
                )
              : null,
        ),
        child: SizedBox.square(
          dimension: size,
          child: value >= 1.0 && !showEntrancePath
              ? CustomPaint(
                  size: Size.square(size),
                  painter: _StaticWovenMarkPainter(darkMode: useLightInk),
                )
              : Stack(
                  clipBehavior: showEntrancePath ? Clip.none : Clip.hardEdge,
                  children: [
                    _AnimatedMarkPart(
                      key: const ValueKey('saldo-coin'),
                      size: size,
                      entrance: _interval(value, .25, .58),
                      startOffset: Offset(0, size * .55),
                      startRotation: 0,
                      painter: const _SandPillarFullPainter(),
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
                      painter: const _SandPillarWeaveCapsPainter(),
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

class _StaticWovenMarkPainter extends CustomPainter {
  const _StaticWovenMarkPainter({required this.darkMode});

  final bool darkMode;

  @override
  void paint(Canvas canvas, Size size) {
    final bounds = Offset.zero & size;
    canvas.saveLayer(bounds, Paint());
    _paintWovenMark(canvas, size.width, monochrome: false, darkMode: darkMode);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _StaticWovenMarkPainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _SandPillarFullPainter extends CustomPainter {
  const _SandPillarFullPainter();

  @override
  void paint(Canvas canvas, Size size) =>
      _paintSandPillarFull(canvas, size.width, monochrome: false);

  @override
  bool shouldRepaint(covariant _SandPillarFullPainter oldDelegate) => false;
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
    useClearCut: false,
  );

  @override
  bool shouldRepaint(covariant _IvorySArrowPainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _SandPillarWeaveCapsPainter extends CustomPainter {
  const _SandPillarWeaveCapsPainter();

  @override
  void paint(Canvas canvas, Size size) =>
      _paintSandPillarWeaveCaps(canvas, size.width, useClearCut: false);

  @override
  bool shouldRepaint(covariant _SandPillarWeaveCapsPainter oldDelegate) =>
      false;
}

Paint _sandGradientPaint(double size) => Paint()
  ..style = PaintingStyle.fill
  ..shader = const LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    stops: [0.0, 0.48, 1.0],
    colors: [
      SaldoBrandColors.markSandTop,
      SaldoBrandColors.markSand,
      SaldoBrandColors.markSandDeep,
    ],
  ).createShader(Rect.fromLTWH(0, size * 0.11, size, size * 0.78));

/// Full brushed champagne-gold vertical pillar (120×120 space).
void _paintSandPillarFull(
  Canvas canvas,
  double size, {
  required bool monochrome,
}) {
  final s = size / 120.0;
  final rrect = RRect.fromRectAndRadius(
    Rect.fromLTWH(56.2 * s, 13.0 * s, 7.6 * s, 94.0 * s),
    Radius.circular(3.8 * s),
  );
  final paint = monochrome
      ? (Paint()
          ..style = PaintingStyle.fill
          ..color = Colors.white)
      : _sandGradientPaint(size);
  canvas.drawRRect(rrect, paint);
}

/// Top & bottom segments of the champagne pillar painted OVER the S arches
/// with a true transparent negative-space cut gap for architectural weave depth.
void _paintSandPillarWeaveCaps(
  Canvas canvas,
  double size, {
  required bool useClearCut,
}) {
  final s = size / 120.0;
  final fillPaint = _sandGradientPaint(size);

  if (useClearCut) {
    final clearPaint = Paint()
      ..style = PaintingStyle.fill
      ..blendMode = BlendMode.clear;
    // Clean transparent negative-space cut strictly around the upper & lower S arch crossings
    canvas.drawRect(
      Rect.fromLTWH(53.4 * s, 19.0 * s, 13.2 * s, 17.5 * s),
      clearPaint,
    );
    canvas.drawRect(
      Rect.fromLTWH(53.4 * s, 84.0 * s, 13.2 * s, 17.5 * s),
      clearPaint,
    );
  }

  // Upper pillar cap (pill top, seamless join inside S)
  canvas.drawRRect(
    RRect.fromRectAndCorners(
      Rect.fromLTWH(56.2 * s, 13.0 * s, 7.6 * s, 29.0 * s),
      topLeft: Radius.circular(3.8 * s),
      topRight: Radius.circular(3.8 * s),
    ),
    fillPaint,
  );
  // Lower pillar cap (pill bottom, seamless join inside S)
  canvas.drawRRect(
    RRect.fromRectAndCorners(
      Rect.fromLTWH(56.2 * s, 78.0 * s, 7.6 * s, 29.0 * s),
      bottomLeft: Radius.circular(3.8 * s),
      bottomRight: Radius.circular(3.8 * s),
    ),
    fillPaint,
  );
}

/// Sculpted warm-ivory geometric "S" sweeping seamlessly into an upward-right
/// growth arrow (120×120 space).
void _paintIvorySArrow(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
  required bool useClearCut,
}) {
  final s = size / 120.0;

  final sPath = Path()
    ..moveTo(38.5 * s, 75.5 * s)
    ..cubicTo(38.5 * s, 87.8 * s, 47.8 * s, 93.4 * s, 60.0 * s, 93.4 * s)
    ..cubicTo(73.0 * s, 93.4 * s, 81.2 * s, 85.8 * s, 81.2 * s, 75.6 * s)
    ..cubicTo(81.2 * s, 64.8 * s, 71.4 * s, 62.2 * s, 60.0 * s, 59.4 * s)
    ..cubicTo(48.6 * s, 56.6 * s, 39.6 * s, 52.8 * s, 39.6 * s, 42.2 * s)
    ..cubicTo(39.6 * s, 31.8 * s, 48.2 * s, 26.4 * s, 60.0 * s, 26.4 * s)
    ..cubicTo(68.0 * s, 26.4 * s, 74.0 * s, 29.8 * s, 77.4 * s, 35.4 * s)
    ..lineTo(91.4 * s, 23.0 * s);

  // True transparent negative-space cut where the S center diagonal crosses OVER the pillar
  if (useClearCut) {
    final centerCrossing = Path()
      ..moveTo(50.0 * s, 56.8 * s)
      ..cubicTo(55.4 * s, 58.2 * s, 64.6 * s, 60.6 * s, 70.0 * s, 62.6 * s);
    canvas.drawPath(
      centerCrossing,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 15.8 * s
        ..strokeCap = StrokeCap.butt
        ..blendMode = BlendMode.clear,
    );
  }

  final rect = Rect.fromLTWH(20 * s, 14 * s, 84 * s, 84 * s);
  final strokePaint = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 10.6 * s
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round;

  final fillPaint = Paint()..style = PaintingStyle.fill;

  if (monochrome) {
    strokePaint.color = Colors.white;
    fillPaint.color = Colors.white;
  } else if (darkMode) {
    final shader = const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [SaldoBrandColors.markIvoryTop, SaldoBrandColors.markIvory],
    ).createShader(rect);
    strokePaint.shader = shader;
    fillPaint.shader = shader;
  } else {
    final shader = const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xff111318), Color(0xff2B313F)],
    ).createShader(rect);
    strokePaint.shader = shader;
    fillPaint.shader = shader;
  }

  canvas.drawPath(sPath, strokePaint);

  // Sleek, balanced dart arrowhead pointing cleanly up-right
  final arrowHead = Path()
    ..moveTo(101.2 * s, 15.2 * s)
    ..lineTo(82.0 * s, 19.6 * s)
    ..lineTo(89.8 * s, 25.2 * s)
    ..lineTo(95.2 * s, 34.4 * s)
    ..close();

  canvas.drawPath(arrowHead, fillPaint);
}

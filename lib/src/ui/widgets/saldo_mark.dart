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

  // Official OSaldo Woven-S Growth brand colors (Architectural Bevel)
  static const markCanvasTop = Color(0xff1C222D);
  static const markCanvas = Color(0xff13171C);
  static const markCanvasBottom = Color(0xff090C11);
  static const markIvoryTop = Color(0xffFFFFFF);
  static const markIvory = Color(0xffE6E1D6);
  static const markSandTop = Color(0xffF2DFB6);
  static const markSand = Color(0xffC9AA78);
  static const markSandDeep = Color(0xff8C7046);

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

/// Full brushed champagne-gold vertical pillar with diagonal architectural
/// chamfered ends parallel to the growth arrow (120×120 space).
void _paintSandPillarFull(
  Canvas canvas,
  double size, {
  required bool monochrome,
}) {
  final s = size / 120.0;
  final pillar = Path()
    ..moveTo(56.0 * s, 16.0 * s)
    ..lineTo(64.0 * s, 12.0 * s)
    ..lineTo(64.0 * s, 104.0 * s)
    ..lineTo(56.0 * s, 108.0 * s)
    ..close();
  final paint = monochrome
      ? (Paint()
          ..style = PaintingStyle.fill
          ..color = Colors.white)
      : _sandGradientPaint(size);
  canvas.drawPath(pillar, paint);
}

/// Top & bottom segments of the chamfered champagne pillar painted OVER the S
/// arches with a true transparent negative-space cut gap for weave depth.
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
    canvas.drawRect(
      Rect.fromLTWH(52.5 * s, 18.0 * s, 15.0 * s, 19.0 * s),
      clearPaint,
    );
    canvas.drawRect(
      Rect.fromLTWH(52.5 * s, 83.0 * s, 15.0 * s, 19.0 * s),
      clearPaint,
    );
  }

  // Upper chamfered pillar cap
  final topCap = Path()
    ..moveTo(56.0 * s, 16.0 * s)
    ..lineTo(64.0 * s, 12.0 * s)
    ..lineTo(64.0 * s, 42.0 * s)
    ..lineTo(56.0 * s, 42.0 * s)
    ..close();
  canvas.drawPath(topCap, fillPaint);

  // Lower chamfered pillar cap
  final bottomCap = Path()
    ..moveTo(56.0 * s, 78.0 * s)
    ..lineTo(64.0 * s, 78.0 * s)
    ..lineTo(64.0 * s, 104.0 * s)
    ..lineTo(56.0 * s, 108.0 * s)
    ..close();
  canvas.drawPath(bottomCap, fillPaint);
}

/// Sharp Architectural Bevel warm-ivory geometric "S" sweeping into an
/// upward-right growth arrow (120×120 space).
void _paintIvorySArrow(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
  required bool useClearCut,
}) {
  final s = size / 120.0;

  final sPath = Path()
    ..moveTo(38.0 * s, 76.0 * s)
    ..cubicTo(38.0 * s, 88.0 * s, 47.5 * s, 93.5 * s, 60.0 * s, 93.5 * s)
    ..cubicTo(73.0 * s, 93.5 * s, 81.0 * s, 85.8 * s, 81.0 * s, 75.5 * s)
    ..cubicTo(81.0 * s, 64.5 * s, 71.0 * s, 62.0 * s, 60.0 * s, 59.2 * s)
    ..cubicTo(48.5 * s, 56.4 * s, 39.5 * s, 52.6 * s, 39.5 * s, 42.0 * s)
    ..cubicTo(39.5 * s, 31.5 * s, 48.0 * s, 26.2 * s, 60.0 * s, 26.2 * s)
    ..cubicTo(68.5 * s, 26.2 * s, 74.5 * s, 29.8 * s, 78.0 * s, 35.5 * s)
    ..lineTo(92.0 * s, 22.0 * s);

  // True transparent negative-space cut where the S center diagonal crosses OVER the pillar
  if (useClearCut) {
    final centerCrossing = Path()
      ..moveTo(48.0 * s, 56.5 * s)
      ..cubicTo(55.0 * s, 58.0 * s, 65.0 * s, 60.5 * s, 72.0 * s, 63.0 * s);
    canvas.drawPath(
      centerCrossing,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 17.0 * s
        ..strokeCap = StrokeCap.butt
        ..blendMode = BlendMode.clear,
    );
  }

  final rect = Rect.fromLTWH(20 * s, 14 * s, 84 * s, 84 * s);
  final strokePaint = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 10.2 * s
    ..strokeCap = StrokeCap.butt
    ..strokeJoin = StrokeJoin.miter;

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

  // Crisp dart arrowhead aligned with the chamfered pillar angle
  final arrowHead = Path()
    ..moveTo(102.0 * s, 14.0 * s)
    ..lineTo(82.0 * s, 18.5 * s)
    ..lineTo(90.0 * s, 24.5 * s)
    ..lineTo(95.5 * s, 34.0 * s)
    ..close();

  canvas.drawPath(arrowHead, fillPaint);
}

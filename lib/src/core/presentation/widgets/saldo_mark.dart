import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the O Saldo identity (Matte Obsidian Dark, Architectural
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

/// Paints the same completed symbol used by [SaldoMark].
///
/// Launcher assets use this entry point so the installed icon and the in-app
/// mark always share the same geometry.
void paintSaldoMarkAsset(
  Canvas canvas,
  double size, {
  bool showBackground = true,
  bool monochrome = false,
}) {
  if (showBackground) {
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(0, 0, size, size),
        Radius.circular(size * .22),
      ),
      Paint()..color = SaldoBrandColors.forest,
    );
  }

  if (monochrome) {
    canvas.saveLayer(Rect.fromLTWH(0, 0, size, size), Paint());
    _paintCrescent(canvas, size, Colors.white);
    _paintCoin(canvas, size, Colors.white);
    _paintPrompt(canvas, size, Colors.transparent, clear: true);
    canvas.restore();
    return;
  }

  _paintCrescent(canvas, size, SaldoBrandColors.sageBorder);
  _paintCoin(canvas, size, SaldoBrandColors.beige50);
  _paintPrompt(canvas, size, SaldoBrandColors.forestDeep);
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
    final bgStart = dark ? const Color(0xffF4F5F7) : const Color(0xff181B22);
    final bgEnd = dark ? const Color(0xffE4E7EC) : const Color(0xff111318);
    final crescentColor = showBackground
        ? (dark ? const Color(0xff94A3B8) : const Color(0xff64748B))
        : (dark ? SaldoBrandColors.darkMuted : SaldoBrandColors.muted);
    final coinColor = showBackground
        ? (dark ? const Color(0xff111318) : const Color(0xffFFFFFF))
        : (dark ? SaldoBrandColors.sageDark : SaldoBrandColors.ink);
    final promptColor = showBackground
        ? (dark ? const Color(0xffFFFFFF) : const Color(0xff111318))
        : (dark ? SaldoBrandColors.darkCanvas : SaldoBrandColors.white);
    return Semantics(
      image: true,
      label: 'Logo O Saldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: showBackground
              ? LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [bgStart, bgEnd],
                )
              : null,
          borderRadius: BorderRadius.circular(size * .24),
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
                startOffset: Offset(-size * 1.2, size * .35),
                startRotation: -math.pi * .65,
                painter: _CrescentPainter(crescentColor),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-coin'),
                size: size,
                entrance: _interval(value, .25, .58),
                startOffset: Offset(size * 1.25, -size * .12),
                startRotation: math.pi * .55,
                painter: _CoinPainter(coinColor),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-prompt'),
                size: size,
                entrance: _interval(value, .56, .78),
                startOffset: Offset(0, size * .55),
                startRotation: 0,
                painter: _PromptPainter(promptColor),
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

/// Editorial text signature used beside or below [SaldoMark].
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
      'O Saldo',
      maxLines: 1,
      style: TextStyle(
        color: color ?? defaultColor,
        fontSize: fontSize,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.45,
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
        scale: .35 + entrance * .65,
        child: Opacity(
          opacity: entrance,
          child: CustomPaint(size: Size.square(size), painter: painter),
        ),
      ),
    ),
  );
}

class _CrescentPainter extends CustomPainter {
  const _CrescentPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) =>
      _paintCrescent(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _CrescentPainter oldDelegate) =>
      oldDelegate.color != color;
}

class _CoinPainter extends CustomPainter {
  const _CoinPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) => _paintCoin(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _CoinPainter oldDelegate) =>
      oldDelegate.color != color;
}

class _PromptPainter extends CustomPainter {
  const _PromptPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) =>
      _paintPrompt(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _PromptPainter oldDelegate) =>
      oldDelegate.color != color;
}

void _paintCrescent(Canvas canvas, double size, Color color) {
  final outer = Path()
    ..addOval(
      Rect.fromCircle(
        center: Offset(size * .45, size * .54),
        radius: size * .30,
      ),
    );
  final inner = Path()
    ..addOval(
      Rect.fromCircle(
        center: Offset(size * .52, size * .46),
        radius: size * .28,
      ),
    );
  final crescent = Path.combine(PathOperation.difference, outer, inner);
  canvas.drawPath(crescent, Paint()..color = color);
}

void _paintCoin(Canvas canvas, double size, Color color) {
  canvas.drawCircle(
    Offset(size * .55, size * .45),
    size * .27,
    Paint()..color = color,
  );
}

void _paintPrompt(
  Canvas canvas,
  double size,
  Color color, {
  bool clear = false,
}) {
  final paint = Paint()
    ..color = color
    ..style = PaintingStyle.stroke
    ..strokeWidth = size * .052
    ..strokeCap = StrokeCap.square
    ..strokeJoin = StrokeJoin.miter;
  if (clear) paint.blendMode = BlendMode.clear;

  final chevron = Path()
    ..moveTo(size * .43, size * .36)
    ..lineTo(size * .52, size * .44)
    ..lineTo(size * .43, size * .52);
  canvas.drawPath(chevron, paint);
  canvas.drawLine(
    Offset(size * .56, size * .52),
    Offset(size * .68, size * .52),
    paint,
  );
}

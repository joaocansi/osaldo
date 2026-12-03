import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the O Saldo identity (green, warm beige, white, light gray).
abstract final class SaldoBrandColors {
  // Greens
  static const forestDeep = Color(0xff16382B);
  static const forest = Color(0xff1E4D3A);
  static const moss = Color(0xff2A664D);
  static const sageSoft = Color(0xffE6F1EB);
  static const sageBorder = Color(0xffC8DFD4);
  static const sageDark = Color(0xff7FC4A0);
  static const sageDarkContainer = Color(0xff203B2F);

  // Warm beige
  static const beige50 = Color(0xffF7F4EC);
  static const beige100 = Color(0xffF2EDE2);
  static const beige200 = Color(0xffE6DFD1);
  static const beige300 = Color(0xffD5CBB8);

  // White & light gray
  static const white = Color(0xffFFFFFF);
  static const offWhite = Color(0xffFCFBF8);
  static const gray100 = Color(0xffF2F3F1);
  static const gray200 = Color(0xffE3E5E2);

  // Ink & dark forest surfaces
  static const ink = Color(0xff17221C);
  static const muted = Color(0xff4C5A53);
  static const darkCanvas = Color(0xff111C17);
  static const darkSidebar = Color(0xff0D1612);
  static const darkSurface = Color(0xff182620);
  static const darkSurfaceHigh = Color(0xff21322A);
  static const darkBorder = Color(0xff2C4036);
  static const darkMuted = Color(0xffAFC2B7);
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
    final crescentColor = showBackground
        ? SaldoBrandColors.sageBorder
        : SaldoBrandColors.moss;
    final coinColor = showBackground
        ? SaldoBrandColors.beige50
        : SaldoBrandColors.forest;
    final promptColor = showBackground
        ? SaldoBrandColors.forestDeep
        : SaldoBrandColors.beige50;
    return Semantics(
      image: true,
      label: 'Logo O Saldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: showBackground
              ? const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [SaldoBrandColors.forestDeep, SaldoBrandColors.moss],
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
        ? SaldoBrandColors.beige50
        : SaldoBrandColors.forestDeep;
    final accentColor = dark
        ? SaldoBrandColors.sageDark
        : SaldoBrandColors.forest;
    return Text.rich(
      TextSpan(
        children: [
          const TextSpan(text: 'O '),
          TextSpan(
            text: 'Saldo',
            style: TextStyle(color: color ?? accentColor),
          ),
        ],
      ),
      maxLines: 1,
      style: TextStyle(
        color: color ?? defaultColor,
        fontFamily: 'Georgia',
        fontSize: fontSize,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.4,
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

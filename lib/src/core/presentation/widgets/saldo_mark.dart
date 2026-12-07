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

/// Paints the geometric OSaldo monogram used by [SaldoMark] and launcher icons.
void paintSaldoMarkAsset(
  Canvas canvas,
  double size, {
  bool showBackground = true,
  bool monochrome = false,
}) {
  if (showBackground) {
    final rect = Rect.fromLTWH(0, 0, size, size);
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(size * .26));
    canvas.drawRRect(
      rrect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xff1B202C), Color(0xff0E1117)],
        ).createShader(rect),
    );
  }

  if (monochrome) {
    _paintRing(canvas, size, Colors.white);
    _paintBalanceBar(canvas, size, Colors.white);
    return;
  }

  const ringColor = Color(0xffF8FAFC);
  const accentColor = SaldoBrandColors.accentBlueDark;
  const barColor = Color(0xffF8FAFC);

  _paintRing(canvas, size, ringColor);
  _paintAccentArc(canvas, size, accentColor);
  _paintBalanceBar(canvas, size, barColor);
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
    final ringColor = showBackground
        ? const Color(0xffF8FAFC)
        : (dark ? const Color(0xffF8FAFC) : SaldoBrandColors.ink);
    final accentColor = dark
        ? SaldoBrandColors.accentBlueDark
        : SaldoBrandColors.accentBlueLight;
    final barColor = showBackground
        ? const Color(0xffF8FAFC)
        : (dark ? const Color(0xffF8FAFC) : SaldoBrandColors.ink);

    return Semantics(
      image: true,
      label: 'Logo OSaldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: showBackground
              ? const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xff1D2230), Color(0xff10131A)],
                )
              : null,
          borderRadius: BorderRadius.circular(size * .26),
          border: showBackground
              ? Border.all(
                  color: dark
                      ? Colors.white.withValues(alpha: .14)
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
                startOffset: Offset(-size * .85, 0),
                startRotation: -math.pi * .45,
                painter: _RingPainter(ringColor),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-coin'),
                size: size,
                entrance: _interval(value, .25, .58),
                startOffset: Offset(size * .85, -size * .18),
                startRotation: math.pi * .4,
                painter: _AccentArcPainter(accentColor),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-prompt'),
                size: size,
                entrance: _interval(value, .56, .78),
                startOffset: Offset(0, size * .45),
                startRotation: 0,
                painter: _BalanceBarPainter(barColor),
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

class _RingPainter extends CustomPainter {
  const _RingPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) => _paintRing(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _RingPainter oldDelegate) =>
      oldDelegate.color != color;
}

class _AccentArcPainter extends CustomPainter {
  const _AccentArcPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) =>
      _paintAccentArc(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _AccentArcPainter oldDelegate) =>
      oldDelegate.color != color;
}

class _BalanceBarPainter extends CustomPainter {
  const _BalanceBarPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) =>
      _paintBalanceBar(canvas, size.width, color);

  @override
  bool shouldRepaint(covariant _BalanceBarPainter oldDelegate) =>
      oldDelegate.color != color;
}

/// Crisp geometric "O" outer ring.
void _paintRing(Canvas canvas, double size, Color color) {
  final center = Offset(size * .5, size * .5);
  final radius = size * .275;
  final stroke = size * .115;
  final paint = Paint()
    ..color = color
    ..style = PaintingStyle.stroke
    ..strokeWidth = stroke
    ..strokeCap = StrokeCap.round;
  canvas.drawCircle(center, radius, paint);
}

/// Sober-blue architectural highlight arc on the upper-right quadrant of the O.
void _paintAccentArc(Canvas canvas, double size, Color color) {
  final rect = Rect.fromCircle(
    center: Offset(size * .5, size * .5),
    radius: size * .275,
  );
  final paint = Paint()
    ..color = color
    ..style = PaintingStyle.stroke
    ..strokeWidth = size * .115
    ..strokeCap = StrokeCap.round;
  canvas.drawArc(rect, -math.pi * .42, math.pi * .44, false, paint);
}

/// Precision centered parallel equilibrium bars ("=" / saldo) inside the O.
void _paintBalanceBar(Canvas canvas, double size, Color color) {
  final paint = Paint()
    ..color = color
    ..style = PaintingStyle.stroke
    ..strokeWidth = size * .068
    ..strokeCap = StrokeCap.round;
  canvas.drawLine(
    Offset(size * .40, size * .445),
    Offset(size * .60, size * .445),
    paint,
  );
  canvas.drawLine(
    Offset(size * .40, size * .555),
    Offset(size * .60, size * .555),
    paint,
  );
}

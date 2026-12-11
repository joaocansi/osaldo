import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Core colors of the OSaldo identity (Matte Obsidian Dark, Architectural
/// Stone Light, Brushed Titanium 5C mark, and restrained semantic accents).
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

  // Official 5C Brushed Titanium & Platinum brand ramp
  static const platinumTop = Color(0xffFFFFFF);
  static const platinumSoft = Color(0xffD4DBE6);
  static const titaniumLight = Color(0xff94A3B8);
  static const titaniumCore = Color(0xff64748B);
  static const titaniumDeep = Color(0xff334155);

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

const double _capsuleTiltRadians = -24 * math.pi / 180;

/// Paints the official 5C Titanium stacked-capsules OSaldo emblem used by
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
    canvas.drawRRect(
      rrect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xff1B1F28), Color(0xff090B0F)],
        ).createShader(rect),
    );
  }

  canvas.save();
  // Keep adaptive icon foreground/monochrome safely inside Android's 66% mask.
  if (!showBackground) {
    final half = size / 2;
    canvas.translate(half, half);
    canvas.scale(0.76);
    canvas.translate(-half, -half);
  }

  if (monochrome) {
    _paintLowerCapsule(canvas, size, monochrome: true, darkMode: true);
    _paintUpperCapsule(canvas, size, monochrome: true, darkMode: true);
    canvas.restore();
    return;
  }

  _paintLowerCapsule(canvas, size, monochrome: false, darkMode: true);
  _paintUpperCapsule(canvas, size, monochrome: false, darkMode: true);
  _paintUpperSheen(canvas, size);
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
    final useLightUpper = showBackground || dark;

    return Semantics(
      image: true,
      label: 'Logo OSaldo',
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: showBackground
              ? const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xff1B1F28), Color(0xff090B0F)],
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
          child: Stack(
            clipBehavior: showEntrancePath ? Clip.none : Clip.hardEdge,
            children: [
              _AnimatedMarkPart(
                key: const ValueKey('saldo-coin'),
                size: size,
                entrance: _interval(value, .25, .58),
                startOffset: Offset(size * .85, -size * .18),
                startRotation: math.pi * .28,
                painter: _LowerCapsulePainter(darkMode: useLightUpper),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-crescent'),
                size: size,
                entrance: _interval(value, 0, .30),
                startOffset: Offset(-size * .85, size * .18),
                startRotation: -math.pi * .28,
                painter: _UpperCapsulePainter(darkMode: useLightUpper),
              ),
              _AnimatedMarkPart(
                key: const ValueKey('saldo-prompt'),
                size: size,
                entrance: _interval(value, .56, .78),
                startOffset: Offset(0, -size * .20),
                startRotation: 0,
                painter: _UpperSheenPainter(visible: useLightUpper),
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

class _UpperCapsulePainter extends CustomPainter {
  const _UpperCapsulePainter({required this.darkMode});

  final bool darkMode;

  @override
  void paint(Canvas canvas, Size size) => _paintUpperCapsule(
    canvas,
    size.width,
    monochrome: false,
    darkMode: darkMode,
  );

  @override
  bool shouldRepaint(covariant _UpperCapsulePainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _LowerCapsulePainter extends CustomPainter {
  const _LowerCapsulePainter({required this.darkMode});

  final bool darkMode;

  @override
  void paint(Canvas canvas, Size size) => _paintLowerCapsule(
    canvas,
    size.width,
    monochrome: false,
    darkMode: darkMode,
  );

  @override
  bool shouldRepaint(covariant _LowerCapsulePainter oldDelegate) =>
      oldDelegate.darkMode != darkMode;
}

class _UpperSheenPainter extends CustomPainter {
  const _UpperSheenPainter({required this.visible});

  final bool visible;

  @override
  void paint(Canvas canvas, Size size) {
    if (!visible) return;
    _paintUpperSheen(canvas, size.width);
  }

  @override
  bool shouldRepaint(covariant _UpperSheenPainter oldDelegate) =>
      oldDelegate.visible != visible;
}

/// Official 5C upper platinum capsule (120×120 coordinate space, tilted -24°).
void _paintUpperCapsule(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
}) {
  final s = size / 120.0;
  final rect = Rect.fromLTWH(26 * s, 30 * s, 60 * s, 26 * s);
  final rrect = RRect.fromRectAndRadius(rect, Radius.circular(13 * s));

  canvas.save();
  canvas.translate(56 * s, 43 * s);
  canvas.rotate(_capsuleTiltRadians);
  canvas.translate(-56 * s, -43 * s);

  final paint = Paint()..style = PaintingStyle.fill;
  if (monochrome) {
    paint.color = Colors.white;
  } else {
    paint.shader = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: darkMode
          ? const [SaldoBrandColors.platinumTop, SaldoBrandColors.platinumSoft]
          : const [Color(0xff111318), Color(0xff2B313F)],
    ).createShader(rect);
  }
  canvas.drawRRect(rrect, paint);
  canvas.restore();
}

/// Official 5C lower brushed-titanium capsule (120×120 space, tilted -24°).
void _paintLowerCapsule(
  Canvas canvas,
  double size, {
  required bool monochrome,
  required bool darkMode,
}) {
  final s = size / 120.0;
  final rect = Rect.fromLTWH(34 * s, 64 * s, 60 * s, 26 * s);
  final rrect = RRect.fromRectAndRadius(rect, Radius.circular(13 * s));

  canvas.save();
  canvas.translate(64 * s, 77 * s);
  canvas.rotate(_capsuleTiltRadians);
  canvas.translate(-64 * s, -77 * s);

  final paint = Paint()..style = PaintingStyle.fill;
  if (monochrome) {
    paint.color = Colors.white;
  } else {
    paint.shader = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      stops: const [0.0, 0.55, 1.0],
      colors: darkMode
          ? const [
              SaldoBrandColors.titaniumLight,
              SaldoBrandColors.titaniumCore,
              SaldoBrandColors.titaniumDeep,
            ]
          : const [
              SaldoBrandColors.titaniumCore,
              Color(0xff475569),
              SaldoBrandColors.titaniumDeep,
            ],
    ).createShader(rect);
  }
  canvas.drawRRect(rrect, paint);
  canvas.restore();
}

/// Subtle machined-metal specular edge highlight on the 5C upper capsule.
void _paintUpperSheen(Canvas canvas, double size) {
  final s = size / 120.0;
  final rect = Rect.fromLTWH(32 * s, 32.5 * s, 48 * s, 5 * s);
  final rrect = RRect.fromRectAndRadius(rect, Radius.circular(2.5 * s));

  canvas.save();
  canvas.translate(56 * s, 43 * s);
  canvas.rotate(_capsuleTiltRadians);
  canvas.translate(-56 * s, -43 * s);

  canvas.drawRRect(
    rrect,
    Paint()
      ..style = PaintingStyle.fill
      ..color = Colors.white.withValues(alpha: .35),
  );
  canvas.restore();
}

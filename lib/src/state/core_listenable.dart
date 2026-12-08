import 'package:core/core.dart';
import 'package:flutter/widgets.dart';

/// Bridges any pure-Dart [CoreObservable] (such as `FinanceController`,
/// `SettingsController`, or `DriveSyncController`) to Flutter's [Listenable].
class CoreListenable extends Listenable {
  const CoreListenable(this.observable);

  final CoreObservable observable;

  @override
  void addListener(VoidCallback listener) => observable.addListener(listener);

  @override
  void removeListener(VoidCallback listener) =>
      observable.removeListener(listener);
}

/// Convenience widget that rebuilds whenever a pure-Dart [CoreObservable]
/// notifies its listeners.
class CoreBuilder extends StatelessWidget {
  const CoreBuilder({
    super.key,
    required this.observable,
    required this.builder,
    this.child,
  });

  final CoreObservable observable;
  final TransitionBuilder builder;
  final Widget? child;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: CoreListenable(observable),
    builder: builder,
    child: child,
  );
}

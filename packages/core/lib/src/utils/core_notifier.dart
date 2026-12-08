typedef CoreVoidCallback = void Function();

/// Lightweight, pure-Dart observable contract equivalent to Flutter's
/// `Listenable` without depending on `package:flutter`.
abstract interface class CoreObservable {
  void addListener(CoreVoidCallback listener);
  void removeListener(CoreVoidCallback listener);
}

/// Pure-Dart change notifier used by core application controllers so business
/// state remains completely decoupled from Flutter.
class CoreNotifier implements CoreObservable {
  final List<CoreVoidCallback> _listeners = [];
  bool _disposed = false;

  bool get hasListeners => _listeners.isNotEmpty;

  @override
  void addListener(CoreVoidCallback listener) {
    assert(!_disposed, 'Cannot add a listener to a disposed $runtimeType.');
    _listeners.add(listener);
  }

  @override
  void removeListener(CoreVoidCallback listener) {
    if (_disposed) return;
    _listeners.remove(listener);
  }

  void notifyListeners() {
    if (_disposed || _listeners.isEmpty) return;
    final snapshot = List<CoreVoidCallback>.of(_listeners);
    for (final listener in snapshot) {
      if (_disposed) break;
      listener();
    }
  }

  void dispose() {
    _disposed = true;
    _listeners.clear();
  }
}

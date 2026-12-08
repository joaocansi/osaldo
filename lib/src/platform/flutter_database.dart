import 'package:core/core.dart';
import 'package:drift_flutter/drift_flutter.dart';

/// Opens the local SQLite database using `drift_flutter` for Android, Linux,
/// Windows, macOS, and iOS.
AppDatabase openFlutterDatabase({String name = 'osaldo'}) =>
    AppDatabase(driftDatabase(name: name));

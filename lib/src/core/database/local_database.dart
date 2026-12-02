import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class LocalDatabase {
  LocalDatabase._(this.db);

  final Database db;

  static bool _ffiInitialized = false;

  static void _ensureFactory() {
    if (!_ffiInitialized && (Platform.isLinux || Platform.isWindows || Platform.isMacOS)) {
      sqfliteFfiInit();
      databaseFactory = databaseFactoryFfi;
      _ffiInitialized = true;
    }
  }

  static Future<LocalDatabase> open({String? customPath}) async {
    _ensureFactory();

    final String dbPath;
    if (customPath != null) {
      dbPath = customPath;
    } else {
      final dir = await getApplicationSupportDirectory();
      await dir.create(recursive: true);
      dbPath = p.join(dir.path, 'osaldo.sqlite');
    }

    final db = await openDatabase(
      dbPath,
      version: 1,
      singleInstance: dbPath != inMemoryDatabasePath,
      onCreate: (Database db, int version) async {
        await db.execute('''
          CREATE TABLE accounts (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            institution_name TEXT NOT NULL,
            kind TEXT NOT NULL,
            balance_cents INTEGER NOT NULL DEFAULT 0,
            currency_code TEXT NOT NULL DEFAULT 'BRL',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            deleted_at TEXT
          );
        ''');

        await db.execute('''
          CREATE TABLE credit_cards (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            institution_name TEXT NOT NULL,
            brand TEXT NOT NULL,
            last_four_digits TEXT,
            credit_limit_cents INTEGER NOT NULL DEFAULT 0,
            current_balance_cents INTEGER NOT NULL DEFAULT 0,
            closing_day INTEGER,
            due_day INTEGER,
            currency_code TEXT NOT NULL DEFAULT 'BRL',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            deleted_at TEXT
          );
        ''');

        await db.execute('''
          CREATE TABLE transactions (
            id TEXT PRIMARY KEY,
            target_type TEXT NOT NULL,
            target_id TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT NOT NULL,
            amount_cents INTEGER NOT NULL,
            direction TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'Outros',
            payment_method TEXT,
            installment_number INTEGER,
            total_installments INTEGER,
            notes TEXT,
            created_via TEXT NOT NULL DEFAULT 'MANUAL',
            currency_code TEXT NOT NULL DEFAULT 'BRL',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            deleted_at TEXT
          );
        ''');

        await db.execute('CREATE INDEX idx_tx_date ON transactions(date DESC);');
        await db.execute('CREATE INDEX idx_tx_target ON transactions(target_type, target_id);');
      },
    );

    return LocalDatabase._(db);
  }

  Future<void> close() => db.close();
}

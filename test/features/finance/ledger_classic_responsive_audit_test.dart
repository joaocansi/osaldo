import 'package:core/core.dart';
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/main.dart';
import 'package:osaldo/src/app/app_dependencies.dart';

Future<void> _seedRichDemoData(AppDependencies deps) async {
  final repo = deps.financeRepository;
  final now = DateTime.now();
  final y = now.year;
  final m = now.month;

  final itau = FinanceAccount(
    id: 'acc_itau',
    name: 'Itaú Conta Corrente',
    kind: 'account',
    openingBalance: 12450.50,
  );
  final nubank = FinanceAccount(
    id: 'acc_nu',
    name: 'Nubank Digital',
    kind: 'digital',
    openingBalance: 3820.00,
  );
  final reserva = FinanceAccount(
    id: 'acc_res',
    name: 'Reserva CDB',
    kind: 'savings',
    openingBalance: 45000.00,
  );
  final card = FinanceAccount(
    id: 'card_black',
    name: 'Itaú Black',
    kind: 'card',
    openingBalance: 0,
    limit: 18000,
    closingDay: 5,
    dueDay: 12,
    cardBrand: 'mastercard',
    lastFourDigits: '4821',
  );
  await repo.saveAccounts([itau, nubank, reserva, card]);

  final txs = [
    FinanceTransaction(
      id: 'tx_1',
      name: 'Salário Mensal',
      category: 'Salário',
      amount: 14500.00,
      date: DateTime(y, m, 2),
      dueDate: DateTime(y, m, 2),
      type: 'income',
      accountId: itau.id,
      status: 'paid',
    ),
    FinanceTransaction(
      id: 'tx_2',
      name: 'Aluguel Apartamento Centro',
      category: 'Moradia',
      amount: 2850.00,
      date: DateTime(y, m, 5),
      dueDate: DateTime(y, m, 5),
      type: 'expense',
      accountId: itau.id,
      status: 'paid',
      seriesId: 'ser_aluguel',
    ),
    FinanceTransaction(
      id: 'tx_3',
      name: 'Supermercado Pão de Açúcar',
      category: 'Alimentação',
      amount: 742.85,
      date: DateTime(y, m, 8),
      dueDate: DateTime(y, m, 8),
      type: 'expense',
      accountId: card.id,
      status: 'paid',
    ),
    FinanceTransaction(
      id: 'tx_4',
      name: 'Internet Fibra 600MB',
      category: 'Assinaturas',
      amount: 149.90,
      date: DateTime(y, m, 15),
      dueDate: DateTime(y, m, 15),
      type: 'expense',
      accountId: nubank.id,
      status: 'pending',
      seriesId: 'ser_net',
    ),
    FinanceTransaction(
      id: 'tx_5',
      name: 'Monitor Ultrawide 34"',
      category: 'Tecnologia',
      amount: 450.00,
      date: DateTime(y, m, 18),
      dueDate: DateTime(y, m, 18),
      type: 'expense',
      accountId: card.id,
      status: 'paid',
      seriesId: 'ser_mon',
      installmentNumber: 2,
      installmentCount: 6,
    ),
    FinanceTransaction(
      id: 'tx_6',
      name: 'Energia Elétrica',
      category: 'Contas',
      amount: 312.40,
      date: DateTime(y, m, 24),
      dueDate: DateTime(y, m, 24),
      type: 'expense',
      accountId: itau.id,
      status: 'pending',
    ),
  ];
  await repo.saveTransactions(txs);

  await repo.saveBudgets([
    FinanceBudget(id: 'bud_1', category: 'Alimentação', limit: 1500),
    FinanceBudget(id: 'bud_2', category: 'Moradia', limit: 3000),
  ]);
}

void main() {
  testWidgets(
    'Ledger Classic desktop responsive audit across 5 sizes and all 8 tabs',
    variant: TargetPlatformVariant.only(TargetPlatform.linux),
    (tester) async {
      final db = AppDatabase.forTesting(NativeDatabase.memory());
      addTearDown(db.close);
      final deps = await AppDependencies.create(
        database: db,
        secretStore: _MemSecretStore(),
        migrateLegacyData: false,
      );
      await deps.settingsRepository.saveDisplayName('João');
      await _seedRichDemoData(deps);

      const sizes = [
        ('1440x860', Size(1440, 860)),
        ('1280x760', Size(1280, 760)),
        ('960x720', Size(960, 720)),
        ('760x680', Size(760, 680)),
        ('640x640', Size(640, 640)),
      ];
      const tabs = [
        ('razao', 'Razão', 'Razão', '1'),
        ('contas', 'Contas', 'Contas', '2'),
        ('cartoes', 'Cartões', 'Cartões', '3'),
        ('fixos', 'Fixos & Agenda', 'Fixos', '4'),
        ('orcamento', 'Orçamento', 'Orçamento', '5'),
        ('analises', 'Análises', 'Análises', '6'),
        ('consultas', 'Consultas', 'Consultas', '7'),
        ('config', 'Configurações', 'Config.', '8'),
      ];

      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = sizes.first.$2;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        OSaldoApp(initialDisplayName: 'João', dependencies: deps),
      );
      await tester.pumpAndSettle();

      final failures = <String>[];
      final oldOnError = FlutterError.onError;
      FlutterError.onError = (details) {
        failures.add(details.exceptionAsString());
      };

      try {
        for (final (sizeLabel, size) in sizes) {
          tester.view.physicalSize = size;
          await tester.pumpAndSettle();

          for (var idx = 0; idx < tabs.length; idx++) {
            final (_, fullLabel, compactLabel, shortcut) = tabs[idx];
            final before = failures.length;
            final visibleCount = size.width >= 1340
                ? 8
                : (size.width >= 920 ? 5 : (size.width >= 720 ? 4 : 3));

            if (idx >= visibleCount) {
              final menuBtn = find.byTooltip('Mais abas');
              await tester.tap(menuBtn);
              await tester.pumpAndSettle();
              await tester.tap(find.text('$fullLabel (Alt+$shortcut)'));
              await tester.pumpAndSettle();
            } else {
              final label = size.width < 1340 ? compactLabel : fullLabel;
              await tester.tap(find.text(label).first);
              await tester.pumpAndSettle();
            }

            if (failures.length > before) {
              failures.add('^^^ AT $sizeLabel / $fullLabel');
            }
          }
        }
      } finally {
        FlutterError.onError = oldOnError;
      }

      expect(
        failures,
        isEmpty,
        reason: 'Layout/overflow issues found:\n${failures.join('\n')}',
      );
    },
  );
}

class _MemSecretStore implements SecretStore {
  final _map = <String, String>{};
  @override
  Future<void> delete(String key) async => _map.remove(key);
  @override
  Future<String?> read(String key) async => _map[key];
  @override
  Future<void> write(String key, String value) async => _map[key] = value;
}

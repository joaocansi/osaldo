import 'package:flutter/material.dart';
import 'package:saldo_sh/src/app/app_theme.dart';
import 'package:saldo_sh/src/features/finance/domain/models.dart';
import 'package:saldo_sh/src/features/finance/presentation/widgets/transaction_editor.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows required transaction errors directly in the fields', (
    tester,
  ) async {
    await _pumpEditor(tester, const []);

    await tester.tap(find.text('Salvar localmente'));
    await tester.pumpAndSettle();

    expect(find.text('Informe o nome da transação.'), findsOneWidget);
    expect(find.text('Informe o valor.'), findsOneWidget);
    expect(find.text('Selecione uma conta ou cartão.'), findsOneWidget);
  });

  testWidgets('requires a destination account for transfers', (tester) async {
    await _pumpEditor(tester, [
      FinanceAccount(
        id: 'checking',
        name: 'Conta',
        kind: 'account',
        openingBalance: 0,
      ),
      FinanceAccount(
        id: 'savings',
        name: 'Reserva',
        kind: 'account',
        openingBalance: 0,
      ),
    ]);
    await tester.enterText(
      find.byKey(const ValueKey('tx-name-field')),
      'Transferência',
    );
    await tester.enterText(
      find.descendant(
        of: find.byKey(const ValueKey('tx-amount-field')),
        matching: find.byType(TextFormField),
      ),
      '1.250,50',
    );
    await tester.tap(find.text('Transferir'));
    await tester.pump();

    await tester.tap(find.text('Salvar localmente'));
    await tester.pumpAndSettle();

    expect(find.text('Selecione a conta de destino.'), findsOneWidget);
  });

  testWidgets(
    'desktop transaction editor shows all categories in a grid without horizontal scrolling',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(1200, 900));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      TransactionSaveResult? saved;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Scaffold(
            body: Center(
              child: SizedBox(
                width: 520,
                height: 820,
                child: Builder(
                  builder: (context) => FilledButton(
                    onPressed: () async {
                      saved = await showDialog<TransactionSaveResult>(
                        context: context,
                        builder: (_) => Dialog(
                          child: SizedBox(
                            width: 520,
                            height: 820,
                            child: TransactionEditor(
                              accounts: [
                                FinanceAccount(
                                  id: 'checking',
                                  name: 'Conta',
                                  kind: 'account',
                                  openingBalance: 0,
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                    child: const Text('Abrir'),
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Abrir'));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('tx-name-field')),
        'Salário mensal',
      );
      await tester.enterText(
        find.descendant(
          of: find.byKey(const ValueKey('tx-amount-field')),
          matching: find.byType(TextFormField),
        ),
        '4.500,00',
      );

      // Categories near the end of the list must be directly clickable on desktop.
      await tester.tap(find.text('Salário'));
      await tester.pump();
      await tester.tap(find.text('Salvar localmente'));
      await tester.pumpAndSettle();

      expect(saved?.draft.category, 'Salário');
    },
  );
}

Future<void> _pumpEditor(
  WidgetTester tester,
  List<FinanceAccount> accounts,
) async {
  await tester.binding.setSurfaceSize(const Size(520, 900));
  addTearDown(() => tester.binding.setSurfaceSize(null));
  await tester.pumpWidget(
    MaterialApp(
      theme: AppTheme.build(Brightness.light),
      home: Scaffold(
        body: Builder(
          builder: (context) => FilledButton(
            onPressed: () => showModalBottomSheet<void>(
              context: context,
              isScrollControlled: true,
              builder: (_) => TransactionEditor(accounts: accounts),
            ),
            child: const Text('Abrir'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('Abrir'));
  await tester.pumpAndSettle();
}

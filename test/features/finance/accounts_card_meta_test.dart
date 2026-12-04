import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saldo_sh/src/app/app_theme.dart';
import 'package:saldo_sh/src/core/database/app_database.dart';
import 'package:saldo_sh/src/core/database/device_identity.dart';
import 'package:saldo_sh/src/core/presentation/widgets/design_system.dart';
import 'package:saldo_sh/src/features/finance/application/finance_controller.dart';
import 'package:saldo_sh/src/features/finance/data/local/drift_finance_repository.dart';
import 'package:saldo_sh/src/features/finance/domain/models.dart';
import 'package:saldo_sh/src/features/finance/presentation/pages/accounts_page.dart';
import 'package:saldo_sh/src/features/finance/presentation/widgets/account_editor.dart';

void main() {
  test('persists card brand and last four digits across repository reloads', () async {
    final db = AppDatabase.forTesting(NativeDatabase.memory());
    addTearDown(db.close);
    final repo = DriftFinanceRepository(db, DeviceIdentity(db));
    final controller = FinanceController(repo);
    await controller.initialize();

    final card = FinanceAccount(
      id: 'card-ultra',
      name: 'Nubank Ultravioleta',
      kind: 'card',
      openingBalance: 0,
      limit: 12000,
      closingDay: 5,
      dueDay: 12,
      cardBrand: 'mastercard',
      lastFourDigits: '4821',
    );
    await controller.addAccount(card);

    final reloaded = FinanceController(repo);
    await reloaded.initialize();
    expect(reloaded.accounts, hasLength(1));
    expect(reloaded.accounts.first.cardBrand, 'mastercard');
    expect(reloaded.accounts.first.cardBrandDisplay, 'Mastercard');
    expect(reloaded.accounts.first.lastFourDigits, '4821');

    // Update brand and last 4 digits via updateAccount.
    await reloaded.updateAccount(
      reloaded.accounts.first.copyWith(
        cardBrand: 'visa',
        lastFourDigits: '9910',
      ),
    );

    final reloadedAgain = FinanceController(repo);
    await reloadedAgain.initialize();
    expect(reloadedAgain.accounts.first.cardBrand, 'visa');
    expect(reloadedAgain.accounts.first.lastFourDigits, '9910');
  });

  testWidgets('SaldoTextStyles.monoMeta does not force monospace font family', (
    tester,
  ) async {
    late TextStyle style;
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.build(Brightness.light),
        home: Builder(
          builder: (context) {
            style = SaldoTextStyles.monoMeta(context);
            return const SizedBox.shrink();
          },
        ),
      ),
    );
    expect(style.fontFamily, isNull);
    expect(style.fontFeatures, SaldoTextStyles.tabularFeatures);
  });

  testWidgets(
    'AccountsPage renders physical credit card banner with brand and last 4 digits',
    (tester) async {
      final card = FinanceAccount(
        id: 'card-1',
        name: 'Inter Black',
        kind: 'card',
        openingBalance: 0,
        limit: 8000,
        closingDay: 6,
        dueDay: 14,
        cardBrand: 'mastercard',
        lastFourDigits: '4321',
      );
      final cash = FinanceAccount(
        id: 'acc-1',
        name: 'Conta Principal',
        kind: 'account',
        openingBalance: 3500,
      );

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Scaffold(
            body: AccountsPage(
              accounts: [card, cash],
              balanceFor: (acc) => acc.openingBalance,
              invoiceSummaryFor: (acc, month) => CardInvoiceSummary(
                card: acc,
                period: month,
                closingDate: DateTime(month.year, month.month, 6),
                dueDate: DateTime(month.year, month.month, 14),
                trackingStart: month,
                totalCents: 120000,
                paidCents: 0,
                status: CardInvoiceStatus.open,
                payments: const [],
              ),
              availableFor: (_) => 6800,
              onAdd: (_) {},
              onEdit: (_) {},
              onDelete: (_) {},
              onOpen: (_) {},
            ),
          ),
        ),
      );

      expect(find.text('Cartões de crédito'), findsOneWidget);
      expect(find.text('Contas e carteiras'), findsOneWidget);
      expect(find.text('Inter Black'), findsOneWidget);
      expect(find.text('Mastercard •••• 4321'), findsOneWidget);
      expect(find.text('Uso do limite (15%)'), findsOneWidget);
      expect(find.text('Conta Principal'), findsOneWidget);
    },
  );

  testWidgets(
    'AccountEditor edits card brand and last four digits with live preview',
    (tester) async {
      FinanceAccount? saved;
      final existing = FinanceAccount(
        id: 'card-edit',
        name: 'Cartão XP',
        kind: 'card',
        openingBalance: 0,
        limit: 5000,
        closingDay: 5,
        dueDay: 12,
        cardBrand: 'visa',
        lastFourDigits: '1122',
      );

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Builder(
            builder: (context) => Scaffold(
              body: FilledButton(
                onPressed: () async {
                  saved = await showAccountEditor(context, editing: existing);
                },
                child: const Text('Editar'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Editar'));
      await tester.pumpAndSettle();

      expect(find.text('Editar cartão'), findsOneWidget);
      expect(find.text('•••• 1122'), findsOneWidget);

      await tester.enterText(
        find.byKey(const ValueKey('account-card-last4-field')),
        '7788',
      );
      await tester.pump();
      expect(find.text('•••• 7788'), findsOneWidget);

      await tester.tap(find.text('Salvar'));
      await tester.pumpAndSettle();

      expect(saved, isNotNull);
      expect(saved!.id, 'card-edit');
      expect(saved!.cardBrand, 'visa');
      expect(saved!.lastFourDigits, '7788');
    },
  );
}

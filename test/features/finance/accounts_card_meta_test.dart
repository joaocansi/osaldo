import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/src/ui/app_theme.dart';
import 'package:osaldo/src/ui/widgets/design_system.dart';
import 'package:osaldo/src/ui/widgets/saldo_inputs.dart';
import 'package:osaldo/src/features/finance/pages/accounts_page.dart';
import 'package:osaldo/src/features/finance/widgets/account_editor.dart';
import 'package:osaldo/src/features/finance/widgets/card_visual_themes.dart';
import 'package:core/core.dart';

void main() {
  test('resolves bank colors automatically and prioritizes Black tier', () {
    expect(resolveCardVisualTheme(name: 'Itaú Click').id, 'itau');
    expect(resolveCardVisualTheme(name: 'Nubank').id, 'nubank');
    expect(resolveCardVisualTheme(name: 'Inter').id, 'inter');
    expect(resolveCardVisualTheme(name: 'Bradesco Gold').id, 'bradesco');
    expect(resolveCardVisualTheme(name: 'Santander SX').id, 'santander');
    expect(resolveCardVisualTheme(name: 'Ourocard BB').id, 'bb');
    expect(resolveCardVisualTheme(name: 'Cartão Caixa').id, 'caixa');
    expect(resolveCardVisualTheme(name: 'BTG Pactual').id, 'btg');
    expect(resolveCardVisualTheme(name: 'Mercado Pago').id, 'mercadopago');
    expect(resolveCardVisualTheme(name: 'Cartão Genérico').id, 'osaldo');

    // Black is always satin-graphite Black, even when paired with a bank name.
    final itauBlack = resolveCardVisualTheme(name: 'Itaú Black');
    expect(itauBlack.id, 'black');
    expect(itauBlack.isBlackTier, isTrue);
    expect(itauBlack.gradientColors.first, isNot(Colors.black));
    expect(resolveCardVisualTheme(name: 'Nubank Ultravioleta').id, 'black');
    expect(resolveCardVisualTheme(name: 'Inter Black').id, 'black');
    expect(resolveCardVisualTheme(name: 'C6 Carbon').id, 'black');
    expect(resolveCardVisualTheme(name: 'XP Visa Infinite').id, 'black');

    // Explicit user override takes precedence.
    expect(
      resolveCardVisualTheme(name: 'Cartão da Casa', cardStyle: 'itau').id,
      'itau',
    );
    expect(
      resolveCardVisualTheme(name: 'Itaú Black', cardStyle: 'itau').id,
      'itau',
    );
  });

  test(
    'persists card brand, last four digits, and cardStyle across reloads',
    () async {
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
        cardStyle: 'black',
      );
      await controller.addAccount(card);

      final reloaded = FinanceController(repo);
      await reloaded.initialize();
      expect(reloaded.accounts, hasLength(1));
      expect(reloaded.accounts.first.cardBrand, 'mastercard');
      expect(reloaded.accounts.first.cardBrandDisplay, 'Mastercard');
      expect(reloaded.accounts.first.lastFourDigits, '4821');
      expect(reloaded.accounts.first.cardStyle, 'black');

      // Update brand, last 4 digits, and style via updateAccount.
      await reloaded.updateAccount(
        reloaded.accounts.first.copyWith(
          cardBrand: 'visa',
          lastFourDigits: '9910',
          cardStyle: 'itau',
        ),
      );

      final reloadedAgain = FinanceController(repo);
      await reloadedAgain.initialize();
      expect(reloadedAgain.accounts.first.cardBrand, 'visa');
      expect(reloadedAgain.accounts.first.lastFourDigits, '9910');
      expect(reloadedAgain.accounts.first.cardStyle, 'itau');
    },
  );

  testWidgets(
    'ActionChip and ChoiceChip labels resolve readable colors in light and dark themes',
    (tester) async {
      for (final brightness in [Brightness.light, Brightness.dark]) {
        final theme = AppTheme.build(brightness);
        await tester.pumpWidget(
          MaterialApp(
            key: ValueKey(brightness),
            theme: theme,
            home: Scaffold(
              body: Column(
                children: [
                  ActionChip(label: const Text('Sugestão'), onPressed: () {}),
                  ChoiceChip(
                    label: const Text('Selecionado'),
                    selected: true,
                    onSelected: (_) {},
                  ),
                  ChoiceChip(
                    label: const Text('Normal'),
                    selected: false,
                    onSelected: (_) {},
                  ),
                ],
              ),
            ),
          ),
        );

        Color resolvedColor(String label) {
          final textElement = tester.element(find.text(label));
          return DefaultTextStyle.of(textElement).style.color!;
        }

        expect(resolvedColor('Sugestão'), theme.colorScheme.onSurface);
        expect(resolvedColor('Normal'), theme.colorScheme.onSurface);
        expect(resolvedColor('Selecionado'), theme.colorScheme.onPrimary);
      }
    },
  );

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
    'AccountsPage renders physical credit card banners with bank and Black themes',
    (tester) async {
      final blackCard = FinanceAccount(
        id: 'card-1',
        name: 'Itaú Black',
        kind: 'card',
        openingBalance: 0,
        limit: 8000,
        closingDay: 6,
        dueDay: 14,
        cardBrand: 'mastercard',
        lastFourDigits: '4321',
      );
      final nubankCard = FinanceAccount(
        id: 'card-2',
        name: 'Nubank',
        kind: 'card',
        openingBalance: 0,
        limit: 5000,
        closingDay: 4,
        dueDay: 11,
        cardBrand: 'mastercard',
        lastFourDigits: '9087',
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
              accounts: [blackCard, nubankCard, cash],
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
      expect(find.text('Itaú Black'), findsOneWidget);
      expect(find.text('BLACK'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('credit-card-banner-black')),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('credit-card-banner-nubank')),
        findsOneWidget,
      );
      expect(find.text('Mastercard •••• 4321'), findsOneWidget);
      expect(find.text('Uso do limite (15%)'), findsOneWidget);
      expect(find.text('Conta Principal'), findsOneWidget);
    },
  );

  testWidgets(
    'AccountEditor edits card brand, last four digits, and style with live preview',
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

      // Select explicit Black style swatch.
      await tester.ensureVisible(
        find.byKey(const ValueKey('card-style-black')),
      );
      await tester.tap(find.byKey(const ValueKey('card-style-black')));
      await tester.pump();
      expect(find.text('BLACK'), findsOneWidget);

      await tester.tap(find.text('Salvar'));
      await tester.pumpAndSettle();

      expect(saved, isNotNull);
      expect(saved!.id, 'card-edit');
      expect(saved!.cardBrand, 'visa');
      expect(saved!.lastFourDigits, '7788');
      expect(saved!.cardStyle, 'black');
    },
  );

  test(
    'BrCurrencyInputFormatter formats digits right-to-left as BRL cents',
    () {
      const formatter = BrCurrencyInputFormatter();
      TextEditingValue apply(String oldText, String newText) =>
          formatter.formatEditUpdate(
            TextEditingValue(text: oldText),
            TextEditingValue(text: newText),
          );

      expect(apply('', '2').text, '0,02');
      expect(apply('0,02', '0,023').text, '0,23');
      expect(apply('0,23', '0,230').text, '2,30');
      expect(apply('2,30', '2,300').text, '23,00');
      expect(apply('', '230050').text, '2.300,50');
      expect(apply('0,23', '0,23abc').text, '0,23');
      expect(apply('2,30', '2,3').text, '0,23');
      expect(apply('0,02', '0,0').text, '');
      expect(apply('', '-230').text, '2,30');

      const signedFormatter = BrCurrencyInputFormatter(allowNegative: true);
      expect(
        signedFormatter
            .formatEditUpdate(
              const TextEditingValue(text: ''),
              const TextEditingValue(text: '-230'),
            )
            .text,
        '-2,30',
      );
    },
  );

  testWidgets(
    'AccountEditor shows R\$ prefix before focus and masks limit input as cents',
    (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Builder(
            builder: (context) => Scaffold(
              body: FilledButton(
                onPressed: () => showAccountEditor(context),
                child: const Text('Abrir'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Abrir'));
      await tester.pumpAndSettle();

      // R$ prefix must already be visible even when the field is unfocused and empty.
      expect(find.text('R\$'), findsOneWidget);

      final amountField = find.descendant(
        of: find.byKey(const ValueKey('account-amount-field')),
        matching: find.byType(TextFormField),
      );
      await tester.enterText(amountField, '23');
      await tester.pump();
      expect(find.text('0,23'), findsOneWidget);

      await tester.enterText(amountField, '0,230');
      await tester.pump();
      expect(find.text('2,30'), findsOneWidget);
    },
  );
}

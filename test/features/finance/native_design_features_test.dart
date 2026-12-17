import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/src/ui/app_theme.dart';
import 'package:osaldo/src/features/finance/pages/accounts_page.dart';
import 'package:osaldo/src/features/finance/pages/budgets_page.dart';
import 'package:osaldo/src/features/finance/pages/fixed_installments_page.dart';
import 'package:osaldo/src/features/finance/pages/reports_page.dart';
import 'package:osaldo/src/features/finance/pages/transactions_page.dart';
import 'package:core/core.dart';

void main() {
  final month = DateTime(2026, 12);
  final itauAccount = FinanceAccount(
    id: 'acc-itau',
    name: 'Itaú Corrente',
    kind: 'account',
    openingBalance: 11320.50,
  );
  final itauBlack = FinanceAccount(
    id: 'card-black',
    name: 'Itaú Black',
    kind: 'card',
    openingBalance: 0,
    limit: 12000,
    closingDay: 6,
    dueDay: 14,
    cardBrand: 'mastercard',
    lastFourDigits: '4821',
  );
  final nubankCard = FinanceAccount(
    id: 'card-nu',
    name: 'Nubank',
    kind: 'card',
    openingBalance: 0,
    limit: 6000,
    closingDay: 4,
    dueDay: 11,
    cardBrand: 'mastercard',
    lastFourDigits: '9910',
  );

  final recurringRent = FinanceTransaction(
    id: 'tx-rent',
    name: 'Aluguel Apartamento',
    category: 'Moradia',
    amount: 1800,
    date: DateTime(2026, 12, 5),
    dueDate: DateTime(2026, 12, 5),
    type: 'expense',
    accountId: itauAccount.id,
    status: 'pending',
    recurrence: 'monthly',
    seriesId: 'series-rent',
  );
  final installmentNotebook = FinanceTransaction(
    id: 'tx-notebook',
    name: 'Notebook Dell',
    category: 'Compras',
    amount: 450,
    date: DateTime(2026, 12, 10),
    dueDate: DateTime(2026, 12, 10),
    type: 'expense',
    accountId: itauBlack.id,
    status: 'planned',
    installmentGroupId: 'grp-notebook',
    installmentNumber: 4,
    installmentCount: 10,
  );
  final salary = FinanceTransaction(
    id: 'tx-salary',
    name: 'Salário Mensal',
    category: 'Renda',
    amount: 8500,
    date: DateTime(2026, 12, 5),
    dueDate: DateTime(2026, 12, 5),
    type: 'income',
    accountId: itauAccount.id,
    status: 'paid',
  );

  CardInvoiceSummary invoiceFor(FinanceAccount card, DateTime m) =>
      CardInvoiceSummary(
        card: card,
        period: monthStart(m),
        closingDate: DateTime(m.year, m.month, card.closingDay),
        dueDate: DateTime(m.year, m.month, card.dueDay),
        trackingStart: monthStart(m),
        totalCents: card.id == itauBlack.id ? 184000 : 62050,
        paidCents: 0,
        status: CardInvoiceStatus.open,
        payments: const [],
      );

  void setViewport(WidgetTester tester, Size size) {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  }

  testWidgets(
    'FixedInstallmentsPage supports Lista, Por banco, Agenda and desktop Inspector',
    (tester) async {
      setViewport(tester, const Size(1360, 820));

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: FixedInstallmentsPage(
              transactions: [recurringRent, installmentNotebook, salary],
              accounts: [itauAccount, itauBlack],
              month: month,
              onMonth: (_) {},
              onEdit: (_) {},
              onPaid: (_) {},
              onDelete: (_, _) async {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Fixos & Parcelas'), findsOneWidget);
      expect(find.text('Aluguel Apartamento'), findsWidgets);
      expect(find.text('Notebook Dell'), findsOneWidget);
      expect(find.text('INSPETOR · FIXO'), findsOneWidget);

      await tester.tap(find.text('Por banco'));
      await tester.pumpAndSettle();
      expect(find.text('Itaú Corrente'), findsWidgets);
      expect(find.text('Itaú Black'), findsWidgets);

      await tester.tap(find.text('Agenda'));
      await tester.pumpAndSettle();
      expect(find.text('DOM'), findsOneWidget);
      expect(find.text('SÁB'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'Separated AccountsPage shows glanceable tabular Contas and Option 2 Cartões on desktop and mobile',
    (tester) async {
      setViewport(tester, const Size(1360, 820));
      final reserveAccount = FinanceAccount(
        id: 'acc-reserve',
        name: 'Reserva CDI',
        kind: 'savings',
        openingBalance: 12000,
      );
      FinanceAccount? openedAccount;
      FinanceAccount? paidCard;

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.light),
          home: Scaffold(
            body: AccountsPage(
              section: AccountsViewSection.accounts,
              accounts: [itauAccount, reserveAccount, itauBlack],
              transactions: [recurringRent, salary],
              month: month,
              balanceFor: (a) => a.openingBalance,
              invoiceSummaryFor: invoiceFor,
              availableFor: (_) => 10160,
              onAdd: (_) {},
              onDelete: (_) {},
              onOpen: (a) => openedAccount = a,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Contas'), findsOneWidget);
      expect(find.text('SALDO CONSOLIDADO'), findsOneWidget);
      expect(find.text('Itaú Corrente'), findsOneWidget);
      expect(find.text('Reserva CDI'), findsOneWidget);
      expect(find.text('Poupança / Reserva'), findsWidgets);
      expect(find.text('Itaú Black'), findsNothing);

      // Category filter pill filters the table cleanly.
      await tester.tap(find.text('Poupança / Reserva').first);
      await tester.pumpAndSettle();
      expect(find.text('Reserva CDI'), findsOneWidget);
      expect(find.text('Itaú Corrente'), findsNothing);

      await tester.tap(find.text('Todas (2)'));
      await tester.pumpAndSettle();
      expect(find.text('Itaú Corrente'), findsOneWidget);

      // Desktop & mobile Option 2 glanceable Cartões view (no click needed for limits/invoice)
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: AccountsPage(
              section: AccountsViewSection.cards,
              accounts: [itauAccount, itauBlack, nubankCard],
              transactions: [installmentNotebook],
              month: month,
              balanceFor: (a) => a.openingBalance,
              invoiceSummaryFor: invoiceFor,
              availableFor: (_) => 10160,
              onAdd: (_) {},
              onDelete: (_) {},
              onOpen: (_) {},
              onPayCard: (card, _) => paidCard = card,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Cartões de crédito'), findsOneWidget);
      expect(find.text('FATURAS EM ABERTO'), findsOneWidget);
      expect(find.text('Itaú Black'), findsOneWidget);
      expect(find.text('Nubank'), findsOneWidget);
      expect(find.text('Fecha 6 · Vence 14'), findsOneWidget);

      await tester.tap(find.text('Pagar').first);
      await tester.pumpAndSettle();
      expect(paidCard?.id, itauBlack.id);
      expect(tester.takeException(), isNull);

      // Mobile Cartões & Contas compact rows
      tester.view.physicalSize = const Size(390, 820);
      await tester.pumpAndSettle();
      expect(find.text('Cartões'), findsOneWidget);
      expect(find.text('Itaú Black'), findsOneWidget);
      expect(tester.takeException(), isNull);

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: AccountsPage(
              section: AccountsViewSection.accounts,
              accounts: [itauAccount, reserveAccount, itauBlack],
              transactions: [recurringRent, salary],
              month: month,
              balanceFor: (a) => a.openingBalance,
              invoiceSummaryFor: invoiceFor,
              availableFor: (_) => 10160,
              onAdd: (_) {},
              onDelete: (_) {},
              onOpen: (account) => openedAccount = account,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Contas'), findsOneWidget);
      expect(find.text('SALDO TOTAL'), findsOneWidget);
      expect(find.text('Itaú Corrente'), findsOneWidget);

      await tester.tap(find.text('Itaú Corrente'));
      await tester.pumpAndSettle();
      expect(openedAccount, same(itauAccount));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'TransactionsPage switches cleanly between Tradicional and Tabular views',
    (tester) async {
      setViewport(tester, const Size(1280, 800));

      final now = DateTime.now();
      final tx = FinanceTransaction(
        id: 'tx-now',
        name: 'Padaria Real',
        category: 'Alimentação',
        amount: 48.50,
        date: now,
        dueDate: now,
        type: 'expense',
        accountId: itauBlack.id,
        status: 'paid',
      );

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: TransactionsPage(
              transactions: [tx],
              accounts: [itauBlack],
              onEdit: (_) {},
              onDelete: (_, _) async {},
              onPaid: (_) {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Tradicional'), findsOneWidget);
      expect(find.text('Tabular'), findsOneWidget);

      await tester.tap(find.text('Tabular'));
      await tester.pumpAndSettle();
      expect(find.text('DESCRIÇÃO'), findsOneWidget);
      expect(find.text('Padaria Real'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'BudgetsPage desktop renders live inspector and ReportsPage renders Análises',
    (tester) async {
      setViewport(tester, const Size(1360, 820));

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: BudgetsPage(
              budgets: [
                FinanceBudget(id: 'b1', category: 'Moradia', limit: 2000),
              ],
              transactions: [recurringRent],
              accounts: [itauAccount],
              month: month,
              onSave: (_) {},
              onDelete: (_) {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('INSPETOR · ORÇAMENTO'), findsOneWidget);
      expect(find.text('LANÇAMENTOS QUE COMERAM ESTE LIMITE'), findsOneWidget);
      expect(find.text('Salvar limite'), findsOneWidget);

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.build(Brightness.dark),
          home: Scaffold(
            body: ReportsPage(
              transactions: [recurringRent, installmentNotebook, salary],
              accounts: [itauAccount, itauBlack],
              balanceFor: (a) => a.openingBalance,
              invoiceSummaryFor: invoiceFor,
              month: month,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Análises'), findsOneWidget);
      expect(find.text('Exportar CSV'), findsOneWidget);
      expect(
        find.text('Raio-X dos gastos (Fixo · Parcelado · Variável)'),
        findsOneWidget,
      );
      expect(find.text('Variação vs. média de 3 meses'), findsOneWidget);
      expect(find.text('Gastos por dia da semana'), findsOneWidget);
      expect(find.text('Onde o dinheiro mais sai'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}

import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/widgets/design_system.dart';
import '../widgets/account_editor.dart';
import '../widgets/finance_widgets.dart';
import 'accounts/account_details_page.dart';
import 'accounts/account_inspectors.dart';
import 'accounts/account_movements_panel.dart';
import 'accounts/accounts_shared_widgets.dart';
import 'accounts/cash_account_widgets.dart';
import 'accounts/credit_card_view.dart';
import 'accounts/mobile_accounts_view.dart';
import 'accounts/mobile_wallet_cards_view.dart';

export 'accounts/account_details_page.dart';

enum AccountsViewSection { all, accounts, cards }

class AccountsPage extends StatefulWidget {
  const AccountsPage({
    super.key,
    required this.accounts,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onAdd,
    required this.onDelete,
    required this.onOpen,
    this.onEdit,
    this.section = AccountsViewSection.all,
    this.transactions = const [],
    this.month,
    this.initialSelectedAccountId,
    this.onNewTransaction,
    this.onEditTransaction,
  });

  final List<FinanceAccount> accounts;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onAdd, onDelete, onOpen;
  final ValueChanged<FinanceAccount>? onEdit;
  final AccountsViewSection section;
  final List<FinanceTransaction> transactions;
  final DateTime? month;
  final String? initialSelectedAccountId;
  final ValueChanged<TransactionDraft?>? onNewTransaction;
  final ValueChanged<FinanceTransaction>? onEditTransaction;

  @override
  State<AccountsPage> createState() => _AccountsPageState();
}

class _AccountsPageState extends State<AccountsPage> {
  String? _selectedId;

  @override
  void initState() {
    super.initState();
    _selectedId = widget.initialSelectedAccountId;
  }

  @override
  void didUpdateWidget(covariant AccountsPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialSelectedAccountId != oldWidget.initialSelectedAccountId &&
        widget.initialSelectedAccountId != null) {
      _selectedId = widget.initialSelectedAccountId;
    }
  }

  Future<void> _editAccount(
    BuildContext context,
    FinanceAccount account,
  ) async {
    final handler = widget.onEdit;
    if (handler == null) return;
    final updated = await showAccountEditor(context, editing: account);
    if (updated != null) handler(updated);
  }

  Future<void> _createAccount(
    BuildContext context, {
    required bool isCard,
  }) async {
    final created = await showAccountEditor(
      context,
      initialDraft: AccountDraft(name: '', kind: isCard ? 'card' : 'account'),
    );
    if (created != null) widget.onAdd(created);
  }

  @override
  Widget build(BuildContext context) {
    final activeMonth = widget.month ?? monthStart(DateTime.now());
    final cashAccounts = widget.accounts
        .where((a) => !a.isCard)
        .toList(growable: false);
    final cards = widget.accounts
        .where((a) => a.isCard)
        .toList(growable: false);

    if (widget.section == AccountsViewSection.accounts) {
      return _buildSeparatedAccountsView(context, cashAccounts, activeMonth);
    }
    if (widget.section == AccountsViewSection.cards) {
      return _buildSeparatedCardsView(context, cards, activeMonth);
    }
    return _buildCombinedView(context, cashAccounts, cards, activeMonth);
  }

  Widget _buildSeparatedAccountsView(
    BuildContext context,
    List<FinanceAccount> cashAccounts,
    DateTime activeMonth,
  ) {
    final isMobile = MediaQuery.sizeOf(context).width < 760;
    if (isMobile) {
      final summary = CashAccountsSummary.compute(
        cashAccounts: cashAccounts,
        transactions: widget.transactions,
        month: activeMonth,
        balanceFor: widget.balanceFor,
      );
      return MobileAccountsView(
        summary: summary,
        activeMonth: activeMonth,
        onCreateAccount: () => _createAccount(context, isCard: false),
        onOpenAccount: widget.onOpen,
        onDeleteAccount: widget.onDelete,
        onEditAccount: widget.onEdit == null
            ? null
            : (account) => _editAccount(context, account),
        onNewTransaction: widget.onNewTransaction == null
            ? null
            : (account) => widget.onNewTransaction!(
                TransactionDraft.template(accountId: account.id),
              ),
      );
    }

    final totalBalance = cashAccounts.fold(
      0.0,
      (sum, acc) => sum + widget.balanceFor(acc),
    );
    final selected = cashAccounts.isEmpty
        ? null
        : cashAccounts.firstWhere(
            (a) => a.id == _selectedId,
            orElse: () => cashAccounts.first,
          );

    final selectedTxs = selected == null
        ? const <FinanceTransaction>[]
        : (widget.transactions
              .where(
                (t) =>
                    sameMonth(
                      t.isCardPayment ? t.date : t.dueDate,
                      activeMonth,
                    ) &&
                    (t.accountId == selected.id ||
                        t.targetAccountId == selected.id),
              )
              .toList()
            ..sort(
              (a, b) => (b.isCardPayment ? b.date : b.dueDate).compareTo(
                a.isCardPayment ? a.date : a.dueDate,
              ),
            ));

    final recurringOnSelected = selected == null
        ? const <FinanceTransaction>[]
        : widget.transactions
              .where(
                (t) =>
                    sameMonth(t.dueDate, activeMonth) &&
                    t.accountId == selected.id &&
                    t.isExpense &&
                    (t.isRecurring || t.isInstallment),
              )
              .toList(growable: false);

    final plannedOutflow = selectedTxs
        .where(
          (t) =>
              t.status != 'paid' &&
              t.accountId == selected?.id &&
              (t.isExpense || t.isTransfer || t.isCardPayment),
        )
        .fold(0.0, (sum, t) => sum + t.amount);

    final body = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1180,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: PageHeading(
                      'Contas e Carteiras',
                      'Separadas dos cartões · Saldo líquido consolidado: ${money(totalBalance)}',
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton.icon(
                    onPressed: () => _createAccount(context, isCard: false),
                    icon: const Icon(Icons.add_rounded, size: 18),
                    label: const Text('Nova conta'),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              if (cashAccounts.isEmpty)
                AccountsEmptyState(
                  title: 'Nenhuma conta ou carteira cadastrada',
                  subtitle: 'Cadastre sua conta corrente, conta digital ou dinheiro em espécie separados dos cartões.',
                  buttonLabel: 'Criar primeira conta',
                  onCreate: () => _createAccount(context, isCard: false),
                )
              else ...[
                LayoutBuilder(
                  builder: (context, box) {
                    final cols = box.maxWidth >= 720
                        ? 3
                        : box.maxWidth >= 460
                        ? 2
                        : 1;
                    return AccountCardGrid(
                      columns: cols,
                      children: [
                        for (final account in cashAccounts)
                          SelectableCashAccountTile(
                            account: account,
                            balance: widget.balanceFor(account),
                            recurringCount: widget.transactions
                                .where(
                                  (t) =>
                                      sameMonth(t.dueDate, activeMonth) &&
                                      t.accountId == account.id &&
                                      t.isExpense &&
                                      t.isRecurring,
                                )
                                .length,
                            selected: selected?.id == account.id,
                            onTap: () =>
                                setState(() => _selectedId = account.id),
                            onOpen: () => widget.onOpen(account),
                          ),
                      ],
                    );
                  },
                ),
                if (selected != null) ...[
                  const SizedBox(height: 18),
                  AccountMovementsPanel(
                    account: selected,
                    month: activeMonth,
                    transactions: selectedTxs,
                    onTransfer: widget.onNewTransaction == null
                        ? null
                        : () => widget.onNewTransaction!(
                            TransactionDraft.template(
                              type: 'transfer',
                              accountId: selected.id,
                            ),
                          ),
                    onTapTransaction: widget.onEditTransaction,
                    onOpenFullAccount: () => widget.onOpen(selected),
                  ),
                  if (MediaQuery.sizeOf(context).width < 1120) ...[
                    const SizedBox(height: 14),
                    SaldoMatteCard(
                      padding: const EdgeInsets.all(16),
                      child: AccountInspectorContent(
                        account: selected,
                        balance: widget.balanceFor(selected),
                        plannedOutflow: plannedOutflow,
                        recurringItems: recurringOnSelected,
                        month: activeMonth,
                        expandToBottom: false,
                        onEdit: widget.onEdit == null
                            ? null
                            : () => _editAccount(context, selected),
                        onDelete: () => widget.onDelete(selected),
                        onNewTransaction: widget.onNewTransaction == null
                            ? null
                            : () => widget.onNewTransaction!(
                                TransactionDraft.template(
                                  accountId: selected.id,
                                ),
                              ),
                      ),
                    ),
                  ],
                ],
              ],
            ],
          ),
        ),
      ],
    );

    return DesktopMasterDetailView(
      body: body,
      inspector: selected == null
          ? null
          : Padding(
              padding: const EdgeInsets.all(18),
              child: AccountInspectorContent(
                account: selected,
                balance: widget.balanceFor(selected),
                plannedOutflow: plannedOutflow,
                recurringItems: recurringOnSelected,
                month: activeMonth,
                onEdit: widget.onEdit == null
                    ? null
                    : () => _editAccount(context, selected),
                onDelete: () => widget.onDelete(selected),
                onNewTransaction: widget.onNewTransaction == null
                    ? null
                    : () => widget.onNewTransaction!(
                        TransactionDraft.template(accountId: selected.id),
                      ),
              ),
            ),
      footerHints: const [
        (keys: '1–8', label: 'Seções'),
        (keys: 'Ctrl N', label: 'Novo lançamento'),
        (keys: 'Ctrl K', label: 'Comandos'),
      ],
      footerTrailing: 'Contas separadas dos cartões',
    );
  }

  Widget _buildSeparatedCardsView(
    BuildContext context,
    List<FinanceAccount> cards,
    DateTime activeMonth,
  ) {
    final isMobile = MediaQuery.sizeOf(context).width < 760;
    final totalOpenInvoices = cards.fold(
      0.0,
      (sum, acc) => sum + widget.invoiceSummaryFor(acc, activeMonth).remaining,
    );
    final totalAvailableLimit = cards.fold(
      0.0,
      (sum, acc) => sum + widget.availableFor(acc),
    );
    final selected = cards.isEmpty
        ? null
        : cards.firstWhere(
            (c) => c.id == _selectedId,
            orElse: () => cards.first,
          );

    if (isMobile) {
      return MobileWalletCardsView(
        cards: cards,
        selected: selected,
        activeMonth: activeMonth,
        totalOpenInvoices: totalOpenInvoices,
        totalAvailableLimit: totalAvailableLimit,
        transactions: widget.transactions,
        invoiceSummaryFor: widget.invoiceSummaryFor,
        availableFor: widget.availableFor,
        onCreateCard: () => _createAccount(context, isCard: true),
        onSelectCard: (id) => setState(() => _selectedId = id),
        onOpenCard: widget.onOpen,
        onEditCard: widget.onEdit == null
            ? null
            : (card) => _editAccount(context, card),
      );
    }

    final selectedInvoice = selected == null
        ? null
        : widget.invoiceSummaryFor(selected, activeMonth);
    final selectedCharges = selected == null
        ? const <FinanceTransaction>[]
        : (widget.transactions
              .where(
                (t) =>
                    sameMonth(t.dueDate, activeMonth) &&
                    t.accountId == selected.id &&
                    t.isExpense,
              )
              .toList()
            ..sort((a, b) => b.amount.compareTo(a.amount)));

    final body = ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1180,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Expanded(
                    child: PageHeading(
                      'Cartões de crédito',
                      'Faturas em aberto: ${money(totalOpenInvoices)} · Limite disponível: ${money(totalAvailableLimit)}',
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton.icon(
                    onPressed: () => _createAccount(context, isCard: true),
                    icon: const Icon(Icons.add_rounded, size: 18),
                    label: const Text('Novo cartão'),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              if (cards.isEmpty)
                AccountsEmptyState(
                  title: 'Nenhum cartão de crédito cadastrado',
                  subtitle: 'Adicione seus cartões para acompanhar faturas, limite disponível e parcelas com visual do banco.',
                  buttonLabel: 'Adicionar cartão',
                  onCreate: () => _createAccount(context, isCard: true),
                )
              else
                LayoutBuilder(
                  builder: (context, box) {
                    final twoCols = box.maxWidth >= 700;
                    return ResponsiveTwoColumnSection(
                      twoCols: twoCols,
                      children: [
                        for (final card in cards)
                          CreditCardView(
                            account: card,
                            nowMonth: activeMonth,
                            invoiceSummary: widget.invoiceSummaryFor(
                              card,
                              activeMonth,
                            ),
                            available: widget.availableFor(card),
                            selected: selected?.id == card.id,
                            onSelect: () =>
                                setState(() => _selectedId = card.id),
                            onOpen: () => widget.onOpen(card),
                            onEdit: widget.onEdit == null
                                ? null
                                : () => _editAccount(context, card),
                            onDelete: () => widget.onDelete(card),
                          ),
                      ],
                    );
                  },
                ),
            ],
          ),
        ),
      ],
    );

    return DesktopMasterDetailView(
      body: body,
      inspector: selected == null || selectedInvoice == null
          ? null
          : Padding(
              padding: const EdgeInsets.all(18),
              child: CardInspectorContent(
                card: selected,
                invoice: selectedInvoice,
                available: widget.availableFor(selected),
                charges: selectedCharges,
                onOpenInvoice: () => widget.onOpen(selected),
                onEdit: widget.onEdit == null
                    ? null
                    : () => _editAccount(context, selected),
                onNewCharge: widget.onNewTransaction == null
                    ? null
                    : () => widget.onNewTransaction!(
                        TransactionDraft.template(
                          type: 'expense',
                          accountId: selected.id,
                        ),
                      ),
              ),
            ),
      footerHints: const [
        (keys: '1–8', label: 'Seções'),
        (keys: 'Ctrl N', label: 'Nova compra'),
        (keys: 'Ctrl K', label: 'Comandos'),
      ],
      footerTrailing: 'Temas bancários e Black acetinado',
    );
  }

  Widget _buildCombinedView(
    BuildContext context,
    List<FinanceAccount> cashAccounts,
    List<FinanceAccount> cards,
    DateTime nowMonth,
  ) {
    final totalBalance = cashAccounts.fold(
      0.0,
      (sum, acc) => sum + widget.balanceFor(acc),
    );
    final totalOpenInvoices = cards.fold(
      0.0,
      (sum, acc) => sum + widget.invoiceSummaryFor(acc, nowMonth).remaining,
    );
    final totalAvailableLimit = cards.fold(
      0.0,
      (sum, acc) => sum + widget.availableFor(acc),
    );

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        ResponsivePageBody(
          maxWidth: 1240,
          child: LayoutBuilder(
            builder: (context, box) {
              final twoCols = box.maxWidth >= 780;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      const Expanded(
                        child: PageHeading(
                          'Contas e cartões',
                          'Saldos, limites e faturas em um só lugar.',
                        ),
                      ),
                      const SizedBox(width: 12),
                      FilledButton.icon(
                        onPressed: () => accountDialog(context, widget.onAdd),
                        icon: const Icon(Icons.add_rounded, size: 19),
                        label: const Text('Nova'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  if (widget.accounts.isEmpty)
                    AccountsEmptyState(
                      onCreate: () => accountDialog(context, widget.onAdd),
                    )
                  else ...[
                    AccountsOverviewStrip(
                      totalBalance: totalBalance,
                      totalOpenInvoices: totalOpenInvoices,
                      totalAvailableLimit: totalAvailableLimit,
                      cashCount: cashAccounts.length,
                      cardCount: cards.length,
                    ),
                    if (cards.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      AccountsSectionHeader(
                        icon: Icons.credit_card_rounded,
                        title: 'Cartões de crédito',
                        count: cards.length,
                      ),
                      const SizedBox(height: 12),
                      ResponsiveTwoColumnSection(
                        twoCols: twoCols,
                        children: [
                          for (final card in cards)
                            CreditCardView(
                              account: card,
                              nowMonth: nowMonth,
                              invoiceSummary: widget.invoiceSummaryFor(
                                card,
                                nowMonth,
                              ),
                              available: widget.availableFor(card),
                              onOpen: () => widget.onOpen(card),
                              onEdit: widget.onEdit == null
                                  ? null
                                  : () => _editAccount(context, card),
                              onDelete: () => widget.onDelete(card),
                            ),
                        ],
                      ),
                    ],
                    if (cashAccounts.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      AccountsSectionHeader(
                        icon: Icons.account_balance_rounded,
                        title: 'Contas e carteiras',
                        count: cashAccounts.length,
                      ),
                      const SizedBox(height: 12),
                      ResponsiveTwoColumnSection(
                        twoCols: twoCols,
                        children: [
                          for (final account in cashAccounts)
                            CashAccountCard(
                              account: account,
                              balance: widget.balanceFor(account),
                              onOpen: () => widget.onOpen(account),
                              onEdit: widget.onEdit == null
                                  ? null
                                  : () => _editAccount(context, account),
                              onDelete: () => widget.onDelete(account),
                            ),
                        ],
                      ),
                    ],
                  ],
                ],
              );
            },
          ),
        ),
      ],
    );
  }
}

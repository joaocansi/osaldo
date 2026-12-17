import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/widgets/design_system.dart';
import '../widgets/account_editor.dart';
import '../widgets/finance_widgets.dart';
import 'accounts/account_details_page.dart';
import 'accounts/accounts_list_view.dart';
import 'accounts/accounts_shared_widgets.dart';
import 'accounts/cards_list_view.dart';
import 'accounts/cash_account_widgets.dart';
import 'accounts/credit_card_view.dart';

export 'accounts/account_details_page.dart';

enum AccountsViewSection { all, accounts, cards }

class AccountsPage extends StatelessWidget {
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
    this.onPayCard,
    this.section = AccountsViewSection.all,
    this.transactions = const [],
    this.month,
    this.onMonth,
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
  final void Function(FinanceAccount card, CardInvoiceSummary invoice)?
  onPayCard;
  final AccountsViewSection section;
  final List<FinanceTransaction> transactions;
  final DateTime? month;
  final ValueChanged<DateTime>? onMonth;
  final String? initialSelectedAccountId;
  final ValueChanged<TransactionDraft?>? onNewTransaction;
  final ValueChanged<FinanceTransaction>? onEditTransaction;

  Future<void> _editAccount(
    BuildContext context,
    FinanceAccount account,
  ) async {
    final handler = onEdit;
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
    if (created != null) onAdd(created);
  }

  @override
  Widget build(BuildContext context) {
    final activeMonth = month ?? monthStart(DateTime.now());
    final cashAccounts = accounts
        .where((a) => !a.isCard)
        .toList(growable: false);
    final cards = accounts.where((a) => a.isCard).toList(growable: false);

    if (section == AccountsViewSection.accounts) {
      final summary = CashAccountsSummary.compute(
        cashAccounts: cashAccounts,
        transactions: transactions,
        month: activeMonth,
        balanceFor: balanceFor,
      );
      return AccountsListView(
        summary: summary,
        month: activeMonth,
        onMonth: onMonth,
        onCreateAccount: () => _createAccount(context, isCard: false),
        onOpenAccount: onOpen,
        onDeleteAccount: onDelete,
        onEditAccount: onEdit == null
            ? null
            : (account) => _editAccount(context, account),
        onTransfer: onNewTransaction == null || cashAccounts.length < 2
            ? null
            : () => onNewTransaction!(
                TransactionDraft.template(
                  type: 'transfer',
                  accountId: cashAccounts.first.id,
                ),
              ),
      );
    }

    if (section == AccountsViewSection.cards) {
      final summary = CreditCardsSummary.compute(
        cards: cards,
        transactions: transactions,
        month: activeMonth,
        invoiceSummaryFor: invoiceSummaryFor,
        availableFor: availableFor,
      );
      return CardsListView(
        summary: summary,
        month: activeMonth,
        onMonth: onMonth,
        onCreateCard: () => _createAccount(context, isCard: true),
        onOpenCard: onOpen,
        onDeleteCard: onDelete,
        onEditCard: onEdit == null
            ? null
            : (card) => _editAccount(context, card),
        onPayCard: onPayCard,
      );
    }

    return _buildCombinedView(context, cashAccounts, cards, activeMonth);
  }

  Widget _buildCombinedView(
    BuildContext context,
    List<FinanceAccount> cashAccounts,
    List<FinanceAccount> cards,
    DateTime nowMonth,
  ) {
    final totalBalance = cashAccounts.fold(
      0.0,
      (sum, acc) => sum + balanceFor(acc),
    );
    final totalOpenInvoices = cards.fold(
      0.0,
      (sum, acc) => sum + invoiceSummaryFor(acc, nowMonth).remaining,
    );
    final totalAvailableLimit = cards.fold(
      0.0,
      (sum, acc) => sum + availableFor(acc),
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
                        onPressed: () => accountDialog(context, onAdd),
                        icon: const Icon(Icons.add_rounded, size: 19),
                        label: const Text('Nova'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  if (accounts.isEmpty)
                    AccountsEmptyState(
                      onCreate: () => accountDialog(context, onAdd),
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
                              invoiceSummary: invoiceSummaryFor(card, nowMonth),
                              available: availableFor(card),
                              onOpen: () => onOpen(card),
                              onEdit: onEdit == null
                                  ? null
                                  : () => _editAccount(context, card),
                              onDelete: () => onDelete(card),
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
                              balance: balanceFor(account),
                              onOpen: () => onOpen(account),
                              onEdit: onEdit == null
                                  ? null
                                  : () => _editAccount(context, account),
                              onDelete: () => onDelete(account),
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

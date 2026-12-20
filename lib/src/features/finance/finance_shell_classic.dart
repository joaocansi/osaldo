part of 'finance_shell.dart';

/// Ledger Classic shell builders (Desktop and Mobile) extracted from
/// [FinanceShell] to keep the main shell's `build()` method concise and easy to
/// scan.
extension _FinanceShellClassic on _FinanceShellState {
  /// Builds the full-screen Ledger Classic desktop workspace and binds every
  /// tab module (`accounts`, `cards`, `fixed`, `budgets`, `analytics`,
  /// `assistant`, `settings`) to the shared core controllers.
  Widget _buildClassicDesktopShell(String syncLabel) =>
      LedgerClassicDesktopShell(
        dark: widget.dark,
        accounts: _controller.accounts,
        transactions: _controller.transactions,
        month: _controller.selectedMonth,
        balanceFor: _controller.accountBalance,
        invoiceSummaryFor: _controller.invoiceSummary,
        availableFor: _controller.cardAvailableLimit,
        onMonthChanged: _controller.selectMonth,
        onToggleTheme: _toggleTheme,
        onNewTransaction: (draft) => _openTransaction(null, draft),
        onAIQuickEntry: () => showLedgerCommandDialog(
          context,
          service: _assistant,
          settings: _settings.ai,
          accounts: _controller.accounts,
          onSaveDraftDirectly: _saveDraftDirectly,
          onEditDraft: (draft) async {
            await _openTransaction(null, draft);
          },
          onAccountDraft: _openAccountDraft,
        ),
        onEditTransaction: _openTransaction,
        onDeleteTransaction: _deleteTransaction,
        onMarkPaid: _markAsPaid,
        onAddAccount: () => showLedgerAccountDialog(context).then((created) {
          if (created != null) _addAccount(created);
        }),
        onOpenAccount: _openAccount,
        onPayCard: (_, invoice) => _openInvoicePayment(invoice),
        moduleBuilder: _buildClassicDesktopModule,
        syncStatusLabel: 'Banco SQLite local · Status: $syncLabel',
      );

  /// Maps desktop menu tab IDs to their dedicated Ledger Classic views.
  Widget _buildClassicDesktopModule(String tabId) => switch (tabId) {
    'accounts' => LedgerClassicAccountsTab(
      summary: CashAccountsSummary.compute(
        cashAccounts: _controller.accounts
            .where((a) => !a.isCard)
            .toList(growable: false),
        transactions: _controller.transactions,
        month: _controller.selectedMonth,
        balanceFor: _controller.accountBalance,
      ),
      month: _controller.selectedMonth,
      onMonthChanged: _controller.selectMonth,
      onCreateAccount: () => showLedgerAccountDialog(
        context,
        initialDraft: const AccountDraft(name: '', kind: 'account'),
      ).then((created) {
        if (created != null) _addAccount(created);
      }),
      onTransfer: _controller.accounts.where((a) => !a.isCard).length < 2
          ? null
          : () => _openTransaction(
              null,
              TransactionDraft.template(
                type: 'transfer',
                accountId: _controller.accounts
                    .firstWhere((a) => !a.isCard)
                    .id,
              ),
            ),
      onOpenAccount: _openAccount,
      onEditAccount: (acc) => showLedgerAccountDialog(
        context,
        editing: acc,
      ).then((updated) {
        if (updated != null) _updateAccount(updated);
      }),
      onDeleteAccount: _deleteAccount,
    ),
    'cards' => LedgerClassicCardsTab(
      summary: CreditCardsSummary.compute(
        cards: _controller.accounts
            .where((a) => a.isCard)
            .toList(growable: false),
        transactions: _controller.transactions,
        month: _controller.selectedMonth,
        invoiceSummaryFor: _controller.invoiceSummary,
        availableFor: _controller.cardAvailableLimit,
      ),
      month: _controller.selectedMonth,
      onMonthChanged: _controller.selectMonth,
      onCreateCard: () => showLedgerAccountDialog(
        context,
        initialDraft: const AccountDraft(name: '', kind: 'card'),
      ).then((created) {
        if (created != null) _addAccount(created);
      }),
      onOpenCard: _openAccount,
      onEditCard: (card) => showLedgerAccountDialog(
        context,
        editing: card,
      ).then((updated) {
        if (updated != null) _updateAccount(updated);
      }),
      onPayCard: (_, invoice) => _openInvoicePayment(invoice),
    ),
    'fixed' => LedgerClassicFixedTab(
      transactions: _controller.transactions,
      accounts: _controller.accounts,
      month: _controller.selectedMonth,
      onMonthChanged: _controller.selectMonth,
      onNewFixed: () => _openTransaction(
        null,
        TransactionDraft.template(
          type: 'expense',
          mode: 'recurring',
          accountId: _controller.accounts.firstOrNull?.id ?? '',
        ),
      ),
      onEdit: _openTransaction,
      onMarkPaid: _markAsPaid,
      onDelete: _deleteTransaction,
    ),
    'budgets' => LedgerClassicBudgetsTab(
      budgets: _controller.budgets,
      transactions: _controller.transactions,
      month: _controller.selectedMonth,
      onMonthChanged: _controller.selectMonth,
      onDeleteBudget: _deleteBudget,
      onCreateBudget: () => showLedgerBudgetDialog(context).then((b) {
        if (b != null) _saveBudget(b);
      }),
      onEditBudget: (editing) =>
          showLedgerBudgetDialog(context, editing: editing).then((b) {
            if (b != null) _saveBudget(b);
          }),
    ),
    'analytics' => LedgerClassicAnalyticsTab(
      transactions: _controller.transactions,
      accounts: _controller.accounts,
      month: _controller.selectedMonth,
      onMonthChanged: _controller.selectMonth,
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
    ),
    'assistant' => LedgerClassicConsultasTab(
      service: _assistant,
      settings: _settings.ai,
      accounts: _controller.accounts,
      onSaveDraftDirectly: _saveDraftDirectly,
      onEditDraft: (draft) async {
        await _openTransaction(null, draft);
      },
      onAccountDraft: _openAccountDraft,
    ),
    'settings' => LedgerClassicSettingsTab(
      controller: _settings,
      sync: _sync,
      dark: widget.dark,
      onTheme: _toggleTheme,
      onFactoryReset: _factoryReset,
    ),
    _ => const SizedBox.shrink(),
  };

  /// Builds the Ledger Classic mobile workspace wrapped in the sharp 3px
  /// classic theme.
  Widget _buildClassicMobileShell() => Theme(
    data: buildLedgerClassicTheme(Theme.of(context), dark: widget.dark),
    child: LedgerClassicMobileShell(
      dark: widget.dark,
      accounts: _controller.accounts,
      transactions: _controller.transactions,
      budgets: _controller.budgets,
      month: _controller.selectedMonth,
      settings: _settings,
      sync: _sync,
      assistant: _assistant,
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
      availableFor: _controller.cardAvailableLimit,
      onMonthChanged: _controller.selectMonth,
      onToggleTheme: _toggleTheme,
      onNewTransaction: (draft) => _openTransaction(null, draft),
      onEditTransaction: _openTransaction,
      onMarkPaid: _markAsPaid,
      onAddAccount: () => showLedgerAccountDialog(context).then((created) {
        if (created != null) _addAccount(created);
      }),
      onOpenAccount: _openAccount,
      onPayCard: (_, invoice) => _openInvoicePayment(invoice),
      onSaveDraftDirectly: _saveDraftDirectly,
      onAccountDraft: _openAccountDraft,
      onFactoryReset: _factoryReset,
    ),
  );
}

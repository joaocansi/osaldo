import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:core/core.dart';

import '../../app/app_dependencies.dart';
import '../../ui/widgets/design_system.dart';
import '../../ui/widgets/saldo_mark.dart';
import '../ai/assistant_page.dart';
import '../ai/inline_voice_capture.dart';
import '../ai/widgets/ai_quick_entry_sheet.dart';
import '../settings/settings_page.dart';
import 'pages/accounts_page.dart';
import 'pages/budgets_page.dart';
import 'pages/card_account_details_page.dart';
import 'pages/dashboard_page.dart';
import 'pages/fixed_installments_page.dart';
import 'pages/ledger_classic/ledger_classic_account_details.dart';
import 'pages/ledger_classic/ledger_classic_account_dialog.dart';
import 'pages/ledger_classic/ledger_classic_analytics_tab.dart';
import 'pages/ledger_classic/ledger_classic_dialogs.dart';
import 'pages/ledger_classic/ledger_classic_mobile_shell.dart';
import 'pages/ledger_classic/ledger_classic_settings_tab.dart';
import 'pages/ledger_classic_consultas.dart';
import 'pages/ledger_classic_desktop_shell.dart';
import 'pages/ledger_classic_modules.dart';
import 'pages/ledger_classic_tabs.dart';
import 'pages/reports_page.dart';
import 'pages/transactions_page.dart';
import 'widgets/command_palette.dart';
import 'widgets/navigation.dart';
import 'widgets/invoice_payment_sheet.dart';
import 'widgets/transaction_editor.dart';
import 'widgets/account_editor.dart';

part 'finance_shell_actions.dart';
part 'finance_shell_sheets.dart';

class FinanceShell extends StatefulWidget {
  const FinanceShell({
    super.key,
    required this.dark,
    required this.displayName,
    required this.onTheme,
    required this.onSyncedTheme,
    required this.onFactoryReset,
    required this.dependencies,
  });

  final bool dark;
  final String displayName;
  final VoidCallback onTheme;
  final ValueChanged<bool> onSyncedTheme;
  final VoidCallback onFactoryReset;
  final AppDependencies dependencies;

  @override
  State<FinanceShell> createState() => _FinanceShellState();
}

class _FinanceShellState extends State<FinanceShell>
    with WidgetsBindingObserver {
  late final FinanceController _controller;
  late final SettingsController _settings;
  late final DriveSyncController _sync;
  late final AssistantService _assistant;
  late final AssistantPage _assistantPage;
  late final InlineVoiceCaptureController _inlineVoice;
  int _page = FinancePageIndex.dashboard;
  String? _focusedAccountId;
  TransactionsViewMode _transactionsViewMode = TransactionsViewMode.traditional;
  DateTime? _selectedCalendarDate;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _controller = FinanceController(widget.dependencies.financeRepository)
      ..addListener(_onChanged);
    _settings = SettingsController(
      widget.dependencies.settingsRepository,
      widget.dependencies.secretStore,
      widget.dependencies.aiProvider,
    )..addListener(_onChanged);
    _sync = widget.dependencies.createSyncController(
      _controller,
      onRemoteDataChanged: _reloadAfterSync,
    )..addListener(_onChanged);
    _assistant = AssistantService(
      AIGateway(
        widget.dependencies.aiProvider,
        FinanceToolRegistry(_controller),
        widget.dependencies.aiToolAudit,
      ),
      widget.dependencies.secretStore,
    );
    _assistantPage = AssistantPage(
      service: _assistant,
      settings: _settings,
      historyRepository: widget.dependencies.aiConversationRepository,
      onDraft: (draft) => _openTransaction(null, draft),
      onAccountDraft: _openAccountDraft,
      onOpenSettings: () => _selectPage(FinancePageIndex.settings),
    );
    _inlineVoice = InlineVoiceCaptureController()..addListener(_onChanged);
    _initialize();
  }

  Future<void> _initialize() async {
    await Future.wait([_controller.initialize(), _settings.initialize()]);
    await _sync.initialize();
  }

  Future<void> _reloadAfterSync() async {
    await Future.wait([_controller.reload(), _settings.reload()]);
    final remoteDark = await widget.dependencies.financeRepository
        .readDarkTheme();
    if (remoteDark != widget.dark) widget.onSyncedTheme(remoteDark);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller
      ..removeListener(_onChanged)
      ..dispose();
    _settings
      ..removeListener(_onChanged)
      ..dispose();
    _sync
      ..removeListener(_onChanged)
      ..dispose();
    _inlineVoice
      ..removeListener(_onChanged)
      ..dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _sync.onResumed();
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached ||
        state == AppLifecycleState.hidden) {
      _inlineVoice.cancelListening();
      _sync.onPaused();
    }
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  void _selectPage(int page) => setState(() => _page = page);

  void _focusAccountFromSidebar(FinanceAccount account) {
    setState(() {
      _focusedAccountId = account.id;
      _page = account.isCard
          ? FinancePageIndex.cards
          : FinancePageIndex.accounts;
    });
  }

  bool get _isDesktopPlatform =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.linux ||
          defaultTargetPlatform == TargetPlatform.windows ||
          defaultTargetPlatform == TargetPlatform.macOS);

  bool get _useDesktopShell =>
      _isDesktopPlatform || MediaQuery.sizeOf(context).width >= 920;

  @override
  Widget build(BuildContext context) {
    final desktop = _useDesktopShell;
    final loading = _controller.isLoading || _settings.loading;
    final syncLabel = switch (_sync.status) {
      SyncStatus.synced => 'Sync OK',
      SyncStatus.syncing => 'Sync…',
      SyncStatus.error => 'Sync erro',
      SyncStatus.resetting => 'Reset…',
      _ => 'Local',
    };
    final syncHealthy = _sync.status != SyncStatus.error;

    if (!loading && desktop && _settings.appearance.isDesktopClassic) {
      return LedgerClassicDesktopShell(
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
        moduleBuilder: (tabId) => switch (tabId) {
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
            onTransfer:
                _controller.accounts.where((a) => !a.isCard).length < 2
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
        },
        syncStatusLabel: 'Banco SQLite local · Status: $syncLabel',
      );
    }

    if (!loading && !desktop && _settings.appearance.isMobileClassic) {
      return Theme(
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

    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.keyK, control: true):
            _openCommandPalette,
        const SingleActivator(LogicalKeyboardKey.keyK, meta: true):
            _openCommandPalette,
        const SingleActivator(LogicalKeyboardKey.keyN, control: true):
            _openPrimaryQuickEntry,
        const SingleActivator(LogicalKeyboardKey.keyN, meta: true):
            _openPrimaryQuickEntry,
        const SingleActivator(
          LogicalKeyboardKey.keyN,
          control: true,
          shift: true,
        ): _openAlternativeQuickEntry,
        const SingleActivator(LogicalKeyboardKey.keyN, meta: true, shift: true):
            _openAlternativeQuickEntry,
        const SingleActivator(LogicalKeyboardKey.digit1, alt: true): () =>
            _selectPage(FinancePageIndex.dashboard),
        const SingleActivator(LogicalKeyboardKey.digit2, alt: true): () =>
            _selectPage(FinancePageIndex.transactions),
        const SingleActivator(LogicalKeyboardKey.digit3, alt: true): () =>
            _selectPage(FinancePageIndex.accounts),
        const SingleActivator(LogicalKeyboardKey.digit4, alt: true): () =>
            _selectPage(FinancePageIndex.cards),
        const SingleActivator(LogicalKeyboardKey.digit5, alt: true): () =>
            _selectPage(FinancePageIndex.fixed),
        const SingleActivator(LogicalKeyboardKey.digit6, alt: true): () =>
            _selectPage(FinancePageIndex.budgets),
        const SingleActivator(LogicalKeyboardKey.digit7, alt: true): () =>
            _selectPage(FinancePageIndex.analytics),
        const SingleActivator(LogicalKeyboardKey.digit8, alt: true): () =>
            _selectPage(FinancePageIndex.assistant),
      },
      child: Focus(
        autofocus: true,
        child: Scaffold(
          body: SafeArea(
            child: loading
                ? const Center(child: SaldoMark(size: 52))
                : Row(
                    children: [
                      if (desktop)
                        FinanceSidebar(
                          selected: _page,
                          dark: widget.dark,
                          displayName: widget.displayName,
                          onTheme: _toggleTheme,
                          onSelect: _selectPage,
                          onCommandPalette: _openCommandPalette,
                          onNewTransaction: _openTransaction,
                          accounts: _controller.accounts,
                          balanceFor: _controller.accountBalance,
                          invoiceSummaryFor: _controller.invoiceSummary,
                          selectedMonth: _controller.selectedMonth,
                          onOpenAccount: _focusAccountFromSidebar,
                          syncStatusLabel: syncLabel,
                          syncHealthy: syncHealthy,
                        ),
                      Expanded(
                        child: Column(
                          children: [
                            if (!desktop)
                              FinanceTopBar(
                                desktop: false,
                                dark: widget.dark,
                                onTheme: _toggleTheme,
                                onPage: _selectPage,
                                onCommandPalette: _openCommandPalette,
                                monthLabelText:
                                    _page == FinancePageIndex.dashboard
                                    ? _shortMonthChip(_controller.selectedMonth)
                                    : null,
                                onTapMonth: _page == FinancePageIndex.dashboard
                                    ? _pickDashboardMonth
                                    : null,
                              ),
                            Expanded(
                              child: RefreshIndicator(
                                onRefresh: _sync.syncNow,
                                child: _buildPageHost(),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
          ),
          bottomNavigationBar: desktop
              ? null
              : SaldoMobileBottomBar(
                  selectedPage: _page,
                  onSelectPage: _selectPage,
                  onOpenMore: _openMobileMoreSheet,
                  onRegister: _openPrimaryQuickEntry,
                  aiQuickEntry: _settings.ai.isAIQuickEntry,
                  voiceEnabled: _settings.ai.voiceEnabled,
                  onRegisterLongPress: _settings.ai.longPressSwitchesQuickEntry
                      ? _openAlternativeQuickEntry
                      : null,
                  voiceState: _inlineVoice.snapshot,
                  onVoiceHoldStart: () => _startInlineVoice(holdGesture: true),
                  onVoiceHoldEnd: _stopAndProcessInlineVoice,
                  onVoiceCancel: _cancelInlineVoice,
                  onVoiceToggle: _toggleInlineVoice,
                ),
          floatingActionButton: null,
        ),
      ),
    );
  }

  Widget _buildPageHost() => Stack(
    fit: StackFit.expand,
    children: [
      if (_page != FinancePageIndex.assistant) _buildPage(),
      Offstage(
        offstage: _page != FinancePageIndex.assistant,
        child: TickerMode(
          enabled: _page == FinancePageIndex.assistant,
          child: _assistantPage,
        ),
      ),
    ],
  );

  Widget _buildPage([int? pageIndex]) => switch (pageIndex ?? _page) {
    FinancePageIndex.dashboard => DashboardPage(
      displayName: widget.displayName,
      month: _controller.selectedMonth,
      transactions: _controller.transactionsForMonth(_controller.selectedMonth),
      accounts: _controller.accounts,
      budgets: _controller.budgets,
      cashFlowProjections: _controller.cashFlowProjection(
        _controller.selectedMonth,
      ),
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
      availableFor: _controller.cardAvailableLimit,
      onMonth: _controller.selectMonth,
      onTransactions: () => _selectPage(FinancePageIndex.transactions),
      onAccount: _openAccount,
      onNewTransaction: _openPrimaryQuickEntry,
      onAlternativeNewTransaction: _openAlternativeQuickEntry,
      onMarkPaid: _markAsPaid,
      onOpenFixed: () => _selectPage(FinancePageIndex.fixed),
      onOpenCards: () => _selectPage(FinancePageIndex.cards),
      aiQuickEntry: _settings.ai.isAIQuickEntry,
      voiceEnabled: _settings.ai.voiceEnabled,
      voiceState: _inlineVoice.snapshot,
      onVoiceToggle: _toggleInlineVoice,
      onVoiceCancel: _cancelInlineVoice,
    ),
    FinancePageIndex.transactions => TransactionsPage(
      transactions: _controller.transactions,
      transactionsForMonth: _controller.transactionsForMonth,
      accounts: _controller.accounts,
      viewMode: _transactionsViewMode,
      onViewModeChanged: (mode) => setState(() => _transactionsViewMode = mode),
      selectedCalendarDate: _selectedCalendarDate,
      onCalendarDateSelected: (date) =>
          setState(() => _selectedCalendarDate = date),
      onNewTransactionForDate: (date) =>
          _openTransaction(null, TransactionDraft.template(date: date)),
      onEdit: _openTransaction,
      onDelete: _deleteTransaction,
      onPaid: _markAsPaid,
      onNewTransaction: _openPrimaryQuickEntry,
      onAlternativeNewTransaction: _openAlternativeQuickEntry,
      aiQuickEntry: _settings.ai.isAIQuickEntry,
      voiceEnabled: _settings.ai.voiceEnabled,
      voiceState: _inlineVoice.snapshot,
      onVoiceToggle: _toggleInlineVoice,
      onVoiceCancel: _cancelInlineVoice,
    ),
    FinancePageIndex.accounts => AccountsPage(
      section: AccountsViewSection.accounts,
      accounts: _controller.accounts,
      transactions: _controller.transactions,
      month: _controller.selectedMonth,
      onMonth: _controller.selectMonth,
      initialSelectedAccountId: _focusedAccountId,
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
      availableFor: _controller.cardAvailableLimit,
      onAdd: _addAccount,
      onEdit: _updateAccount,
      onDelete: _deleteAccount,
      onOpen: _openAccount,
      onNewTransaction: (draft) => _openTransaction(null, draft),
      onEditTransaction: _openTransaction,
    ),
    FinancePageIndex.cards => AccountsPage(
      section: AccountsViewSection.cards,
      accounts: _controller.accounts,
      transactions: _controller.transactions,
      month: _controller.selectedMonth,
      onMonth: _controller.selectMonth,
      initialSelectedAccountId: _focusedAccountId,
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
      availableFor: _controller.cardAvailableLimit,
      onAdd: _addAccount,
      onEdit: _updateAccount,
      onDelete: _deleteAccount,
      onOpen: _openAccount,
      onPayCard: (_, invoice) => _openInvoicePayment(invoice),
      onNewTransaction: (draft) => _openTransaction(null, draft),
      onEditTransaction: _openTransaction,
    ),
    FinancePageIndex.fixed => FixedInstallmentsPage(
      transactions: _controller.transactions,
      accounts: _controller.accounts,
      month: _controller.selectedMonth,
      onMonth: _controller.selectMonth,
      onEdit: _openTransaction,
      onPaid: _markAsPaid,
      onDelete: _deleteTransaction,
      onNewFixed: (draft) => _openTransaction(null, draft),
    ),
    FinancePageIndex.budgets => BudgetsPage(
      budgets: _controller.budgets,
      transactions: _controller.transactions,
      accounts: _controller.accounts,
      month: _controller.selectedMonth,
      onSave: _saveBudget,
      onDelete: _deleteBudget,
    ),
    FinancePageIndex.analytics => ReportsPage(
      transactions: _controller.transactions,
      accounts: _controller.accounts,
      balanceFor: _controller.accountBalance,
      invoiceSummaryFor: _controller.invoiceSummary,
      month: _controller.selectedMonth,
    ),
    FinancePageIndex.assistant => const SizedBox.shrink(),
    _ => SettingsPage(
      controller: _settings,
      sync: _sync,
      dark: widget.dark,
      onTheme: _toggleTheme,
      onFactoryReset: _factoryReset,
    ),
  };

  bool get _useClassicUi {
    return _useDesktopShell
        ? _settings.appearance.isDesktopClassic
        : _settings.appearance.isMobileClassic;
  }

  void _openAccount(FinanceAccount account) {
    if (_useClassicUi) {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (routeCtx) => Theme(
            data: buildLedgerClassicTheme(
              Theme.of(routeCtx),
              dark: widget.dark,
            ),
            child: LedgerClassicAccountDetailsPage(
              account: account,
              controller: _controller,
              onEditAccount: (acc) =>
                  showLedgerAccountDialog(routeCtx, editing: acc).then((u) {
                    if (u != null) _updateAccount(u);
                  }),
              onNewTransaction: (draft) => _openTransaction(null, draft),
              onEditTransaction: _openTransaction,
              onDeleteTransaction: _deleteTransaction,
              onMarkPaid: _markAsPaid,
              onPayInvoice: _openInvoicePayment,
            ),
          ),
        ),
      );
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => account.isCard
            ? CardAccountDetailsPage(
                account: account,
                controller: _controller,
                onEditPurchase: _openTransaction,
                onPay: _openInvoicePayment,
                onDeletePayment: _deleteInvoicePayment,
              )
            : AccountDetailsPage(
                account: account,
                transactions: _controller.transactions,
                transactionsForMonth: _controller.transactionsForMonth,
                invoiceFor: _controller.invoiceTotal,
                balanceFor: _controller.accountBalance,
                onEdit: _openTransaction,
              ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../widgets/account_editor.dart';
import '../widgets/card_visual_themes.dart';
import '../widgets/finance_widgets.dart';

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
    return _buildCombinedLegacyView(context, cashAccounts, cards, activeMonth);
  }

  // ---------------------------------------------------------------------------
  // SEPARATED CONTAS & CARTEIRAS (Desktop Master-Detail + Live Inspector)
  // ---------------------------------------------------------------------------
  Widget _buildSeparatedAccountsView(
    BuildContext context,
    List<FinanceAccount> cashAccounts,
    DateTime activeMonth,
  ) {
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
                _AccountsEmptyState(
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
                    return _AccountCardGrid(
                      columns: cols,
                      children: [
                        for (final account in cashAccounts)
                          _SelectableCashAccountTile(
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
                  _AccountMovementsPanel(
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
                      child: _AccountInspectorContent(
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
              child: _AccountInspectorContent(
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

  // ---------------------------------------------------------------------------
  // SEPARATED CARTÕES (Desktop Grid + Live Inspector | Mobile Apple Wallet Deck)
  // ---------------------------------------------------------------------------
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
      return _buildMobileWalletCardsView(
        context,
        cards: cards,
        selected: selected,
        activeMonth: activeMonth,
        totalOpenInvoices: totalOpenInvoices,
        totalAvailableLimit: totalAvailableLimit,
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
                _AccountsEmptyState(
                  title: 'Nenhum cartão de crédito cadastrado',
                  subtitle: 'Adicione seus cartões para acompanhar faturas, limite disponível e parcelas com visual do banco.',
                  buttonLabel: 'Adicionar cartão',
                  onCreate: () => _createAccount(context, isCard: true),
                )
              else
                LayoutBuilder(
                  builder: (context, box) {
                    final twoCols = box.maxWidth >= 700;
                    return _ResponsiveTwoColumnSection(
                      twoCols: twoCols,
                      children: [
                        for (final card in cards)
                          _CreditCardView(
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
              child: _CardInspectorContent(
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

  /// Mobile Native Apple Wallet-style stacked card deck!
  Widget _buildMobileWalletCardsView(
    BuildContext context, {
    required List<FinanceAccount> cards,
    required FinanceAccount? selected,
    required DateTime activeMonth,
    required double totalOpenInvoices,
    required double totalAvailableLimit,
  }) {
    final colors = Theme.of(context).colorScheme;
    final ordered = <FinanceAccount>[
      for (final card in cards)
        if (card.id != selected?.id) card,
      ?selected,
    ];

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 112),
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Cartões',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Toque no baralho para alternar',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            FilledButton.icon(
              onPressed: () => _createAccount(context, isCard: true),
              icon: const Icon(Icons.add_rounded, size: 17),
              label: const Text('Novo'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (cards.isEmpty)
          _AccountsEmptyState(
            title: 'Nenhum cartão cadastrado',
            subtitle: 'Adicione seu cartão para acompanhar faturas e limites no baralho.',
            buttonLabel: 'Adicionar cartão',
            onCreate: () => _createAccount(context, isCard: true),
          )
        else ...[
          // Apple Wallet stacked deck
          SizedBox(
            height: 204 + (ordered.length - 1) * 46.0,
            child: Stack(
              children: [
                for (var i = 0; i < ordered.length; i++)
                  Positioned(
                    top: i * 46.0,
                    left: 0,
                    right: 0,
                    child: _WalletStackedCard(
                      account: ordered[i],
                      invoice: widget.invoiceSummaryFor(
                        ordered[i],
                        activeMonth,
                      ),
                      available: widget.availableFor(ordered[i]),
                      isFront: i == ordered.length - 1,
                      onTap: () {
                        if (i == ordered.length - 1) {
                          widget.onOpen(ordered[i]);
                        } else {
                          setState(() => _selectedId = ordered[i].id);
                        }
                      },
                    ),
                  ),
              ],
            ),
          ),
          if (selected != null) ...[
            const SizedBox(height: 16),
            Builder(
              builder: (context) {
                final invoice = widget.invoiceSummaryFor(selected, activeMonth);
                final available = widget.availableFor(selected);
                final usedRatio = selected.limit > 0
                    ? ((selected.limit - available) / selected.limit).clamp(
                        0.0,
                        1.0,
                      )
                    : 0.0;
                final charges =
                    widget.transactions
                        .where(
                          (t) =>
                              sameMonth(t.dueDate, activeMonth) &&
                              t.accountId == selected.id &&
                              t.isExpense,
                        )
                        .toList()
                      ..sort((a, b) => b.dueDate.compareTo(a.dueDate));

                return SaldoMatteCard(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Fatura de ${monthLabel(activeMonth)}',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          StatusPill(
                            'Vence dia ${selected.dueDay}',
                            context.accentBlue,
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      if (selected.limit > 0) ...[
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                'Uso do limite (${(usedRatio * 100).round()}%)',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: colors.onSurfaceVariant,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Flexible(
                              child: Text(
                                'Disponível ${money(available)}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.right,
                                style: SaldoTextStyles.money(
                                  context,
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(99),
                          child: LinearProgressIndicator(
                            value: usedRatio,
                            minHeight: 7,
                            backgroundColor: colors.surfaceContainerHighest,
                            color: usedRatio > .85
                                ? context.accentRed
                                : context.accentBlue,
                          ),
                        ),
                        const SizedBox(height: 14),
                      ],
                      if (charges.isNotEmpty) ...[
                        Text(
                          'PRINCIPAIS COMPRAS',
                          style: SaldoTextStyles.monoMeta(
                            context,
                            fontSize: 11.5,
                          ),
                        ),
                        const SizedBox(height: 8),
                        for (final item in charges.take(4))
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 5),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    item.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                                Text(
                                  money(item.amount),
                                  style: SaldoTextStyles.money(
                                    context,
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        const SizedBox(height: 12),
                      ],
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: widget.onEdit == null
                                  ? null
                                  : () => _editAccount(context, selected),
                              child: const Text('Editar'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            flex: 2,
                            child: FilledButton(
                              onPressed: () => widget.onOpen(selected),
                              child: Text(
                                invoice.remaining > 0
                                    ? 'Ver / pagar fatura'
                                    : 'Ver fatura',
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
          ],
          const SizedBox(height: 12),
          SurfacePanel(
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'TOTAL EM FATURAS',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                      const SizedBox(height: 2),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          money(totalOpenInvoices),
                          style: SaldoTextStyles.money(context, fontSize: 16),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        'LIMITE LIVRE TOTAL',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                        ),
                      ),
                      const SizedBox(height: 2),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerRight,
                        child: Text(
                          money(totalAvailableLimit),
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 16,
                            color: context.accentGreen,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // COMBINED VIEW (kept for AccountsViewSection.all compatibility / tests)
  // ---------------------------------------------------------------------------
  Widget _buildCombinedLegacyView(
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
                    _AccountsEmptyState(
                      onCreate: () => accountDialog(context, widget.onAdd),
                    )
                  else ...[
                    _AccountsOverviewStrip(
                      totalBalance: totalBalance,
                      totalOpenInvoices: totalOpenInvoices,
                      totalAvailableLimit: totalAvailableLimit,
                      cashCount: cashAccounts.length,
                      cardCount: cards.length,
                    ),
                    if (cards.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      _SectionHeader(
                        icon: Icons.credit_card_rounded,
                        title: 'Cartões de crédito',
                        count: cards.length,
                      ),
                      const SizedBox(height: 12),
                      _ResponsiveTwoColumnSection(
                        twoCols: twoCols,
                        children: [
                          for (final card in cards)
                            _CreditCardView(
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
                      _SectionHeader(
                        icon: Icons.account_balance_rounded,
                        title: 'Contas e carteiras',
                        count: cashAccounts.length,
                      ),
                      const SizedBox(height: 12),
                      _ResponsiveTwoColumnSection(
                        twoCols: twoCols,
                        children: [
                          for (final account in cashAccounts)
                            _CashAccountCard(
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

class _AccountCardGrid extends StatelessWidget {
  const _AccountCardGrid({required this.columns, required this.children});

  final int columns;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    if (columns <= 1) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) const SizedBox(height: 10),
            children[i],
          ],
        ],
      );
    }
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i += columns) {
      rows.add(
        Padding(
          padding: EdgeInsets.only(
            bottom: i + columns < children.length ? 12 : 0,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var c = 0; c < columns; c++) ...[
                if (c > 0) const SizedBox(width: 12),
                Expanded(
                  child: i + c < children.length
                      ? children[i + c]
                      : const SizedBox.shrink(),
                ),
              ],
            ],
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

class _SelectableCashAccountTile extends StatelessWidget {
  const _SelectableCashAccountTile({
    required this.account,
    required this.balance,
    required this.recurringCount,
    required this.selected,
    required this.onTap,
    required this.onOpen,
  });

  final FinanceAccount account;
  final double balance;
  final int recurringCount;
  final bool selected;
  final VoidCallback onTap;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dotColor = resolveAccountDotColor(
      name: account.name,
      isCard: false,
      cardStyle: account.cardStyle,
      brightness: theme.brightness,
    );
    final kindBadge = account.kind == 'cash' ? 'Dinheiro' : 'Conta';

    return SaldoMatteCard(
      selected: selected,
      onTap: onTap,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 9,
                height: 9,
                decoration: BoxDecoration(
                  color: dotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Text(
                  kindBadge,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            account.name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 2),
          Text(
            recurringCount > 0
                ? '$recurringCount ${recurringCount == 1 ? 'débito recorrente' : 'débitos recorrentes'}'
                : (account.kind == 'cash' ? 'Espécie' : 'Saldo em conta'),
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              money(balance),
              style: SaldoTextStyles.money(
                context,
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: balance < 0 ? context.accentRed : colors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountMovementsPanel extends StatelessWidget {
  const _AccountMovementsPanel({
    required this.account,
    required this.month,
    required this.transactions,
    required this.onOpenFullAccount,
    this.onTransfer,
    this.onTapTransaction,
  });

  final FinanceAccount account;
  final DateTime month;
  final List<FinanceTransaction> transactions;
  final VoidCallback onOpenFullAccount;
  final VoidCallback? onTransfer;
  final ValueChanged<FinanceTransaction>? onTapTransaction;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 10,
            runSpacing: 6,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Movimentações · ${account.name}',
                    style: const TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    monthLabel(month),
                    style: TextStyle(
                      fontSize: 12.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (onTransfer != null)
                    TextButton(
                      onPressed: onTransfer,
                      child: const Text('Transferir entre contas →'),
                    ),
                  TextButton(
                    onPressed: onOpenFullAccount,
                    child: const Text('Extrato completo'),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (transactions.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 20),
              child: Text(
                'Nenhuma movimentação nesta conta em ${monthLabel(month)}.',
                style: TextStyle(
                  color: colors.onSurfaceVariant,
                  fontSize: 13.5,
                ),
              ),
            )
          else
            for (var i = 0; i < transactions.length; i++) ...[
              if (i > 0)
                Divider(height: 1, color: saldoHairlineBorder(context)),
              _AccountMovementRow(
                item: transactions[i],
                account: account,
                onTap: onTapTransaction == null
                    ? null
                    : () => onTapTransaction!(transactions[i]),
              ),
            ],
        ],
      ),
    );
  }
}

class _AccountMovementRow extends StatelessWidget {
  const _AccountMovementRow({
    required this.item,
    required this.account,
    this.onTap,
  });

  final FinanceTransaction item;
  final FinanceAccount account;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final date = item.isCardPayment ? item.date : item.dueDate;
    final isIncoming =
        item.isIncome ||
        (item.isTransfer && item.targetAccountId == account.id);
    final sign = isIncoming ? '+' : '-';
    final amountColor = isIncoming ? context.accentGreen : colors.onSurface;
    final statusCol = statusColor(context, item.status);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 4),
        child: Row(
          children: [
            SizedBox(
              width: 58,
              child: Text(
                shortDate(date).substring(0, 5),
                style: SaldoTextStyles.monoMeta(
                  context,
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            Expanded(
              child: Row(
                children: [
                  Flexible(
                    child: Text(
                      item.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  if (item.isRecurring) ...[
                    const SizedBox(width: 6),
                    Icon(
                      Icons.autorenew_rounded,
                      size: 13,
                      color: context.accentBlue,
                    ),
                  ],
                ],
              ),
            ),
            if (MediaQuery.sizeOf(context).width >= 600) ...[
              const SizedBox(width: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  item.category,
                  style: TextStyle(
                    fontSize: 11.5,
                    color: colors.onSurfaceVariant,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              StatusPill(statusLabel(item.status), statusCol, compact: true),
            ],
            const SizedBox(width: 12),
            Text(
              '$sign${money(item.amount)}',
              style: SaldoTextStyles.money(
                context,
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: amountColor,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AccountInspectorContent extends StatelessWidget {
  const _AccountInspectorContent({
    required this.account,
    required this.balance,
    required this.plannedOutflow,
    required this.recurringItems,
    required this.month,
    required this.onDelete,
    this.onEdit,
    this.onNewTransaction,
    this.expandToBottom = true,
  });

  final FinanceAccount account;
  final double balance;
  final double plannedOutflow;
  final List<FinanceTransaction> recurringItems;
  final DateTime month;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onNewTransaction;
  final bool expandToBottom;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final projected = balance - plannedOutflow;
    return Column(
      mainAxisSize: expandToBottom ? MainAxisSize.max : MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'INSPETOR · CONTA',
          style: SaldoTextStyles.monoMeta(
            context,
            fontSize: 11.5,
            color: context.accentBlue,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          account.name,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            children: [
              _InspectorMetricRow(label: 'Saldo atual', value: money(balance)),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label:
                    'Saídas previstas (${monthLabel(month).substring(0, 3)})',
                value: plannedOutflow > 0
                    ? '-${money(plannedOutflow)}'
                    : 'R\$ 0,00',
                valueColor: plannedOutflow > 0 ? context.accentRed : null,
              ),
              const Divider(height: 16),
              _InspectorMetricRow(
                label: 'Saldo projetado',
                value: money(projected),
                valueColor: projected >= 0
                    ? context.accentGreen
                    : context.accentRed,
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'DÉBITOS RECORRENTES NESTA CONTA',
          style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
        ),
        const SizedBox(height: 8),
        if (recurringItems.isEmpty)
          Text(
            'Nenhum débito fixo ou parcelado vinculado a esta conta neste mês.',
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          )
        else
          for (final item in recurringItems.take(6))
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      '${item.name} · Dia ${item.dueDate.day}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(item.amount),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
        if (expandToBottom) const Spacer(),
        const SizedBox(height: 16),
        Row(
          children: [
            if (onEdit != null)
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 10,
                    ),
                  ),
                  onPressed: onEdit,
                  child: const Text(
                    'Editar conta',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
            if (onEdit != null && onNewTransaction != null)
              const SizedBox(width: 8),
            if (onNewTransaction != null)
              Expanded(
                child: FilledButton(
                  style: FilledButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 10,
                    ),
                  ),
                  onPressed: onNewTransaction,
                  child: const Text(
                    '+ Lançar',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        TextButton.icon(
          onPressed: onDelete,
          style: TextButton.styleFrom(foregroundColor: context.accentRed),
          icon: const Icon(Icons.delete_outline_rounded, size: 17),
          label: const Text('Excluir conta'),
        ),
      ],
    );
  }
}

class _CardInspectorContent extends StatelessWidget {
  const _CardInspectorContent({
    required this.card,
    required this.invoice,
    required this.available,
    required this.charges,
    required this.onOpenInvoice,
    this.onEdit,
    this.onNewCharge,
  });

  final FinanceAccount card;
  final CardInvoiceSummary invoice;
  final double available;
  final List<FinanceTransaction> charges;
  final VoidCallback onOpenInvoice;
  final VoidCallback? onEdit;
  final VoidCallback? onNewCharge;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final usedPct = card.limit > 0
        ? (((card.limit - available) / card.limit).clamp(0.0, 1.0) * 100)
              .round()
        : 0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'INSPETOR · CARTÃO',
          style: SaldoTextStyles.monoMeta(
            context,
            fontSize: 11.5,
            color: context.accentBlue,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          card.name,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          child: Column(
            children: [
              _InspectorMetricRow(
                label: 'Fatura atual',
                value: money(invoice.remaining),
              ),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label: 'Limite disponível',
                value: money(available),
                valueColor: context.accentGreen,
              ),
              const SizedBox(height: 8),
              _InspectorMetricRow(
                label: 'Uso do limite',
                value: '$usedPct% de ${money(card.limit)}',
              ),
              const Divider(height: 16),
              _InspectorMetricRow(
                label: 'Ciclo',
                value:
                    'Fecha dia ${card.closingDay} · Vence dia ${card.dueDay}',
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'MAIORES LANÇAMENTOS NA FATURA',
          style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
        ),
        const SizedBox(height: 8),
        if (charges.isEmpty)
          Text(
            'Nenhuma compra lançada nesta fatura.',
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          )
        else
          for (final item in charges.take(6))
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        Text(
                          '${item.category}${item.isInstallment ? ' · ${item.installmentNumber}/${item.installmentCount}' : ''}',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(item.amount),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
        const Spacer(),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: onOpenInvoice,
          icon: const Icon(Icons.receipt_long_rounded, size: 17),
          label: const Text('Abrir fatura / Pagar'),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            if (onEdit != null)
              Expanded(
                child: OutlinedButton(
                  onPressed: onEdit,
                  child: const Text('Editar'),
                ),
              ),
            if (onEdit != null && onNewCharge != null) const SizedBox(width: 8),
            if (onNewCharge != null)
              Expanded(
                child: OutlinedButton(
                  onPressed: onNewCharge,
                  child: const Text('+ Compra'),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _InspectorMetricRow extends StatelessWidget {
  const _InspectorMetricRow({
    required this.label,
    required this.value,
    this.valueColor,
  });

  final String label, value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(fontSize: 12.5, color: colors.onSurfaceVariant),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          value,
          style: SaldoTextStyles.money(
            context,
            fontSize: 13.5,
            fontWeight: FontWeight.w700,
            color: valueColor ?? colors.onSurface,
          ),
        ),
      ],
    );
  }
}

class _WalletStackedCard extends StatelessWidget {
  const _WalletStackedCard({
    required this.account,
    required this.invoice,
    required this.available,
    required this.isFront,
    required this.onTap,
  });

  final FinanceAccount account;
  final CardInvoiceSummary invoice;
  final double available;
  final bool isFront;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cardTheme = resolveCardVisualTheme(
      name: account.name,
      cardStyle: account.cardStyle,
    );
    final digits = account.lastFourDigits != null
        ? '•••• ${account.lastFourDigits}'
        : '';

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        height: 192,
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: cardTheme.gradientColors,
          ),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: cardTheme.isLightSurface
                ? Colors.black.withValues(alpha: .14)
                : Colors.white.withValues(alpha: .18),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isFront ? .32 : .20),
              blurRadius: isFront ? 18 : 10,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Flexible(
                        child: Text(
                          account.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: cardTheme.foregroundColor,
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      if (cardTheme.isBlackTier) ...[
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: .12),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Text(
                            'BLACK',
                            style: TextStyle(
                              color: Color(0xffE2E8F0),
                              fontSize: 9.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  isFront ? digits : money(invoice.remaining),
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: cardTheme.foregroundColor.withValues(alpha: .9),
                  ),
                ),
              ],
            ),
            const Spacer(),
            Text(
              'Fatura atual',
              style: TextStyle(
                color: cardTheme.secondaryForegroundColor,
                fontSize: 12,
              ),
            ),
            const SizedBox(height: 2),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Text(
                    money(invoice.remaining),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      color: cardTheme.foregroundColor,
                    ),
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      'Disponível',
                      style: TextStyle(
                        color: cardTheme.secondaryForegroundColor,
                        fontSize: 11,
                      ),
                    ),
                    Text(
                      money(available),
                      style: SaldoTextStyles.money(
                        context,
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: cardTheme.foregroundColor,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.icon,
    required this.title,
    required this.count,
  });

  final IconData icon;
  final String title;
  final int count;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Icon(icon, size: 19, color: context.accentBlue),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w700,
              color: colors.onSurface,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
          decoration: BoxDecoration(
            color: colors.surfaceContainer,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: saldoHairlineBorder(context)),
          ),
          child: Text(
            '$count',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: colors.onSurface,
              fontFeatures: SaldoTextStyles.tabularFeatures,
            ),
          ),
        ),
      ],
    );
  }
}

class _ResponsiveTwoColumnSection extends StatelessWidget {
  const _ResponsiveTwoColumnSection({
    required this.twoCols,
    required this.children,
  });

  final bool twoCols;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    if (!twoCols) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) const SizedBox(height: 16),
            children[i],
          ],
        ],
      );
    }

    final rows = <Widget>[];
    for (var i = 0; i < children.length; i += 2) {
      rows.add(
        Padding(
          padding: EdgeInsets.only(bottom: i + 2 < children.length ? 16 : 0),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: children[i]),
              const SizedBox(width: 16),
              Expanded(
                child: i + 1 < children.length
                    ? children[i + 1]
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

class _AccountsOverviewStrip extends StatelessWidget {
  const _AccountsOverviewStrip({
    required this.totalBalance,
    required this.totalOpenInvoices,
    required this.totalAvailableLimit,
    required this.cashCount,
    required this.cardCount,
  });

  final double totalBalance, totalOpenInvoices, totalAvailableLimit;
  final int cashCount, cardCount;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      child: Wrap(
        spacing: 32,
        runSpacing: 14,
        children: [
          _StripMetric(
            label:
                'SALDO EM CONTAS ($cashCount ${cashCount == 1 ? 'conta' : 'contas'})',
            value: money(totalBalance),
            color: totalBalance < 0
                ? financeColors.expense
                : financeColors.income,
          ),
          if (cardCount > 0) ...[
            _StripMetric(
              label:
                  'FATURAS EM ABERTO ($cardCount ${cardCount == 1 ? 'cartão' : 'cartões'})',
              value: money(totalOpenInvoices),
              color: totalOpenInvoices > 0
                  ? financeColors.expense
                  : colors.onSurface,
            ),
            _StripMetric(
              label: 'LIMITE DISPONÍVEL',
              value: money(totalAvailableLimit),
              color: colors.onSurface,
            ),
          ],
        ],
      ),
    );
  }
}

class _StripMetric extends StatelessWidget {
  const _StripMetric({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label, value;
  final Color color;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 11.5)),
      const SizedBox(height: 4),
      Text(
        value,
        style: SaldoTextStyles.money(
          context,
          fontSize: 21,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    ],
  );
}

class _CreditCardView extends StatelessWidget {
  const _CreditCardView({
    required this.account,
    required this.nowMonth,
    required this.invoiceSummary,
    required this.available,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
    this.onSelect,
    this.selected = false,
  });

  final FinanceAccount account;
  final DateTime nowMonth;
  final CardInvoiceSummary invoiceSummary;
  final double available;
  final VoidCallback onOpen;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;
  final VoidCallback? onSelect;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);
    final usedRatio = account.limit > 0
        ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
        : 0.0;
    final usagePercent = (usedRatio * 100).round();
    final cardTheme = resolveCardVisualTheme(
      name: account.name,
      cardStyle: account.cardStyle,
    );
    final brandLabel = account.cardBrandDisplay.isNotEmpty
        ? account.cardBrandDisplay
        : 'Crédito';
    final maskedDigits = account.lastFourDigits != null
        ? ' •••• ${account.lastFourDigits!}'
        : '';
    final subtleCircle = cardTheme.isLightSurface
        ? Colors.black.withValues(alpha: .06)
        : Colors.white.withValues(alpha: cardTheme.isBlackTier ? .07 : .09);
    final subtleCircle2 = cardTheme.isLightSurface
        ? Colors.black.withValues(alpha: .04)
        : (cardTheme.accentColor ?? Colors.white).withValues(alpha: .08);

    return SaldoMatteCard(
      selected: selected,
      onTap: onSelect ?? onOpen,
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            key: ValueKey('credit-card-banner-${cardTheme.id}'),
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: cardTheme.gradientColors,
              ),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: cardTheme.isLightSurface
                    ? Colors.black.withValues(alpha: .12)
                    : Colors.white.withValues(
                        alpha: cardTheme.isBlackTier ? .18 : .14,
                      ),
              ),
            ),
            child: Stack(
              children: [
                Positioned(
                  right: -28,
                  top: -32,
                  child: Container(
                    width: 132,
                    height: 132,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: subtleCircle,
                    ),
                  ),
                ),
                Positioned(
                  right: 28,
                  bottom: -44,
                  child: Container(
                    width: 110,
                    height: 110,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: subtleCircle2,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 32,
                            height: 22,
                            decoration: BoxDecoration(
                              color: cardTheme.chipColor,
                              borderRadius: BorderRadius.circular(5),
                              border: Border.all(
                                color: cardTheme.foregroundColor.withValues(
                                  alpha: .32,
                                ),
                                width: .8,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Icon(
                            Icons.wifi_rounded,
                            size: 16,
                            color: cardTheme.foregroundColor.withValues(
                              alpha: .68,
                            ),
                          ),
                          if (cardTheme.isBlackTier) ...[
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: .10),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                  color: Colors.white.withValues(alpha: .22),
                                ),
                              ),
                              child: const Text(
                                'BLACK',
                                style: TextStyle(
                                  color: Color(0xffDCE1EA),
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 1.1,
                                ),
                              ),
                            ),
                          ],
                          const Spacer(),
                          Flexible(
                            child: Text(
                              '$brandLabel$maskedDigits',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: cardTheme.foregroundColor.withValues(
                                  alpha: .94,
                                ),
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                                letterSpacing: .4,
                                fontFeatures: SaldoTextStyles.tabularFeatures,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Text(
                        account.name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: cardTheme.foregroundColor,
                          fontSize: 19,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -.2,
                        ),
                      ),
                      const SizedBox(height: 16),
                      LayoutBuilder(
                        builder: (context, inner) {
                          final invoiceBlock = Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                invoiceSummary.paidCents > 0
                                    ? 'Restante da fatura'
                                    : 'Fatura atual',
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: cardTheme.secondaryForegroundColor,
                                ),
                              ),
                              const SizedBox(height: 2),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  money(invoiceSummary.remaining),
                                  style: SaldoTextStyles.money(
                                    context,
                                    fontSize: 24,
                                    fontWeight: FontWeight.w700,
                                    color: cardTheme.foregroundColor,
                                  ),
                                ),
                              ),
                              if (invoiceSummary.paidCents > 0)
                                Text(
                                  'pago ${money(invoiceSummary.paid)} de ${money(invoiceSummary.total)}',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    color: cardTheme.secondaryForegroundColor,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                            ],
                          );
                          final limitBlock = Column(
                            crossAxisAlignment: inner.maxWidth < 290
                                ? CrossAxisAlignment.start
                                : CrossAxisAlignment.end,
                            children: [
                              Text(
                                'Limite disponível',
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: cardTheme.secondaryForegroundColor,
                                ),
                              ),
                              const SizedBox(height: 2),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: inner.maxWidth < 290
                                    ? Alignment.centerLeft
                                    : Alignment.centerRight,
                                child: Text(
                                  money(available),
                                  style: SaldoTextStyles.money(
                                    context,
                                    fontSize: 17,
                                    fontWeight: FontWeight.w700,
                                    color: cardTheme.foregroundColor,
                                  ),
                                ),
                              ),
                            ],
                          );
                          if (inner.maxWidth < 290) {
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                invoiceBlock,
                                const SizedBox(height: 10),
                                limitBlock,
                              ],
                            );
                          }
                          return Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Expanded(child: invoiceBlock),
                              const SizedBox(width: 12),
                              limitBlock,
                            ],
                          );
                        },
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (account.limit > 0) ...[
            const SizedBox(height: 14),
            Wrap(
              spacing: 12,
              runSpacing: 4,
              alignment: WrapAlignment.spaceBetween,
              children: [
                Text(
                  'Uso do limite ($usagePercent%)',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurfaceVariant,
                    fontFeatures: SaldoTextStyles.tabularFeatures,
                  ),
                ),
                Text(
                  'Limite total: ${money(account.limit)}',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurfaceVariant,
                    fontFeatures: SaldoTextStyles.tabularFeatures,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 7),
            ClipRRect(
              borderRadius: BorderRadius.circular(99),
              child: LinearProgressIndicator(
                value: usedRatio,
                minHeight: 8,
                backgroundColor: dark
                    ? Colors.white.withValues(alpha: .08)
                    : SaldoBrandColors.beige200,
                color: usedRatio > .85
                    ? financeColors.expense
                    : context.accentBlue,
              ),
            ),
          ],
          const SizedBox(height: 10),
          Wrap(
            spacing: 14,
            runSpacing: 6,
            alignment: WrapAlignment.spaceBetween,
            children: [
              Text(
                'Fecha todo dia ${account.closingDay}',
                style: TextStyle(
                  fontSize: 12.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
              Text(
                'Vence todo dia ${account.dueDay}',
                style: TextStyle(
                  fontSize: 12.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Divider(height: 1, color: saldoHairlineBorder(context)),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: onOpen,
                    icon: const Icon(Icons.receipt_long_rounded, size: 17),
                    label: const Text(
                      'Ver fatura',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ),
              ),
              if (onEdit != null)
                IconButton(
                  tooltip: 'Editar ${account.name}',
                  onPressed: onEdit,
                  icon: Icon(
                    Icons.edit_outlined,
                    size: 19,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              PopupMenuButton<String>(
                tooltip: 'Ações de ${account.name}',
                position: PopupMenuPosition.under,
                onSelected: (action) {
                  if (action == 'edit') onEdit?.call();
                  if (action == 'delete') onDelete();
                },
                itemBuilder: (context) => [
                  if (onEdit != null)
                    const PopupMenuItem(
                      value: 'edit',
                      child: Row(
                        children: [
                          Icon(Icons.edit_outlined, size: 18),
                          SizedBox(width: 10),
                          Text('Editar cartão'),
                        ],
                      ),
                    ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(
                          Icons.delete_outline_rounded,
                          color: colors.error,
                          size: 18,
                        ),
                        const SizedBox(width: 10),
                        const Text('Excluir cartão'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CashAccountCard extends StatelessWidget {
  const _CashAccountCard({
    required this.account,
    required this.balance,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
  });

  final FinanceAccount account;
  final double balance;
  final VoidCallback onOpen;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final financeColors = FinanceColors.of(context);
    final isCash = account.kind == 'cash';
    final dotColor = resolveAccountDotColor(
      name: account.name,
      isCard: false,
      cardStyle: account.cardStyle,
      brightness: theme.brightness,
    );

    return SaldoMatteCard(
      onTap: onOpen,
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: colors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Icon(
                  isCash
                      ? Icons.payments_outlined
                      : Icons.account_balance_rounded,
                  size: 20,
                  color: dotColor,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      account.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      isCash ? 'Carteira em espécie' : 'Conta bancária',
                      style: TextStyle(
                        fontSize: 12.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              if (onEdit != null)
                IconButton(
                  tooltip: 'Editar ${account.name}',
                  onPressed: onEdit,
                  icon: Icon(
                    Icons.edit_outlined,
                    size: 19,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              PopupMenuButton<String>(
                tooltip: 'Ações de ${account.name}',
                position: PopupMenuPosition.under,
                onSelected: (action) {
                  if (action == 'edit') onEdit?.call();
                  if (action == 'delete') onDelete();
                },
                itemBuilder: (context) => [
                  if (onEdit != null)
                    const PopupMenuItem(
                      value: 'edit',
                      child: Row(
                        children: [
                          Icon(Icons.edit_outlined, size: 18),
                          SizedBox(width: 10),
                          Text('Editar conta'),
                        ],
                      ),
                    ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(
                          Icons.delete_outline_rounded,
                          color: colors.error,
                          size: 18,
                        ),
                        const SizedBox(width: 10),
                        const Text('Excluir conta'),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            'SALDO ATUAL',
            style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
          ),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              money(balance),
              style: SaldoTextStyles.money(
                context,
                fontSize: 24,
                fontWeight: FontWeight.w800,
                color: balance < 0 ? financeColors.expense : colors.onSurface,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountsEmptyState extends StatelessWidget {
  const _AccountsEmptyState({
    required this.onCreate,
    this.title = 'Comece organizando seu dinheiro',
    this.subtitle = 'Adicione sua primeira conta, carteira ou cartão para acompanhar saldos, gastos e faturas em um só lugar.',
    this.buttonLabel = 'Criar conta ou cartão',
  });

  final VoidCallback onCreate;
  final String title, subtitle, buttonLabel;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: colors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Icon(
              Icons.account_balance_wallet_outlined,
              size: 26,
              color: context.accentBlue,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 18),
          FilledButton.icon(
            onPressed: onCreate,
            icon: const Icon(Icons.add_rounded),
            label: Text(buttonLabel),
          ),
        ],
      ),
    );
  }
}

Future<void> accountDialog(
  BuildContext context,
  ValueChanged<FinanceAccount> onSave,
) async {
  final account = await showAccountEditor(context);
  if (account != null) onSave(account);
}

class AccountDetailsPage extends StatefulWidget {
  const AccountDetailsPage({
    super.key,
    required this.account,
    required this.transactions,
    required this.invoiceFor,
    required this.balanceFor,
    required this.onEdit,
    required this.transactionsForMonth,
  });

  final FinanceAccount account;
  final List<FinanceTransaction> transactions;
  final double Function(FinanceAccount, DateTime) invoiceFor;
  final double Function(FinanceAccount) balanceFor;
  final ValueChanged<FinanceTransaction> onEdit;
  final List<FinanceTransaction> Function(DateTime month) transactionsForMonth;

  @override
  State<AccountDetailsPage> createState() => _AccountDetailsPageState();
}

class _AccountDetailsPageState extends State<AccountDetailsPage> {
  DateTime month = monthStart(DateTime.now());

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final monthTransactions = widget.transactionsForMonth(month);
    final items =
        monthTransactions
            .where(
              (item) =>
                  item.accountId == widget.account.id &&
                  sameMonth(
                    item.isCardPayment ? item.date : item.dueDate,
                    month,
                  ),
            )
            .toList()
          ..sort(
            (a, b) => (b.isCardPayment ? b.date : b.dueDate).compareTo(
              a.isCardPayment ? a.date : a.dueDate,
            ),
          );
    final invoice = widget.invoiceFor(widget.account, month);
    final future = widget.transactions
        .where(
          (item) =>
              item.accountId == widget.account.id &&
              item.isExpense &&
              item.dueDate.isAfter(DateTime.now()),
        )
        .fold(0.0, (sum, item) => sum + item.amount);

    return Scaffold(
      appBar: AppBar(title: Text(widget.account.name)),
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          ResponsivePageBody(
            maxWidth: 1000,
            padding: const EdgeInsets.fromLTRB(18, 12, 18, 40),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                MonthSelector(
                  month: month,
                  onChanged: (value) => setState(() => month = value),
                ),
                const SizedBox(height: 14),
                SummaryCard(
                  label: widget.account.isCard
                      ? 'Fatura do mês'
                      : 'Saldo atual',
                  value: money(
                    widget.account.isCard
                        ? invoice
                        : widget.balanceFor(widget.account),
                  ),
                  icon: widget.account.isCard
                      ? Icons.credit_card_rounded
                      : Icons.account_balance_rounded,
                  color: FinanceColors.of(context).income,
                  footer: widget.account.isCard
                      ? '${money(widget.account.limit - future)} de limite disponível'
                      : 'considerando lançamentos pagos',
                  highlighted: true,
                ),
                if (widget.account.isCard) ...[
                  const SizedBox(height: 14),
                  ProjectionCard(
                    transactions: widget.transactions
                        .where((item) => item.accountId == widget.account.id)
                        .toList(),
                    month: month,
                  ),
                ],
                const SizedBox(height: 18),
                Text(
                  widget.account.isCard ? 'Itens da fatura' : 'Movimentações',
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                SaldoMatteCard(
                  padding: const EdgeInsets.all(10),
                  child: items.isEmpty
                      ? Padding(
                          padding: const EdgeInsets.all(18),
                          child: Text(
                            'Nenhum lançamento neste período.',
                            style: TextStyle(color: colors.onSurfaceVariant),
                          ),
                        )
                      : Column(
                          children: [
                            for (var i = 0; i < items.length; i++) ...[
                              if (i > 0)
                                Divider(
                                  height: 1,
                                  color: saldoHairlineBorder(context),
                                ),
                              InkWell(
                                onTap: () => widget.onEdit(items[i]),
                                borderRadius: BorderRadius.circular(10),
                                child: TransactionTile(
                                  item: items[i],
                                  account: widget.account,
                                ),
                              ),
                            ],
                          ],
                        ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

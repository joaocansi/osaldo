import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../domain/models.dart';
import '../widgets/account_editor.dart';
import '../widgets/finance_widgets.dart';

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
  });

  final List<FinanceAccount> accounts;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onAdd, onDelete, onOpen;

  @override
  Widget build(BuildContext context) {
    final nowMonth = monthStart(DateTime.now());
    final cashAccounts = accounts.where((a) => !a.isCard).toList();
    final cards = accounts.where((a) => a.isCard).toList();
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
          maxWidth: 1200,
          child: LayoutBuilder(
            builder: (context, box) {
              final twoCols = box.maxWidth >= 760;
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
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: const Text('Nova'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (accounts.isEmpty)
                    _AccountsEmptyState(
                      onCreate: () => accountDialog(context, onAdd),
                    )
                  else ...[
                    _AccountsOverviewStrip(
                      totalBalance: totalBalance,
                      totalOpenInvoices: totalOpenInvoices,
                      totalAvailableLimit: totalAvailableLimit,
                      hasCards: cards.isNotEmpty,
                    ),
                    const SizedBox(height: 14),
                    if (twoCols)
                      _AccountTwoColumnGrid(
                        accounts: accounts,
                        nowMonth: nowMonth,
                        balanceFor: balanceFor,
                        invoiceSummaryFor: invoiceSummaryFor,
                        availableFor: availableFor,
                        onOpen: onOpen,
                        onDelete: onDelete,
                      )
                    else
                      for (final account in accounts)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _AccountCard(
                            account: account,
                            nowMonth: nowMonth,
                            balanceFor: balanceFor,
                            invoiceSummaryFor: invoiceSummaryFor,
                            availableFor: availableFor,
                            onOpen: onOpen,
                            onDelete: onDelete,
                          ),
                        ),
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

class _AccountsOverviewStrip extends StatelessWidget {
  const _AccountsOverviewStrip({
    required this.totalBalance,
    required this.totalOpenInvoices,
    required this.totalAvailableLimit,
    required this.hasCards,
  });

  final double totalBalance, totalOpenInvoices, totalAvailableLimit;
  final bool hasCards;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    return SurfacePanel(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      radius: 14,
      child: Wrap(
        spacing: 22,
        runSpacing: 10,
        children: [
          _StripMetric(
            label: 'SALDO EM CONTAS',
            value: money(totalBalance),
            color: financeColors.income,
          ),
          if (hasCards) ...[
            _StripMetric(
              label: 'FATURAS EM ABERTO',
              value: money(totalOpenInvoices),
              color: financeColors.expense,
            ),
            _StripMetric(
              label: 'LIMITE DISPONÍVEL',
              value: money(totalAvailableLimit),
              color: Theme.of(context).colorScheme.onSurface,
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
      Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 10)),
      const SizedBox(height: 2),
      Text(
        value,
        style: SaldoTextStyles.money(context, fontSize: 15.5, color: color),
      ),
    ],
  );
}

class _AccountTwoColumnGrid extends StatelessWidget {
  const _AccountTwoColumnGrid({
    required this.accounts,
    required this.nowMonth,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onOpen,
    required this.onDelete,
  });

  final List<FinanceAccount> accounts;
  final DateTime nowMonth;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onOpen, onDelete;

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < accounts.length; i += 2) {
      rows.add(
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: _AccountCard(
                  account: accounts[i],
                  nowMonth: nowMonth,
                  balanceFor: balanceFor,
                  invoiceSummaryFor: invoiceSummaryFor,
                  availableFor: availableFor,
                  onOpen: onOpen,
                  onDelete: onDelete,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: i + 1 < accounts.length
                    ? _AccountCard(
                        account: accounts[i + 1],
                        nowMonth: nowMonth,
                        balanceFor: balanceFor,
                        invoiceSummaryFor: invoiceSummaryFor,
                        availableFor: availableFor,
                        onOpen: onOpen,
                        onDelete: onDelete,
                      )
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

class _AccountCard extends StatelessWidget {
  const _AccountCard({
    required this.account,
    required this.nowMonth,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onOpen,
    required this.onDelete,
  });

  final FinanceAccount account;
  final DateTime nowMonth;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onOpen, onDelete;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final currentInvoice = account.isCard
        ? invoiceSummaryFor(account, nowMonth)
        : null;
    final available = account.isCard ? availableFor(account) : 0.0;
    final usedRatio = account.isCard && account.limit > 0
        ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
        : 0.0;

    return Card(
      child: InkWell(
        onTap: () => onOpen(account),
        onLongPress: () => onDelete(account),
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LayoutBuilder(
                builder: (context, constraints) {
                  final identity = _AccountIdentity(
                    account: account,
                    available: available,
                    showChevron: constraints.maxWidth < 430,
                    onDelete: () => onDelete(account),
                  );
                  final value = _AccountValue(
                    value: account.isCard
                        ? currentInvoice!.remaining
                        : balanceFor(account),
                    label: account.isCard
                        ? currentInvoice!.paidCents > 0
                              ? 'pago ${money(currentInvoice.paid)} de ${money(currentInvoice.total)}'
                              : 'restante da fatura atual'
                        : 'saldo',
                    isExpense: account.isCard && currentInvoice!.remaining > 0,
                  );
                  if (constraints.maxWidth < 430) {
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        identity,
                        const SizedBox(height: 10),
                        Align(alignment: Alignment.centerRight, child: value),
                      ],
                    );
                  }
                  return Row(
                    children: [
                      Expanded(child: identity),
                      const SizedBox(width: 12),
                      value,
                      const SizedBox(width: 4),
                      Icon(
                        Icons.chevron_right_rounded,
                        size: 18,
                        color: colors.onSurfaceVariant,
                      ),
                    ],
                  );
                },
              ),
              if (account.isCard && account.limit > 0) ...[
                const SizedBox(height: 12),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: usedRatio,
                    minHeight: 5,
                    backgroundColor: colors.surfaceContainerHighest,
                    color: usedRatio > .85
                        ? financeColors.expense
                        : colors.primary,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _AccountsEmptyState extends StatelessWidget {
  const _AccountsEmptyState({required this.onCreate});

  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
        child: Column(
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                borderRadius: BorderRadius.circular(18),
              ),
              child: Icon(
                Icons.account_balance_wallet_rounded,
                size: 28,
                color: colors.onPrimaryContainer,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Comece organizando seu dinheiro',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleLarge
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(
              'Adicione sua primeira conta, carteira ou cartão para acompanhar '
              'saldos, gastos e faturas em um só lugar.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium
                  ?.copyWith(color: colors.onSurfaceVariant),
            ),
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onCreate,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Criar conta ou cartão'),
            ),
          ],
        ),
      ),
    );
  }
}

class _AccountIdentity extends StatelessWidget {
  const _AccountIdentity({
    required this.account,
    required this.available,
    required this.showChevron,
    required this.onDelete,
  });

  final FinanceAccount account;
  final double available;
  final bool showChevron;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final badgeColor = account.isCard
        ? colors.primary
        : financeColors.income;
    return Row(
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: badgeColor.withValues(alpha: .16),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            account.isCard
                ? Icons.credit_card_rounded
                : Icons.account_balance_rounded,
            color: badgeColor,
            size: 20,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                account.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Text(
                account.isCard
                    ? 'Fecha dia ${account.closingDay} · vence dia ${account.dueDay}'
                    : 'Conta de saldo',
                style: TextStyle(fontSize: 11, color: colors.onSurfaceVariant),
              ),
              if (account.isCard)
                Text(
                  '${money(available)} de limite disponível',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 10.5,
                    color: financeColors.installment,
                    fontWeight: FontWeight.w600,
                    fontFeatures: SaldoTextStyles.tabularFeatures,
                  ),
                ),
            ],
          ),
        ),
        PopupMenuButton<String>(
          tooltip: 'Ações de ${account.name}',
          position: PopupMenuPosition.under,
          onSelected: (action) {
            if (action == 'delete') onDelete();
          },
          itemBuilder: (context) => [
            PopupMenuItem(
              value: 'delete',
              child: Row(
                children: [
                  Icon(Icons.delete_outline_rounded, color: colors.error),
                  const SizedBox(width: 10),
                  Text(account.isCard ? 'Excluir cartão' : 'Excluir conta'),
                ],
              ),
            ),
          ],
        ),
        if (showChevron) ...[
          const SizedBox(width: 4),
          Icon(
            Icons.chevron_right_rounded,
            size: 18,
            color: colors.onSurfaceVariant,
          ),
        ],
      ],
    );
  }
}

class _AccountValue extends StatelessWidget {
  const _AccountValue({
    required this.value,
    required this.label,
    this.isExpense = false,
  });

  final double value;
  final String label;
  final bool isExpense;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Text(
          money(value),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: SaldoTextStyles.money(
            context,
            fontSize: 16,
            color: isExpense ? financeColors.expense : colors.onSurface,
          ),
        ),
        Text(
          label,
          style: TextStyle(fontSize: 10.5, color: colors.onSurfaceVariant),
        ),
      ],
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
            padding: const EdgeInsets.fromLTRB(18, 10, 18, 40),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                MonthSelector(
                  month: month,
                  onChanged: (value) => setState(() => month = value),
                ),
                const SizedBox(height: 12),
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
                  const SizedBox(height: 12),
                  ProjectionCard(
                    transactions: widget.transactions
                        .where((item) => item.accountId == widget.account.id)
                        .toList(),
                    month: month,
                  ),
                ],
                const SizedBox(height: 16),
                Text(
                  widget.account.isCard ? 'Itens da fatura' : 'Movimentações',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(12),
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
                                    color: colors.outline.withValues(
                                      alpha: .16,
                                    ),
                                  ),
                                InkWell(
                                  onTap: () => widget.onEdit(items[i]),
                                  borderRadius: BorderRadius.circular(12),
                                  child: TransactionTile(
                                    item: items[i],
                                    account: widget.account,
                                  ),
                                ),
                              ],
                            ],
                          ),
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

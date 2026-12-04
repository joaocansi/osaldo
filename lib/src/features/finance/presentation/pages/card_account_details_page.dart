import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../application/finance_controller.dart';
import '../../domain/models.dart';
import '../widgets/finance_widgets.dart';

typedef OpenInvoicePayment = Future<void> Function(
  CardInvoiceSummary summary, {
  FinanceTransaction? editing,
});

class CardAccountDetailsPage extends StatefulWidget {
  const CardAccountDetailsPage({
    super.key,
    required this.account,
    required this.controller,
    required this.onEditPurchase,
    required this.onPay,
    required this.onDeletePayment,
  });

  final FinanceAccount account;
  final FinanceController controller;
  final ValueChanged<FinanceTransaction> onEditPurchase;
  final OpenInvoicePayment onPay;
  final ValueChanged<FinanceTransaction> onDeletePayment;

  @override
  State<CardAccountDetailsPage> createState() => _CardAccountDetailsPageState();
}

class _CardAccountDetailsPageState extends State<CardAccountDetailsPage> {
  DateTime month = monthStart(DateTime.now());

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: widget.controller,
    builder: (context, _) {
      final summary = widget.controller.invoiceSummary(widget.account, month);
      final availableLimit = widget.controller.cardAvailableLimit(
        widget.account,
      );
      final monthTransactions = widget.controller.transactionsForMonth(month);
      final purchases =
          monthTransactions
              .where(
                (item) =>
                    item.accountId == widget.account.id &&
                    item.isExpense &&
                    sameMonth(item.dueDate, month),
              )
              .toList()
            ..sort((a, b) => b.date.compareTo(a.date));
      final projections = widget.controller
          .transactionsForRange(
            monthStart(month),
            DateTime(month.year, month.month + 4, 0),
          )
          .where(
            (item) => item.accountId == widget.account.id && item.isExpense,
          )
          .toList();

      return Scaffold(
        appBar: AppBar(title: Text(widget.account.name)),
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            ResponsivePageBody(
              maxWidth: 1120,
              padding: const EdgeInsets.fromLTRB(18, 10, 18, 40),
              child: LayoutBuilder(
                builder: (context, box) {
                  final wide = box.maxWidth >= 820;
                  final overviewColumn = Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _CardHeroBanner(
                        account: widget.account,
                        summary: summary,
                        availableLimit: availableLimit,
                      ),
                      const SizedBox(height: 12),
                      _InvoiceOverview(summary: summary),
                      if (!summary.isTracked) ...[
                        const SizedBox(height: 12),
                        Card(
                          color: Theme.of(context)
                              .colorScheme
                              .secondaryContainer,
                          child: const Padding(
                            padding: EdgeInsets.all(14),
                            child: Text(
                              'Histórico sem controle de pagamento. O '
                              'acompanhamento deste cartão começa na fatura atual.',
                            ),
                          ),
                        ),
                      ],
                      if (summary.canPay) ...[
                        const SizedBox(height: 12),
                        FilledButton.icon(
                          onPressed: () => widget.onPay(summary),
                          icon: const Icon(
                            Icons.account_balance_wallet_rounded,
                            size: 18,
                          ),
                          label: const Padding(
                            padding: EdgeInsets.symmetric(vertical: 12),
                            child: Text('Pagar fatura'),
                          ),
                        ),
                      ],
                      const SizedBox(height: 12),
                      ProjectionCard(transactions: projections, month: month),
                    ],
                  );

                  final detailsColumn = Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Itens da fatura',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 8),
                      _TransactionSection(
                        emptyMessage: 'Nenhuma compra nesta fatura.',
                        children: purchases
                            .map(
                              (item) => InkWell(
                                onTap: () => widget.onEditPurchase(item),
                                borderRadius: BorderRadius.circular(12),
                                child: TransactionTile(
                                  item: item,
                                  account: widget.account,
                                ),
                              ),
                            )
                            .toList(),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Pagamentos',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 8),
                      _TransactionSection(
                        emptyMessage: 'Nenhum pagamento registrado.',
                        children: summary.payments
                            .map(
                              (payment) => _PaymentTile(
                                payment: payment,
                                source: widget.controller.accounts
                                    .where(
                                      (account) =>
                                          account.id == payment.accountId,
                                    )
                                    .firstOrNull,
                                onEdit: () =>
                                    widget.onPay(summary, editing: payment),
                                onDelete: () => widget.onDeletePayment(payment),
                              ),
                            )
                            .toList(),
                      ),
                    ],
                  );

                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      MonthSelector(
                        month: month,
                        onChanged: (value) => setState(() => month = value),
                      ),
                      const SizedBox(height: 14),
                      if (wide)
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(flex: 5, child: overviewColumn),
                            const SizedBox(width: 16),
                            Expanded(flex: 6, child: detailsColumn),
                          ],
                        )
                      else ...[
                        overviewColumn,
                        const SizedBox(height: 18),
                        detailsColumn,
                      ],
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      );
    },
  );
}

class _CardHeroBanner extends StatelessWidget {
  const _CardHeroBanner({
    required this.account,
    required this.summary,
    required this.availableLimit,
  });

  final FinanceAccount account;
  final CardInvoiceSummary summary;
  final double availableLimit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final usedRatio = account.limit > 0
        ? ((account.limit - availableLimit) / account.limit).clamp(0.0, 1.0)
        : 0.0;
    final statusColor = _statusColor(context, summary.status);
    final brandLabel = account.cardBrandDisplay.isNotEmpty
        ? account.cardBrandDisplay
        : 'Cartão de crédito';
    final maskedDigits = account.lastFourDigits != null
        ? ' · •••• ${account.lastFourDigits!}'
        : '';

    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: colors.primary.withValues(alpha: .42)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: dark
                      ? const [Color(0xff132E24), Color(0xff23523E)]
                      : const [
                          SaldoBrandColors.forestDeep,
                          SaldoBrandColors.moss,
                        ],
                ),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          '$brandLabel$maskedDigits',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: SaldoBrandColors.beige50.withValues(
                              alpha: .9,
                            ),
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusPill(
                        cardInvoiceStatusLabel(summary.status),
                        SaldoBrandColors.white,
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Restante da fatura',
                    style: TextStyle(
                      fontSize: 13,
                      color: SaldoBrandColors.beige50.withValues(alpha: .82),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    money(summary.remaining),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 28,
                      color: SaldoBrandColors.white,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${money(availableLimit)} de limite disponível',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: SaldoBrandColors.sageBorder,
                      fontFeatures: SaldoTextStyles.tabularFeatures,
                    ),
                  ),
                ],
              ),
            ),
            if (account.limit > 0) ...[
              const SizedBox(height: 14),
              ClipRRect(
                borderRadius: BorderRadius.circular(99),
                child: LinearProgressIndicator(
                  value: usedRatio,
                  minHeight: 8,
                  backgroundColor: colors.surfaceContainerHighest,
                  color: usedRatio > .85
                      ? FinanceColors.of(context).expense
                      : statusColor,
                ),
              ),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '${(usedRatio * 100).round()}% do limite usado',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 12.5),
                  ),
                  Text(
                    'Limite ${money(account.limit)}',
                    style: SaldoTextStyles.monoMeta(context, fontSize: 12.5),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _InvoiceOverview extends StatelessWidget {
  const _InvoiceOverview({required this.summary});

  final CardInvoiceSummary summary;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: _OverviewValue(label: 'Total', value: summary.total),
              ),
              Expanded(
                child: _OverviewValue(label: 'Pago', value: summary.paid),
              ),
              Expanded(
                child: _OverviewValue(
                  label: 'Restante',
                  value: summary.remaining,
                ),
              ),
            ],
          ),
          const Divider(height: 22),
          Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              _InfoChip(
                icon: Icons.lock_clock_rounded,
                label: 'Fecha em ${shortDate(summary.closingDate)}',
              ),
              _InfoChip(
                icon: Icons.event_rounded,
                label: 'Vence em ${shortDate(summary.dueDate)}',
              ),
              _InfoChip(
                icon: Icons.info_outline_rounded,
                label: cardInvoiceStatusLabel(summary.status),
                color: _statusColor(context, summary.status),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _OverviewValue extends StatelessWidget {
  const _OverviewValue({required this.label, required this.value});

  final String label;
  final double value;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        label,
        style: TextStyle(
          fontSize: 11,
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
      const SizedBox(height: 3),
      Text(
        money(value),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: SaldoTextStyles.money(context, fontSize: 14.5),
      ),
    ],
  );
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.icon, required this.label, this.color});

  final IconData icon;
  final String label;
  final Color? color;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: (color ?? Theme.of(context).colorScheme.primary).withValues(
        alpha: .1,
      ),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: color),
        const SizedBox(width: 5),
        Text(
          label,
          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
        ),
      ],
    ),
  );
}

class _TransactionSection extends StatelessWidget {
  const _TransactionSection({
    required this.emptyMessage,
    required this.children,
  });

  final String emptyMessage;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: children.isEmpty
            ? Padding(
                padding: const EdgeInsets.all(18),
                child: Text(
                  emptyMessage,
                  style: TextStyle(color: colors.onSurfaceVariant),
                ),
              )
            : Column(
                children: [
                  for (var i = 0; i < children.length; i++) ...[
                    if (i > 0)
                      Divider(
                        height: 1,
                        color: colors.outline.withValues(alpha: .16),
                      ),
                    children[i],
                  ],
                ],
              ),
      ),
    );
  }
}

class _PaymentTile extends StatelessWidget {
  const _PaymentTile({
    required this.payment,
    required this.source,
    required this.onEdit,
    required this.onDelete,
  });

  final FinanceTransaction payment;
  final FinanceAccount? source;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) => ListTile(
    dense: true,
    contentPadding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
    leading: Container(
      width: 36,
      height: 36,
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.primary.withValues(alpha: .14),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Icon(
        Icons.account_balance_wallet_rounded,
        color: Theme.of(context).colorScheme.primary,
        size: 18,
      ),
    ),
    title: const Text(
      'Pagamento de fatura',
      style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
    ),
    subtitle: Text(
      '${source?.name ?? 'Conta removida'} · ${shortDate(payment.date)}',
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: const TextStyle(fontSize: 11),
    ),
    trailing: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          money(payment.amount),
          style: SaldoTextStyles.money(context, fontSize: 13),
        ),
        PopupMenuButton<String>(
          tooltip: 'Ações do pagamento',
          onSelected: (action) {
            if (action == 'edit') onEdit();
            if (action == 'delete') onDelete();
          },
          itemBuilder: (context) => const [
            PopupMenuItem(value: 'edit', child: Text('Editar pagamento')),
            PopupMenuItem(value: 'delete', child: Text('Estornar pagamento')),
          ],
        ),
      ],
    ),
  );
}

String cardInvoiceStatusLabel(CardInvoiceStatus status) => switch (status) {
  CardInvoiceStatus.untracked => 'Histórico não rastreado',
  CardInvoiceStatus.open => 'Fatura aberta',
  CardInvoiceStatus.closed => 'Fatura fechada',
  CardInvoiceStatus.partiallyPaid => 'Parcialmente paga',
  CardInvoiceStatus.paid => 'Fatura paga',
  CardInvoiceStatus.overdue => 'Fatura vencida',
};

Color _statusColor(BuildContext context, CardInvoiceStatus status) =>
    switch (status) {
      CardInvoiceStatus.paid => Theme.of(context).colorScheme.primary,
      CardInvoiceStatus.overdue => Theme.of(context).colorScheme.error,
      CardInvoiceStatus.partiallyPaid => FinanceColors.of(context).warning,
      CardInvoiceStatus.untracked => Theme.of(
        context,
      ).colorScheme.onSurfaceVariant,
      _ => Theme.of(context).colorScheme.tertiary,
    };

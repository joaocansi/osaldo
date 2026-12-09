import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';
import 'accounts_shared_widgets.dart';

class MobileWalletCardsView extends StatelessWidget {
  const MobileWalletCardsView({
    super.key,
    required this.cards,
    required this.selected,
    required this.activeMonth,
    required this.totalOpenInvoices,
    required this.totalAvailableLimit,
    required this.transactions,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onCreateCard,
    required this.onSelectCard,
    required this.onOpenCard,
    this.onEditCard,
  });

  final List<FinanceAccount> cards;
  final FinanceAccount? selected;
  final DateTime activeMonth;
  final double totalOpenInvoices;
  final double totalAvailableLimit;
  final List<FinanceTransaction> transactions;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final VoidCallback onCreateCard;
  final ValueChanged<String> onSelectCard;
  final ValueChanged<FinanceAccount> onOpenCard;
  final ValueChanged<FinanceAccount>? onEditCard;

  @override
  Widget build(BuildContext context) {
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
              onPressed: onCreateCard,
              icon: const Icon(Icons.add_rounded, size: 17),
              label: const Text('Novo'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (cards.isEmpty)
          AccountsEmptyState(
            title: 'Nenhum cartão cadastrado',
            subtitle: 'Adicione seu cartão para acompanhar faturas e limites no baralho.',
            buttonLabel: 'Adicionar cartão',
            onCreate: onCreateCard,
          )
        else ...[
          SizedBox(
            height: 226 + (ordered.length - 1) * 48.0,
            child: Stack(
              children: [
                for (var i = 0; i < ordered.length; i++)
                  Positioned(
                    top: i * 48.0,
                    left: 0,
                    right: 0,
                    child: WalletStackedCard(
                      account: ordered[i],
                      invoice: invoiceSummaryFor(ordered[i], activeMonth),
                      available: availableFor(ordered[i]),
                      chargesCount: transactions
                          .where(
                            (t) =>
                                sameMonth(t.dueDate, activeMonth) &&
                                t.accountId == ordered[i].id &&
                                t.isExpense,
                          )
                          .length,
                      isFront: i == ordered.length - 1,
                      onTap: () {
                        if (i == ordered.length - 1) {
                          onOpenCard(ordered[i]);
                        } else {
                          onSelectCard(ordered[i].id);
                        }
                      },
                    ),
                  ),
              ],
            ),
          ),
          if (selected != null) ...[
            const SizedBox(height: 16),
            _SelectedWalletCardSummary(
              selected: selected!,
              activeMonth: activeMonth,
              invoice: invoiceSummaryFor(selected!, activeMonth),
              available: availableFor(selected!),
              transactions: transactions,
              onOpen: () => onOpenCard(selected!),
              onEdit: onEditCard == null ? null : () => onEditCard!(selected!),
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
}

class _SelectedWalletCardSummary extends StatelessWidget {
  const _SelectedWalletCardSummary({
    required this.selected,
    required this.activeMonth,
    required this.invoice,
    required this.available,
    required this.transactions,
    required this.onOpen,
    this.onEdit,
  });

  final FinanceAccount selected;
  final DateTime activeMonth;
  final CardInvoiceSummary invoice;
  final double available;
  final List<FinanceTransaction> transactions;
  final VoidCallback onOpen;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final usedRatio = selected.limit > 0
        ? ((selected.limit - available) / selected.limit).clamp(0.0, 1.0)
        : 0.0;
    final charges =
        transactions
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
              StatusPill('Vence dia ${selected.dueDay}', context.accentBlue),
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
                color: usedRatio > .85 ? context.accentRed : context.accentBlue,
              ),
            ),
            const SizedBox(height: 14),
          ],
          if (charges.isNotEmpty) ...[
            Text(
              'PRINCIPAIS COMPRAS',
              style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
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
                  onPressed: onEdit,
                  child: const Text('Editar'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 2,
                child: FilledButton(
                  onPressed: onOpen,
                  child: Text(
                    invoice.remaining > 0 ? 'Ver / pagar fatura' : 'Ver fatura',
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class WalletStackedCard extends StatelessWidget {
  const WalletStackedCard({
    super.key,
    required this.account,
    required this.invoice,
    required this.available,
    required this.isFront,
    required this.onTap,
    this.chargesCount = 0,
  });

  final FinanceAccount account;
  final CardInvoiceSummary invoice;
  final double available;
  final bool isFront;
  final VoidCallback onTap;
  final int chargesCount;

  String _invoiceStatusLabel(CardInvoiceStatus status) => switch (status) {
    CardInvoiceStatus.paid => 'Paga',
    CardInvoiceStatus.partiallyPaid => 'Parcial',
    CardInvoiceStatus.closed => 'Fechada',
    CardInvoiceStatus.overdue => 'Vencida',
    CardInvoiceStatus.open => 'Aberta',
    CardInvoiceStatus.untracked => 'Aberta',
  };

  @override
  Widget build(BuildContext context) {
    final cardTheme = resolveCardVisualTheme(
      name: account.name,
      cardStyle: account.cardStyle,
    );
    final brand = account.cardBrandDisplay;
    final digits = account.lastFourDigits != null
        ? '•••• ${account.lastFourDigits}'
        : '';
    final brandAndDigits = [
      if (brand.isNotEmpty) brand,
      if (digits.isNotEmpty) digits,
    ].join(' ');
    final usedRatio = account.limit > 0
        ? ((account.limit - available) / account.limit).clamp(0.0, 1.0)
        : 0.0;
    final usedPercent = (usedRatio * 100).round();
    final subtleCircle = cardTheme.isLightSurface
        ? Colors.black.withValues(alpha: .06)
        : Colors.white.withValues(alpha: cardTheme.isBlackTier ? .07 : .09);
    final badgeBg = cardTheme.isLightSurface
        ? Colors.black.withValues(alpha: .10)
        : Colors.white.withValues(alpha: .14);

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        height: 214,
        clipBehavior: Clip.antiAlias,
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
        child: Stack(
          children: [
            Positioned(
              right: -26,
              top: -30,
              child: Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: subtleCircle,
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    spacing: 8,
                    children: [
                      Expanded(
                        child: Row(
                          spacing: 6,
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
                            if (cardTheme.isBlackTier)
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
                        ),
                      ),
                      Flexible(
                        child: Text(
                          isFront ? brandAndDigits : money(invoice.remaining),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: cardTheme.foregroundColor.withValues(
                              alpha: .92,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    spacing: 8,
                    children: [
                      Container(
                        width: 28,
                        height: 20,
                        decoration: BoxDecoration(
                          color: cardTheme.chipColor,
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(
                            color: cardTheme.foregroundColor.withValues(
                              alpha: .30,
                            ),
                            width: .8,
                          ),
                        ),
                      ),
                      Icon(
                        Icons.wifi_rounded,
                        size: 14,
                        color: cardTheme.foregroundColor.withValues(alpha: .72),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: badgeBg,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          _invoiceStatusLabel(invoice.status),
                          style: TextStyle(
                            color: cardTheme.foregroundColor,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      Expanded(
                        child: Text(
                          'Fecha ${account.closingDay} · Vence ${account.dueDay}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.right,
                          style: TextStyle(
                            color: cardTheme.secondaryForegroundColor,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const Spacer(),
                  if (account.limit > 0) ...[
                    Row(
                      spacing: 8,
                      children: [
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(99),
                            child: LinearProgressIndicator(
                              value: usedRatio,
                              minHeight: 4,
                              backgroundColor: cardTheme.foregroundColor
                                  .withValues(alpha: .16),
                              color: usedRatio > .85
                                  ? const Color(0xffFCA5A5)
                                  : (cardTheme.accentColor ??
                                        cardTheme.foregroundColor),
                            ),
                          ),
                        ),
                        Text(
                          chargesCount > 0
                              ? '$usedPercent% · $chargesCount ${chargesCount == 1 ? 'compra' : 'compras'}'
                              : '$usedPercent% usado',
                          style: TextStyle(
                            color: cardTheme.secondaryForegroundColor,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            fontFeatures: SaldoTextStyles.tabularFeatures,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                  ],
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    spacing: 10,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 1,
                          children: [
                            Text(
                              invoice.paidCents > 0
                                  ? 'Restante da fatura'
                                  : 'Fatura atual',
                              style: TextStyle(
                                color: cardTheme.secondaryForegroundColor,
                                fontSize: 11.5,
                              ),
                            ),
                            FittedBox(
                              fit: BoxFit.scaleDown,
                              alignment: Alignment.centerLeft,
                              child: Text(
                                money(invoice.remaining),
                                style: SaldoTextStyles.money(
                                  context,
                                  fontSize: 23,
                                  fontWeight: FontWeight.w800,
                                  color: cardTheme.foregroundColor,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        spacing: 1,
                        children: [
                          Text(
                            account.limit > 0
                                ? 'Livre de ${compactMoney(account.limit)}'
                                : 'Disponível',
                            style: TextStyle(
                              color: cardTheme.secondaryForegroundColor,
                              fontSize: 10.5,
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
          ],
        ),
      ),
    );
  }
}

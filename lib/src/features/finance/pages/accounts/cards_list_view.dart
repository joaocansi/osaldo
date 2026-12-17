import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../../../ui/widgets/primitives.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';
import 'accounts_shared_widgets.dart';

/// Glanceable, compact Option 2 credit cards view for Desktop and Mobile.
/// Shows invoice, two-tone limit breakdown (current invoice vs. future
/// installments), cycle, urgency/best-day cues, month navigation, and
/// contextual Pay action without requiring clicks.
class CardsListView extends StatelessWidget {
  const CardsListView({
    super.key,
    required this.summary,
    required this.month,
    required this.onCreateCard,
    required this.onOpenCard,
    required this.onDeleteCard,
    this.onMonth,
    this.onEditCard,
    this.onPayCard,
  });

  final CreditCardsSummary summary;
  final DateTime month;
  final ValueChanged<DateTime>? onMonth;
  final VoidCallback onCreateCard;
  final ValueChanged<FinanceAccount> onOpenCard;
  final ValueChanged<FinanceAccount> onDeleteCard;
  final ValueChanged<FinanceAccount>? onEditCard;
  final void Function(FinanceAccount card, CardInvoiceSummary invoice)?
  onPayCard;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 780;
        final listContent = ListView(
          padding: EdgeInsets.zero,
          children: [
            ResponsivePageBody(
              maxWidth: 1180,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: wide ? 16 : 12,
                children: [
                  if (wide)
                    Row(
                      spacing: 10,
                      children: [
                        Expanded(
                          child: Text(
                            'Cartões de crédito',
                            style: Theme.of(context).textTheme.headlineSmall,
                          ),
                        ),
                        if (onMonth != null)
                          MonthSelector(
                            month: month,
                            compact: true,
                            onChanged: onMonth!,
                          ),
                        FilledButton.icon(
                          onPressed: onCreateCard,
                          icon: const Icon(Icons.add_rounded, size: 18),
                          label: const Text('Novo cartão'),
                        ),
                      ],
                    )
                  else
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 10,
                      children: [
                        Row(
                          spacing: 8,
                          children: [
                            Expanded(
                              child: Text(
                                'Cartões',
                                style: Theme.of(context)
                                    .textTheme
                                    .headlineSmall,
                              ),
                            ),
                            if (onMonth != null)
                              MonthSelector(
                                month: month,
                                compact: true,
                                onChanged: onMonth!,
                              ),
                          ],
                        ),
                        Align(
                          alignment: Alignment.centerRight,
                          child: FilledButton.icon(
                            onPressed: onCreateCard,
                            icon: const Icon(Icons.add_rounded, size: 18),
                            label: const Text('Novo cartão'),
                          ),
                        ),
                      ],
                    ),
                  if (summary.overviews.isEmpty)
                    AccountsEmptyState(
                      title: 'Nenhum cartão de crédito cadastrado',
                      subtitle:
                          'Adicione seus cartões para acompanhar faturas, '
                          'limite disponível e parcelas em um só lugar.',
                      buttonLabel: 'Adicionar cartão',
                      onCreate: onCreateCard,
                    )
                  else ...[
                    _CardsKpiStrip(summary: summary, wide: wide),
                    SaldoMatteCard(
                      padding: EdgeInsets.zero,
                      child: SaldoDividedList(
                        children: [
                          for (final item in summary.overviews)
                            wide
                                ? _DesktopCardRow(
                                    overview: item,
                                    onOpen: () => onOpenCard(item.card),
                                    onPay: onPayCard == null
                                        ? null
                                        : () => onPayCard!(
                                            item.card,
                                            item.invoice,
                                          ),
                                    onEdit: onEditCard == null
                                        ? null
                                        : () => onEditCard!(item.card),
                                    onDelete: () => onDeleteCard(item.card),
                                  )
                                : _MobileCardRow(
                                    overview: item,
                                    onOpen: () => onOpenCard(item.card),
                                    onPay: onPayCard == null
                                        ? null
                                        : () => onPayCard!(
                                            item.card,
                                            item.invoice,
                                          ),
                                    onEdit: onEditCard == null
                                        ? null
                                        : () => onEditCard!(item.card),
                                    onDelete: () => onDeleteCard(item.card),
                                  ),
                        ],
                      ),
                    ),
                    if (wide)
                      Text(
                        'Clique em qualquer cartão para abrir o detalhamento da fatura.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 12,
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ],
              ),
            ),
          ],
        );

        if (!wide) return listContent;
        return Column(
          children: [
            Expanded(child: listContent),
            const DesktopKeyboardFooter(
              hints: [
                (keys: '1–8', label: 'Seções'),
                (keys: 'Ctrl N', label: 'Nova compra'),
                (keys: 'Ctrl K', label: 'Comandos'),
              ],
              trailingText: 'Barra de limite: fatura atual + parcelas futuras',
            ),
          ],
        );
      },
    );
  }
}

class _CardsKpiStrip extends StatelessWidget {
  const _CardsKpiStrip({required this.summary, required this.wide});

  final CreditCardsSummary summary;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final pct = (summary.overallUsageRatio * 100).toStringAsFixed(1);
    final count = summary.overviews.length;
    final countLabel = count == 1 ? '1 cartão ativo' : '$count cartões ativos';

    if (!wide) {
      return Row(
        spacing: 10,
        children: [
          Expanded(
            child: _KpiTile(
              label: 'FATURAS DO MÊS',
              value: money(summary.totalOpenInvoices),
              subtitle: countLabel,
            ),
          ),
          Expanded(
            child: _KpiTile(
              label: 'LIMITE LIVRE',
              value: compactMoney(summary.totalAvailableLimit),
              valueColor: financeColors.income,
              subtitle: '$pct% usado',
            ),
          ),
        ],
      );
    }

    return Row(
      spacing: 10,
      children: [
        Expanded(
          child: _KpiTile(
            label: 'FATURAS EM ABERTO',
            value: money(summary.totalOpenInvoices),
            subtitle: countLabel,
          ),
        ),
        Expanded(
          child: _KpiTile(
            label: 'TOTAL COMPROMETIDO',
            value: money(summary.totalCommitted),
            subtitle: 'Inclui parcelas futuras',
          ),
        ),
        Expanded(
          child: _KpiTile(
            label: 'LIMITE DISPONÍVEL',
            value: money(summary.totalAvailableLimit),
            valueColor: financeColors.income,
            subtitle: 'de ${compactMoney(summary.totalLimit)} total',
          ),
        ),
        Expanded(
          child: _KpiTile(
            label: 'USO GERAL',
            value: '$pct%',
            valueColor: context.accentBlue,
            progressValue: summary.overallUsageRatio,
          ),
        ),
      ],
    );
  }
}

class _KpiTile extends StatelessWidget {
  const _KpiTile({
    required this.label,
    required this.value,
    this.subtitle,
    this.valueColor,
    this.progressValue,
  });

  final String label;
  final String value;
  final String? subtitle;
  final Color? valueColor;
  final double? progressValue;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 3,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: SaldoTextStyles.kicker(context, fontSize: 10),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: SaldoTextStyles.money(
                context,
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: valueColor ?? colors.onSurface,
              ),
            ),
          ),
          if (progressValue != null)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: SaldoProgressBar(
                value: progressValue!,
                color: valueColor ?? context.accentBlue,
                height: 5,
              ),
            )
          else if (subtitle != null)
            Text(
              subtitle!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(fontSize: 11, color: colors.onSurfaceVariant),
            ),
        ],
      ),
    );
  }
}

class _DesktopCardRow extends StatelessWidget {
  const _DesktopCardRow({
    required this.overview,
    required this.onOpen,
    required this.onDelete,
    this.onPay,
    this.onEdit,
  });

  final CreditCardOverview overview;
  final VoidCallback onOpen;
  final VoidCallback onDelete;
  final VoidCallback? onPay;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final card = overview.card;
    final accent = _usageColor(context, overview.usedPercent);

    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        child: Row(
          spacing: 18,
          children: [
            SizedBox(
              width: 264,
              child: Row(
                spacing: 12,
                children: [
                  _MiniCardThumb(card: card, width: 60, height: 38),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 4,
                      children: [
                        Text(
                          card.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            _InvoiceStatusChip(status: overview.invoice.status),
                            if (overview.urgencyLabel != null &&
                                overview.urgencyLevel !=
                                    CardUrgencyLevel.overdue)
                              _UrgencyBadge(
                                label: overview.urgencyLabel!,
                                level: overview.urgencyLevel,
                              ),
                            Text(
                              'Fecha ${card.closingDay} · Vence ${card.dueDay}',
                              style: TextStyle(
                                fontSize: 11,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 5,
                children: [
                  Row(
                    spacing: 8,
                    children: [
                      Expanded(
                        child: Text.rich(
                          TextSpan(
                            style: TextStyle(
                              fontSize: 11.5,
                              color: colors.onSurfaceVariant,
                            ),
                            children: [
                              const TextSpan(text: 'Usado '),
                              TextSpan(
                                text: compactMoney(overview.usedTotal),
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: colors.onSurface,
                                  fontFeatures: SaldoTextStyles.tabularFeatures,
                                ),
                              ),
                              const TextSpan(text: ' · Livre '),
                              TextSpan(
                                text: compactMoney(overview.availableLimit),
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: financeColors.income,
                                  fontFeatures: SaldoTextStyles.tabularFeatures,
                                ),
                              ),
                            ],
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Text(
                        '${overview.usedPercent}% de ${compactMoney(card.limit)}',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: accent,
                        ),
                      ),
                    ],
                  ),
                  _TwoToneLimitBar(
                    currentRatio: overview.currentInvoiceRatio,
                    futureRatio: overview.futureInstallmentsRatio,
                    primaryColor: accent,
                  ),
                  Text(
                    overview.chargeCount == 0
                        ? 'Nenhuma compra neste ciclo'
                        : overview.chargeCount == 1
                        ? '1 compra neste ciclo'
                        : '${overview.chargeCount} compras neste ciclo',
                    style: TextStyle(
                      fontSize: 11,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(
              width: 130,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                spacing: 2,
                children: [
                  Text(
                    'FATURA ATUAL',
                    style: SaldoTextStyles.kicker(context, fontSize: 9.5),
                  ),
                  Text(
                    money(overview.invoice.remaining),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 16.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
              ),
            ),
            ConstrainedBox(
              constraints: const BoxConstraints(minWidth: 112),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.end,
                spacing: 4,
                children: [
                  if (overview.canPay && onPay != null)
                    FilledButton.tonal(
                      onPressed: onPay,
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(0, 32),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                      ),
                      child: const Text(
                        'Pagar',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    )
                  else
                    Icon(
                      Icons.chevron_right_rounded,
                      size: 20,
                      color: colors.onSurfaceVariant,
                    ),
                  _CardOverflowMenu(onEdit: onEdit, onDelete: onDelete),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MobileCardRow extends StatelessWidget {
  const _MobileCardRow({
    required this.overview,
    required this.onOpen,
    required this.onDelete,
    this.onPay,
    this.onEdit,
  });

  final CreditCardOverview overview;
  final VoidCallback onOpen;
  final VoidCallback onDelete;
  final VoidCallback? onPay;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final card = overview.card;
    final accent = _usageColor(context, overview.usedPercent);

    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 13, 10, 13),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 9,
          children: [
            Row(
              spacing: 10,
              children: [
                _MiniCardThumb(card: card, width: 48, height: 32),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 3,
                    children: [
                      Text(
                        card.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Wrap(
                        spacing: 5,
                        runSpacing: 3,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          _InvoiceStatusChip(status: overview.invoice.status),
                          if (overview.urgencyLabel != null &&
                              overview.urgencyLevel != CardUrgencyLevel.overdue)
                            _UrgencyBadge(
                              label: overview.urgencyLabel!,
                              level: overview.urgencyLevel,
                            ),
                          Text(
                            'Fecha ${card.closingDay} · Vence ${card.dueDay}',
                            style: TextStyle(
                              fontSize: 10.5,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  spacing: 1,
                  children: [
                    Text(
                      'FATURA',
                      style: SaldoTextStyles.kicker(context, fontSize: 9),
                    ),
                    Text(
                      money(overview.invoice.remaining),
                      style: SaldoTextStyles.money(
                        context,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
                _CardOverflowMenu(onEdit: onEdit, onDelete: onDelete),
              ],
            ),
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: Column(
                spacing: 4,
                children: [
                  Row(
                    spacing: 8,
                    children: [
                      Expanded(
                        child: Text.rich(
                          TextSpan(
                            style: TextStyle(
                              fontSize: 11,
                              color: colors.onSurfaceVariant,
                            ),
                            children: [
                              const TextSpan(text: 'Usado '),
                              TextSpan(
                                text: compactMoney(overview.usedTotal),
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: colors.onSurface,
                                  fontFeatures: SaldoTextStyles.tabularFeatures,
                                ),
                              ),
                              const TextSpan(text: ' · Livre '),
                              TextSpan(
                                text: compactMoney(overview.availableLimit),
                                style: TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: financeColors.income,
                                  fontFeatures: SaldoTextStyles.tabularFeatures,
                                ),
                              ),
                            ],
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Text(
                        '${overview.usedPercent}%',
                        style: SaldoTextStyles.monoMeta(
                          context,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: accent,
                        ),
                      ),
                    ],
                  ),
                  _TwoToneLimitBar(
                    currentRatio: overview.currentInvoiceRatio,
                    futureRatio: overview.futureInstallmentsRatio,
                    primaryColor: accent,
                    height: 5,
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      overview.chargeCount == 0
                          ? 'Ver fatura →'
                          : '${overview.chargeCount} compras · Ver fatura →',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ),
                  if (overview.canPay && onPay != null)
                    FilledButton.tonal(
                      onPressed: onPay,
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(0, 30),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                      ),
                      child: const Text(
                        'Pagar',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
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

class _MiniCardThumb extends StatelessWidget {
  const _MiniCardThumb({
    required this.card,
    required this.width,
    required this.height,
  });

  final FinanceAccount card;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    final theme = resolveCardVisualTheme(
      name: card.name,
      cardStyle: card.cardStyle,
    );
    final last4 = card.lastFourDigits ?? '';
    return Container(
      width: width,
      height: height,
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: theme.gradientColors,
        ),
        borderRadius: BorderRadius.circular(7),
        border: Border.all(color: Colors.white.withValues(alpha: .16)),
      ),
      child: Stack(
        children: [
          Positioned(
            top: 0,
            left: 0,
            child: Container(
              width: 10,
              height: 7,
              decoration: BoxDecoration(
                color: theme.foregroundColor.withValues(alpha: .35),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          if (last4.isNotEmpty)
            Positioned(
              right: 0,
              bottom: 0,
              child: Text(
                '••$last4',
                style: TextStyle(
                  fontSize: 8.5,
                  height: 1.0,
                  fontWeight: FontWeight.w700,
                  color: theme.foregroundColor.withValues(alpha: .9),
                  fontFeatures: SaldoTextStyles.tabularFeatures,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _TwoToneLimitBar extends StatelessWidget {
  const _TwoToneLimitBar({
    required this.currentRatio,
    required this.futureRatio,
    required this.primaryColor,
    this.height = 6,
  });

  final double currentRatio;
  final double futureRatio;
  final Color primaryColor;
  final double height;

  @override
  Widget build(BuildContext context) {
    final dark = context.isDarkMode;
    final trackColor = dark
        ? Colors.white.withValues(alpha: .08)
        : const Color(0xffE2E5EB);
    final current = currentRatio.clamp(0.0, 1.0);
    final future = futureRatio.clamp(0.0, 1.0 - current);

    return ClipRRect(
      borderRadius: BorderRadius.circular(99),
      child: LayoutBuilder(
        builder: (_, box) {
          final w = box.maxWidth;
          final currentW = w * current;
          final futureW = w * future;
          return Container(
            height: height,
            width: w,
            color: trackColor,
            child: Row(
              children: [
                if (currentW > 0)
                  Container(
                    width: currentW,
                    height: height,
                    color: primaryColor,
                  ),
                if (futureW > 0)
                  Container(
                    width: futureW,
                    height: height,
                    color: primaryColor.withValues(alpha: .42),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _InvoiceStatusChip extends StatelessWidget {
  const _InvoiceStatusChip({required this.status});

  final CardInvoiceStatus status;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final (label, color) = switch (status) {
      CardInvoiceStatus.paid => ('Paga', financeColors.income),
      CardInvoiceStatus.partiallyPaid => ('Parcial', financeColors.warning),
      CardInvoiceStatus.closed => ('Fechada', financeColors.warning),
      CardInvoiceStatus.overdue => ('Vencida', financeColors.expense),
      CardInvoiceStatus.open => ('Aberta', context.accentBlue),
      CardInvoiceStatus.untracked => (
        'Sem fatura',
        Theme.of(context).colorScheme.onSurfaceVariant,
      ),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .15),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

class _UrgencyBadge extends StatelessWidget {
  const _UrgencyBadge({required this.label, required this.level});

  final String label;
  final CardUrgencyLevel level;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final color = switch (level) {
      CardUrgencyLevel.overdue => financeColors.expense,
      CardUrgencyLevel.dueSoon => financeColors.warning,
      CardUrgencyLevel.bestDay => financeColors.income,
      CardUrgencyLevel.none => Theme.of(context).colorScheme.onSurfaceVariant,
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .14),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

class _CardOverflowMenu extends StatelessWidget {
  const _CardOverflowMenu({this.onEdit, required this.onDelete});

  final VoidCallback? onEdit;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 32,
    height: 32,
    child: PopupMenuButton<String>(
      padding: EdgeInsets.zero,
      icon: Icon(
        Icons.more_vert_rounded,
        size: 18,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
      onSelected: (value) {
        if (value == 'edit') onEdit?.call();
        if (value == 'delete') onDelete();
      },
      itemBuilder: (_) => [
        if (onEdit != null)
          const PopupMenuItem(value: 'edit', child: Text('Editar cartão')),
        const PopupMenuItem(value: 'delete', child: Text('Excluir cartão')),
      ],
    ),
  );
}

Color _usageColor(BuildContext context, int percent) {
  final financeColors = FinanceColors.of(context);
  if (percent >= 80) return financeColors.expense;
  if (percent >= 55) return financeColors.warning;
  return context.accentBlue;
}

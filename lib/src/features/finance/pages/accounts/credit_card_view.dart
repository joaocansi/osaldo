import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../../../ui/widgets/saldo_mark.dart';
import '../../widgets/card_visual_themes.dart';

class CreditCardView extends StatelessWidget {
  const CreditCardView({
    super.key,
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

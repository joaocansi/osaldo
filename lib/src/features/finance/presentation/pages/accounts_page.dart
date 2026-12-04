import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import '../widgets/account_editor.dart';
import '../widgets/card_visual_themes.dart';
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
    this.onEdit,
  });

  final List<FinanceAccount> accounts;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<FinanceAccount> onAdd, onDelete, onOpen;
  final ValueChanged<FinanceAccount>? onEdit;

  Future<void> _editAccount(
    BuildContext context,
    FinanceAccount account,
  ) async {
    final handler = onEdit;
    if (handler == null) return;
    final updated = await showAccountEditor(context, editing: account);
    if (updated != null) handler(updated);
  }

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
                    _AccountsEmptyState(
                      onCreate: () => accountDialog(context, onAdd),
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
        Icon(icon, size: 19, color: colors.primary),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 17.5,
              fontWeight: FontWeight.w700,
              color: colors.onSurface,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
          decoration: BoxDecoration(
            color: colors.primaryContainer,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text(
            '$count',
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: colors.onPrimaryContainer,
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
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 18),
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
      Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 12)),
      const SizedBox(height: 4),
      Text(
        value,
        style: SaldoTextStyles.money(
          context,
          fontSize: 22,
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
  });

  final FinanceAccount account;
  final DateTime nowMonth;
  final CardInvoiceSummary invoiceSummary;
  final double available;
  final VoidCallback onOpen;
  final VoidCallback? onEdit;
  final VoidCallback onDelete;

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

    return Card(
      child: InkWell(
        onTap: onOpen,
        onLongPress: onDelete,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Physical credit card visual banner with bank / Black palette
              Container(
                key: ValueKey('credit-card-banner-${cardTheme.id}'),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: cardTheme.gradientColors,
                  ),
                  borderRadius: BorderRadius.circular(16),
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
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 34,
                                height: 24,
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
                                size: 17,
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
                                      color: Colors.white.withValues(
                                        alpha: .22,
                                      ),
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
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: .4,
                                    fontFeatures:
                                        SaldoTextStyles.tabularFeatures,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 18),
                          Text(
                            account.name,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: cardTheme.foregroundColor,
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -.2,
                            ),
                          ),
                          const SizedBox(height: 18),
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
                                      fontSize: 13,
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
                                        fontSize: 26,
                                        fontWeight: FontWeight.w700,
                                        color: cardTheme.foregroundColor,
                                      ),
                                    ),
                                  ),
                                  if (invoiceSummary.paidCents > 0)
                                    Text(
                                      'pago ${money(invoiceSummary.paid)} de ${money(invoiceSummary.total)}',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color:
                                            cardTheme.secondaryForegroundColor,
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
                                      fontSize: 13,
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
                                        fontSize: 18,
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
                                    const SizedBox(height: 12),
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
                const SizedBox(height: 16),
                Wrap(
                  spacing: 12,
                  runSpacing: 4,
                  alignment: WrapAlignment.spaceBetween,
                  children: [
                    Text(
                      'Uso do limite ($usagePercent%)',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w600,
                        color: colors.onSurfaceVariant,
                        fontFeatures: SaldoTextStyles.tabularFeatures,
                      ),
                    ),
                    Text(
                      'Limite total: ${money(account.limit)}',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w600,
                        color: colors.onSurfaceVariant,
                        fontFeatures: SaldoTextStyles.tabularFeatures,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: usedRatio,
                    minHeight: 10,
                    backgroundColor: dark
                        ? Colors.white.withValues(alpha: .08)
                        : SaldoBrandColors.beige200,
                    color: usedRatio > .85
                        ? financeColors.expense
                        : colors.primary,
                  ),
                ),
              ],
              const SizedBox(height: 12),
              Wrap(
                spacing: 14,
                runSpacing: 6,
                alignment: WrapAlignment.spaceBetween,
                children: [
                  Text(
                    'Fecha todo dia ${account.closingDay}',
                    style: TextStyle(
                      fontSize: 13.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                  Text(
                    'Vence todo dia ${account.dueDay}',
                    style: TextStyle(
                      fontSize: 13.5,
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Divider(height: 1, color: saldoHairlineBorder(context)),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: TextButton.icon(
                        onPressed: onOpen,
                        icon: const Icon(Icons.receipt_long_rounded, size: 18),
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
                        size: 20,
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
                              Icon(Icons.edit_outlined, size: 19),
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
                              size: 19,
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
        ),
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
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);
    final isCash = account.kind == 'cash';

    return Card(
      child: InkWell(
        onTap: onOpen,
        onLongPress: onDelete,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: colors.primaryContainer,
                      borderRadius: BorderRadius.circular(13),
                    ),
                    child: Icon(
                      isCash
                          ? Icons.account_balance_wallet_rounded
                          : Icons.account_balance_rounded,
                      color: colors.primary,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: dark
                                ? SaldoBrandColors.darkSurfaceHigh
                                : SaldoBrandColors.beige100,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                              color: saldoHairlineBorder(context),
                            ),
                          ),
                          child: Text(
                            isCash ? 'Carteira' : 'Conta de saldo',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          account.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w700,
                            color: dark
                                ? SaldoBrandColors.beige50
                                : SaldoBrandColors.forestDeep,
                          ),
                        ),
                      ],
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
                              Icon(Icons.edit_outlined, size: 19),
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
                              size: 19,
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
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 15,
                ),
                decoration: BoxDecoration(
                  color: dark
                      ? SaldoBrandColors.darkSurfaceHigh
                      : SaldoBrandColors.beige50,
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: saldoHairlineBorder(context)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Saldo atual',
                      style: TextStyle(
                        fontSize: 13.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 4),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        money(balance),
                        style: SaldoTextStyles.money(
                          context,
                          fontSize: 26,
                          fontWeight: FontWeight.w700,
                          color: balance < 0
                              ? financeColors.expense
                              : (dark
                                    ? SaldoBrandColors.beige50
                                    : SaldoBrandColors.forestDeep),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Flexible(
                    child: TextButton.icon(
                      onPressed: onOpen,
                      icon: const Icon(Icons.list_alt_rounded, size: 18),
                      label: const Text(
                        'Ver movimentações',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ),
                  Icon(
                    Icons.chevron_right_rounded,
                    size: 20,
                    color: colors.onSurfaceVariant,
                  ),
                ],
              ),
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
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
        child: Column(
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                borderRadius: BorderRadius.circular(18),
              ),
              child: Icon(
                Icons.account_balance_wallet_rounded,
                size: 30,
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
                    fontSize: 17.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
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

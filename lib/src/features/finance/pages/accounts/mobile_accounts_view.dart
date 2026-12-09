import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../../../ui/widgets/primitives.dart';
import '../../widgets/card_visual_themes.dart';
import 'accounts_shared_widgets.dart';

/// Dedicated mobile gallery for cash/bank accounts: each account is rendered
/// as a rich, self-contained card with bank identity, balance, monthly flow,
/// recurring commitments, and projected balance. Tapping a card opens its full
/// transactions screen.
class MobileAccountsView extends StatelessWidget {
  const MobileAccountsView({
    super.key,
    required this.summary,
    required this.activeMonth,
    required this.onCreateAccount,
    required this.onOpenAccount,
    required this.onDeleteAccount,
    this.onEditAccount,
    this.onNewTransaction,
  });

  final CashAccountsSummary summary;
  final DateTime activeMonth;
  final VoidCallback onCreateAccount;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final ValueChanged<FinanceAccount> onDeleteAccount;
  final ValueChanged<FinanceAccount>? onEditAccount;
  final ValueChanged<FinanceAccount>? onNewTransaction;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final overviews = summary.overviews;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 112),
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 14,
          children: [
            Row(
              spacing: 12,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        'Contas e Carteiras',
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                      Text(
                        'Toque em uma conta para ver transações',
                        style: TextStyle(
                          fontSize: 12.5,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                FilledButton.icon(
                  onPressed: onCreateAccount,
                  icon: const Icon(Icons.add_rounded, size: 17),
                  label: const Text('Nova'),
                ),
              ],
            ),
            if (overviews.isEmpty)
              AccountsEmptyState(
                title: 'Nenhuma conta ou carteira cadastrada',
                subtitle: 'Cadastre sua conta corrente, conta digital ou dinheiro em espécie separados dos cartões.',
                buttonLabel: 'Criar primeira conta',
                onCreate: onCreateAccount,
              )
            else ...[
              _MobileAccountsSummaryStrip(summary: summary),
              for (final overview in overviews)
                MobileCashAccountCard(
                  overview: overview,
                  activeMonth: activeMonth,
                  onOpen: () => onOpenAccount(overview.account),
                  onDelete: () => onDeleteAccount(overview.account),
                  onEdit: onEditAccount == null
                      ? null
                      : () => onEditAccount!(overview.account),
                  onNewTransaction: onNewTransaction == null
                      ? null
                      : () => onNewTransaction!(overview.account),
                ),
            ],
          ],
        ),
      ],
    );
  }
}

class _MobileAccountsSummaryStrip extends StatelessWidget {
  const _MobileAccountsSummaryStrip({required this.summary});

  final CashAccountsSummary summary;

  @override
  Widget build(BuildContext context) {
    return SurfacePanel(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        spacing: 12,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                Text(
                  'SALDO CONSOLIDADO',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                ),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    money(summary.totalBalance),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 18,
                      color: summary.totalBalance < 0
                          ? context.accentRed
                          : Theme.of(context).colorScheme.onSurface,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              spacing: 2,
              children: [
                Text(
                  'PROJETADO NO MÊS',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SaldoTextStyles.monoMeta(context, fontSize: 11.5),
                ),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerRight,
                  child: Text(
                    money(summary.totalProjectedBalance),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 18,
                      color: summary.totalProjectedBalance >= 0
                          ? context.accentGreen
                          : context.accentRed,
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

class MobileCashAccountCard extends StatelessWidget {
  const MobileCashAccountCard({
    super.key,
    required this.overview,
    required this.activeMonth,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
    this.onNewTransaction,
  });

  final CashAccountOverview overview;
  final DateTime activeMonth;
  final VoidCallback onOpen;
  final VoidCallback onDelete;
  final VoidCallback? onEdit;
  final VoidCallback? onNewTransaction;

  CardVisualTheme _resolveAccountTheme(FinanceAccount account) {
    final resolved = resolveCardVisualTheme(
      name: account.name,
      cardStyle: account.cardStyle,
    );
    if (resolved.id == 'osaldo' && account.kind == 'cash') {
      return const CardVisualTheme(
        id: 'cash',
        label: 'Carteira',
        gradientColors: [
          Color(0xff14532D),
          Color(0xff114225),
          Color(0xff0B2E19),
        ],
        swatchColor: Color(0xff16A34A),
      );
    }
    return resolved;
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final account = overview.account;
    final isCash = account.kind == 'cash';
    final visualTheme = _resolveAccountTheme(account);
    final subtleCircle = visualTheme.isLightSurface
        ? Colors.black.withValues(alpha: .06)
        : Colors.white.withValues(alpha: .08);

    return SaldoMatteCard(
      onTap: onOpen,
      padding: EdgeInsets.zero,
      radius: 16,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: visualTheme.gradientColors,
              ),
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(15),
              ),
            ),
            child: Stack(
              children: [
                Positioned(
                  right: -24,
                  top: -28,
                  child: Container(
                    width: 112,
                    height: 112,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: subtleCircle,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 8, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 12,
                    children: [
                      Row(
                        spacing: 10,
                        children: [
                          Container(
                            width: 36,
                            height: 36,
                            decoration: BoxDecoration(
                              color: visualTheme.foregroundColor.withValues(
                                alpha: .14,
                              ),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Icon(
                              isCash
                                  ? Icons.payments_outlined
                                  : Icons.account_balance_rounded,
                              size: 19,
                              color: visualTheme.foregroundColor,
                            ),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  account.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: visualTheme.foregroundColor,
                                    fontSize: 16.5,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  isCash
                                      ? 'Carteira em espécie'
                                      : 'Conta bancária',
                                  style: TextStyle(
                                    color: visualTheme.secondaryForegroundColor,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          PopupMenuButton<String>(
                            tooltip: 'Ações de ${account.name}',
                            icon: Icon(
                              Icons.more_vert_rounded,
                              size: 20,
                              color: visualTheme.foregroundColor.withValues(
                                alpha: .85,
                              ),
                            ),
                            onSelected: (action) {
                              if (action == 'edit') onEdit?.call();
                              if (action == 'delete') onDelete();
                            },
                            itemBuilder: (_) => [
                              if (onEdit != null)
                                const PopupMenuItem(
                                  value: 'edit',
                                  child: Row(
                                    spacing: 10,
                                    children: [
                                      Icon(Icons.edit_outlined, size: 18),
                                      Text('Editar conta'),
                                    ],
                                  ),
                                ),
                              PopupMenuItem(
                                value: 'delete',
                                child: Row(
                                  spacing: 10,
                                  children: [
                                    Icon(
                                      Icons.delete_outline_rounded,
                                      color: colors.error,
                                      size: 18,
                                    ),
                                    const Text('Excluir conta'),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          spacing: 10,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                spacing: 2,
                                children: [
                                  Text(
                                    'Saldo atual',
                                    style: TextStyle(
                                      color:
                                          visualTheme.secondaryForegroundColor,
                                      fontSize: 12,
                                    ),
                                  ),
                                  FittedBox(
                                    fit: BoxFit.scaleDown,
                                    alignment: Alignment.centerLeft,
                                    child: Text(
                                      money(overview.balance),
                                      style: SaldoTextStyles.money(
                                        context,
                                        fontSize: 25,
                                        fontWeight: FontWeight.w800,
                                        color: visualTheme.foregroundColor,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (overview.hasPlannedOutflow)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 9,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: visualTheme.foregroundColor.withValues(
                                    alpha: .14,
                                  ),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  'Previsto -${compactMoney(overview.plannedOutflow)}',
                                  style: SaldoTextStyles.money(
                                    context,
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: visualTheme.foregroundColor,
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
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 10,
              children: [
                Row(
                  spacing: 10,
                  children: [
                    Expanded(
                      child: _FlowStatBox(
                        label:
                            'Entradas (${monthLabel(activeMonth).substring(0, 3)})',
                        value: '+${money(overview.monthIncome)}',
                        valueColor: overview.monthIncome > 0
                            ? financeColors.income
                            : colors.onSurfaceVariant,
                      ),
                    ),
                    Expanded(
                      child: _FlowStatBox(
                        label:
                            'Saídas (${monthLabel(activeMonth).substring(0, 3)})',
                        value: '-${money(overview.monthExpense)}',
                        valueColor: overview.monthExpense > 0
                            ? financeColors.expense
                            : colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
                SaldoMetricRow(
                  label: 'Saldo projetado',
                  value: money(overview.projectedBalance),
                  valueColor: overview.projectedBalance >= 0
                      ? context.accentGreen
                      : context.accentRed,
                  fontSize: 13,
                ),
                Row(
                  spacing: 6,
                  children: [
                    Icon(
                      Icons.autorenew_rounded,
                      size: 14,
                      color: overview.hasRecurring
                          ? context.accentBlue
                          : colors.onSurfaceVariant,
                    ),
                    Expanded(
                      child: Text(
                        overview.hasRecurring
                            ? '${overview.recurringCount} ${overview.recurringCount == 1 ? 'débito fixo' : 'débitos fixos'} · ${money(overview.recurringTotal)}'
                            : 'Nenhum débito fixo neste mês',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ),
                  ],
                ),
                Divider(height: 1, color: saldoHairlineBorder(context)),
                Row(
                  spacing: 8,
                  children: [
                    Expanded(
                      child: Text(
                        overview.movementCount > 0
                            ? 'Ver transações (${overview.movementCount}) →'
                            : 'Abrir extrato da conta →',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: context.accentBlue,
                        ),
                      ),
                    ),
                    if (onNewTransaction != null)
                      OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(0, 34),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        onPressed: onNewTransaction,
                        icon: const Icon(Icons.add_rounded, size: 16),
                        label: const Text(
                          'Lançar',
                          style: TextStyle(fontSize: 12.5),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FlowStatBox extends StatelessWidget {
  const _FlowStatBox({
    required this.label,
    required this.value,
    required this.valueColor,
  });

  final String label;
  final String value;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
      decoration: BoxDecoration(
        color: colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 2,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11, color: colors.onSurfaceVariant),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: SaldoTextStyles.money(
                context,
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: valueColor,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

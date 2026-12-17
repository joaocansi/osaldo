import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';
import '../../../../ui/widgets/primitives.dart';
import '../../widgets/card_visual_themes.dart';
import '../../widgets/finance_widgets.dart';
import 'accounts_shared_widgets.dart';

/// Clean Option 3 refined accounts view for Desktop and Mobile.
/// Shows account name + category, current balance, inflows, outflows, and
/// projected balance without per-row "+ Lançar" buttons or artificial grouping,
/// plus month navigation and optional category filter pills.
class AccountsListView extends StatefulWidget {
  const AccountsListView({
    super.key,
    required this.summary,
    required this.month,
    required this.onCreateAccount,
    required this.onOpenAccount,
    required this.onDeleteAccount,
    this.onMonth,
    this.onEditAccount,
    this.onTransfer,
  });

  final CashAccountsSummary summary;
  final DateTime month;
  final ValueChanged<DateTime>? onMonth;
  final VoidCallback onCreateAccount;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final ValueChanged<FinanceAccount> onDeleteAccount;
  final ValueChanged<FinanceAccount>? onEditAccount;
  final VoidCallback? onTransfer;

  @override
  State<AccountsListView> createState() => _AccountsListViewState();
}

class _AccountsListViewState extends State<AccountsListView> {
  String? _selectedKind;

  @override
  void didUpdateWidget(covariant AccountsListView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_selectedKind != null &&
        !widget.summary.availableKinds.contains(_selectedKind)) {
      _selectedKind = null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final summary = widget.summary;
    final visible = summary.filteredByKind(_selectedKind);
    final showCategoryFilters = summary.availableKinds.length >= 2;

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
                spacing: wide ? 14 : 12,
                children: [
                  _AccountsHeaderBar(
                    wide: wide,
                    month: widget.month,
                    onMonth: widget.onMonth,
                    canTransfer:
                        widget.onTransfer != null &&
                        summary.overviews.length >= 2,
                    onTransfer: widget.onTransfer,
                    onCreateAccount: widget.onCreateAccount,
                  ),
                  if (summary.overviews.isEmpty)
                    AccountsEmptyState(
                      title: 'Nenhuma conta cadastrada',
                      subtitle:
                          'Cadastre sua conta corrente, conta digital, '
                          'reserva ou carteira em espécie.',
                      buttonLabel: 'Criar primeira conta',
                      onCreate: widget.onCreateAccount,
                    )
                  else ...[
                    _AccountsKpiStrip(summary: summary, wide: wide),
                    if (showCategoryFilters)
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          spacing: 8,
                          children: [
                            SaldoFilterPill(
                              label: 'Todas (${summary.overviews.length})',
                              icon: Icons.apps_rounded,
                              selected: _selectedKind == null,
                              onTap: () => setState(() => _selectedKind = null),
                            ),
                            for (final kind in summary.availableKinds)
                              SaldoFilterPill(
                                label: accountKindLabel(kind),
                                icon: _accountKindIcon(kind),
                                selected: _selectedKind == kind,
                                onTap: () =>
                                    setState(() => _selectedKind = kind),
                              ),
                          ],
                        ),
                      ),
                    SaldoMatteCard(
                      padding: EdgeInsets.zero,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (wide) const _DesktopAccountsHeader(),
                          SaldoDividedList(
                            children: [
                              for (final item in visible)
                                wide
                                    ? _DesktopAccountRow(
                                        overview: item,
                                        onOpen: () =>
                                            widget.onOpenAccount(item.account),
                                        onEdit: widget.onEditAccount == null
                                            ? null
                                            : () => widget.onEditAccount!(
                                                item.account,
                                              ),
                                        onDelete: () => widget.onDeleteAccount(
                                          item.account,
                                        ),
                                      )
                                    : _MobileAccountRow(
                                        overview: item,
                                        onOpen: () =>
                                            widget.onOpenAccount(item.account),
                                        onEdit: widget.onEditAccount == null
                                            ? null
                                            : () => widget.onEditAccount!(
                                                item.account,
                                              ),
                                        onDelete: () => widget.onDeleteAccount(
                                          item.account,
                                        ),
                                      ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (wide)
                      Text(
                        'Clique em qualquer conta para abrir o extrato completo e editar detalhes.',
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
                (keys: 'Ctrl N', label: 'Novo lançamento'),
                (keys: 'Ctrl K', label: 'Comandos'),
              ],
              trailingText: 'Contas categorizadas · visão consolidada',
            ),
          ],
        );
      },
    );
  }
}

class _AccountsHeaderBar extends StatelessWidget {
  const _AccountsHeaderBar({
    required this.wide,
    required this.month,
    required this.canTransfer,
    required this.onCreateAccount,
    this.onMonth,
    this.onTransfer,
  });

  final bool wide;
  final DateTime month;
  final ValueChanged<DateTime>? onMonth;
  final bool canTransfer;
  final VoidCallback? onTransfer;
  final VoidCallback onCreateAccount;

  @override
  Widget build(BuildContext context) {
    if (wide) {
      return Row(
        spacing: 10,
        children: [
          Expanded(
            child: Text(
              'Contas',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
          ),
          if (onMonth != null)
            MonthSelector(month: month, compact: true, onChanged: onMonth!),
          if (canTransfer)
            OutlinedButton.icon(
              onPressed: onTransfer,
              icon: const Icon(Icons.swap_horiz_rounded, size: 17),
              label: const Text('Transferir'),
            ),
          FilledButton.icon(
            onPressed: onCreateAccount,
            icon: const Icon(Icons.add_rounded, size: 18),
            label: const Text('Nova conta'),
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 10,
      children: [
        Row(
          spacing: 8,
          children: [
            Expanded(
              child: Text(
                'Contas',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
            ),
            if (onMonth != null)
              MonthSelector(month: month, compact: true, onChanged: onMonth!),
          ],
        ),
        Row(
          spacing: 8,
          children: [
            if (canTransfer)
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onTransfer,
                  icon: const Icon(Icons.swap_horiz_rounded, size: 17),
                  label: const Text('Transferir'),
                ),
              ),
            Expanded(
              child: FilledButton.icon(
                onPressed: onCreateAccount,
                icon: const Icon(Icons.add_rounded, size: 18),
                label: const Text('Nova conta'),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _AccountsKpiStrip extends StatelessWidget {
  const _AccountsKpiStrip({required this.summary, required this.wide});

  final CashAccountsSummary summary;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final count = summary.overviews.length;
    final countLabel = count == 1 ? '1 conta ativa' : '$count contas ativas';
    final incomeSubtitle = summary.totalPlannedInflow > 0
        ? '${compactMoney(summary.totalPlannedInflow)} a receber (${summary.totalPendingInflowCount})'
        : 'Receitas e transferências';
    final expenseSubtitle = summary.totalPlannedOutflow > 0
        ? '${compactMoney(summary.totalPlannedOutflow)} a pagar (${summary.totalPendingOutflowCount})'
        : summary.totalRecurringCount > 0
        ? '${summary.totalRecurringCount} fixos (${compactMoney(summary.totalRecurringTotal)})'
        : 'Sem saídas pendentes';
    final net = summary.totalNetMonthDelta;
    final projectedSubtitle = net > 0
        ? '+${compactMoney(net)} no mês'
        : net < 0
        ? '-${compactMoney(net.abs())} no mês'
        : 'Sem variação prevista';

    if (!wide) {
      final colors = Theme.of(context).colorScheme;
      return SaldoMatteCard(
        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 13),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 10,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              spacing: 12,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        'SALDO TOTAL',
                        style: SaldoTextStyles.kicker(context, fontSize: 10),
                      ),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          money(summary.totalBalance),
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      Text(
                        countLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  spacing: 2,
                  children: [
                    Text(
                      'PROJETADO',
                      style: SaldoTextStyles.kicker(context, fontSize: 10),
                    ),
                    Text(
                      money(summary.totalProjectedBalance),
                      style: SaldoTextStyles.money(
                        context,
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: context.accentBlue,
                      ),
                    ),
                    Text(
                      projectedSubtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 10.5,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            Divider(height: 1, color: saldoHairlineBorder(context)),
            Row(
              spacing: 12,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        'ENTRADAS NO MÊS',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SaldoTextStyles.kicker(context, fontSize: 9.5),
                      ),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          '+ ${money(summary.totalMonthIncome)}',
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: financeColors.income,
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
                        'SAÍDAS NO MÊS',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: SaldoTextStyles.kicker(context, fontSize: 9.5),
                      ),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerRight,
                        child: Text(
                          '- ${money(summary.totalMonthExpense)}',
                          style: SaldoTextStyles.money(
                            context,
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: financeColors.expense,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      );
    }

    return Row(
      spacing: 10,
      children: [
        Expanded(
          child: _AccountKpiTile(
            label: 'SALDO CONSOLIDADO',
            value: money(summary.totalBalance),
            subtitle: countLabel,
          ),
        ),
        Expanded(
          child: _AccountKpiTile(
            label: 'ENTRADAS NO MÊS',
            value: '+ ${money(summary.totalMonthIncome)}',
            valueColor: financeColors.income,
            subtitle: incomeSubtitle,
          ),
        ),
        Expanded(
          child: _AccountKpiTile(
            label: 'SAÍDAS NO MÊS',
            value: '- ${money(summary.totalMonthExpense)}',
            valueColor: financeColors.expense,
            subtitle: expenseSubtitle,
          ),
        ),
        Expanded(
          child: _AccountKpiTile(
            label: 'PROJETADO FIM DO MÊS',
            value: money(summary.totalProjectedBalance),
            valueColor: context.accentBlue,
            subtitle: projectedSubtitle,
          ),
        ),
      ],
    );
  }
}

class _AccountKpiTile extends StatelessWidget {
  const _AccountKpiTile({
    required this.label,
    required this.value,
    required this.subtitle,
    this.valueColor,
  });

  final String label;
  final String value;
  final String subtitle;
  final Color? valueColor;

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
          Text(
            subtitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 11, color: colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _DesktopAccountsHeader extends StatelessWidget {
  const _DesktopAccountsHeader();

  @override
  Widget build(BuildContext context) {
    final dark = context.isDarkMode;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
      decoration: BoxDecoration(
        color: dark ? const Color(0xff0F1218) : const Color(0xffF6F7F9),
        border: Border(bottom: BorderSide(color: saldoHairlineBorder(context))),
      ),
      child: Row(
        spacing: 12,
        children: [
          Expanded(
            flex: 5,
            child: Text(
              'CONTA',
              style: SaldoTextStyles.kicker(context, fontSize: 10),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              'SALDO ATUAL',
              textAlign: TextAlign.right,
              style: SaldoTextStyles.kicker(context, fontSize: 10),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              'ENTRADAS',
              textAlign: TextAlign.right,
              style: SaldoTextStyles.kicker(context, fontSize: 10),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              'SAÍDAS',
              textAlign: TextAlign.right,
              style: SaldoTextStyles.kicker(context, fontSize: 10),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              'PROJETADO',
              textAlign: TextAlign.right,
              style: SaldoTextStyles.kicker(context, fontSize: 10),
            ),
          ),
          const SizedBox(width: 44),
        ],
      ),
    );
  }
}

class _DesktopAccountRow extends StatelessWidget {
  const _DesktopAccountRow({
    required this.overview,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
  });

  final CashAccountOverview overview;
  final VoidCallback onOpen;
  final VoidCallback onDelete;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final account = overview.account;
    final dotColor = _accountAccentColor(account);
    final subtitle = _accountSubtitle(overview);

    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
        child: Row(
          spacing: 12,
          children: [
            Expanded(
              flex: 5,
              child: Row(
                spacing: 10,
                children: [
                  SaldoColorDot(color: dotColor, size: 9),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      spacing: 2,
                      children: [
                        Text(
                          account.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          subtitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              flex: 3,
              child: Text(
                money(overview.balance),
                textAlign: TextAlign.right,
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 14.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            Expanded(
              flex: 3,
              child: Text(
                overview.monthIncome > 0
                    ? '+ ${money(overview.monthIncome)}'
                    : 'R\$ 0,00',
                textAlign: TextAlign.right,
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: overview.monthIncome > 0
                      ? financeColors.income
                      : colors.onSurfaceVariant,
                ),
              ),
            ),
            Expanded(
              flex: 3,
              child: Text(
                overview.monthExpense > 0
                    ? '- ${money(overview.monthExpense)}'
                    : 'R\$ 0,00',
                textAlign: TextAlign.right,
                style: SaldoTextStyles.money(
                  context,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: overview.monthExpense > 0
                      ? financeColors.expense
                      : colors.onSurfaceVariant,
                ),
              ),
            ),
            Expanded(
              flex: 3,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                spacing: 1,
                children: [
                  Text(
                    money(overview.projectedBalance),
                    textAlign: TextAlign.right,
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: context.accentBlue,
                    ),
                  ),
                  if (overview.netMonthDelta != 0)
                    Text(
                      overview.netMonthDelta > 0
                          ? '+${compactMoney(overview.netMonthDelta)} no mês'
                          : '-${compactMoney(overview.netMonthDelta.abs())} no mês',
                      textAlign: TextAlign.right,
                      style: SaldoTextStyles.monoMeta(
                        context,
                        fontSize: 10.5,
                        color: overview.netMonthDelta > 0
                            ? financeColors.income
                            : financeColors.expense,
                      ),
                    ),
                ],
              ),
            ),
            SizedBox(
              width: 44,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  _AccountOverflowMenu(onEdit: onEdit, onDelete: onDelete),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MobileAccountRow extends StatelessWidget {
  const _MobileAccountRow({
    required this.overview,
    required this.onOpen,
    required this.onDelete,
    this.onEdit,
  });

  final CashAccountOverview overview;
  final VoidCallback onOpen;
  final VoidCallback onDelete;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final financeColors = FinanceColors.of(context);
    final account = overview.account;
    final dotColor = _accountAccentColor(account);
    final subtitle = _accountSubtitle(overview);

    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 13, 8, 13),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 8,
          children: [
            Row(
              spacing: 10,
              children: [
                SaldoColorDot(color: dotColor, size: 9),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 2,
                    children: [
                      Text(
                        account.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        subtitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11.5,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  money(overview.balance),
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                _AccountOverflowMenu(onEdit: onEdit, onDelete: onDelete),
              ],
            ),
            // Clean borderless 3-column mini-metrics row
            Padding(
              padding: const EdgeInsets.only(left: 19, right: 10),
              child: Row(
                spacing: 8,
                children: [
                  Expanded(
                    child: _MiniMetric(
                      label: 'ENTRADAS',
                      value: overview.monthIncome > 0
                          ? '+${compactMoney(overview.monthIncome)}'
                          : 'R\$ 0',
                      color: overview.monthIncome > 0
                          ? financeColors.income
                          : colors.onSurfaceVariant,
                    ),
                  ),
                  Expanded(
                    child: _MiniMetric(
                      label: 'SAÍDAS',
                      value: overview.monthExpense > 0
                          ? '-${compactMoney(overview.monthExpense)}'
                          : 'R\$ 0',
                      color: overview.monthExpense > 0
                          ? financeColors.expense
                          : colors.onSurfaceVariant,
                    ),
                  ),
                  Expanded(
                    child: _MiniMetric(
                      label: 'PROJETADO',
                      value: compactMoney(overview.projectedBalance),
                      color: context.accentBlue,
                      alignEnd: true,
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

class _MiniMetric extends StatelessWidget {
  const _MiniMetric({
    required this.label,
    required this.value,
    required this.color,
    this.alignEnd = false,
  });

  final String label;
  final String value;
  final Color color;
  final bool alignEnd;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: alignEnd
        ? CrossAxisAlignment.end
        : CrossAxisAlignment.start,
    spacing: 1,
    children: [
      Text(label, style: SaldoTextStyles.kicker(context, fontSize: 9)),
      Text(
        value,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: SaldoTextStyles.money(
          context,
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    ],
  );
}

class _AccountOverflowMenu extends StatelessWidget {
  const _AccountOverflowMenu({this.onEdit, required this.onDelete});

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
          const PopupMenuItem(value: 'edit', child: Text('Editar conta')),
        const PopupMenuItem(value: 'delete', child: Text('Excluir conta')),
      ],
    ),
  );
}

String _accountSubtitle(CashAccountOverview overview) {
  final parts = <String>[overview.kindLabel];
  if (overview.hasPlannedInflow) {
    parts.add('+${compactMoney(overview.plannedInflow)} a receber');
  }
  if (overview.pendingOutflowCount > 0) {
    parts.add(
      overview.pendingOutflowCount == 1
          ? '1 a pagar'
          : '${overview.pendingOutflowCount} a pagar',
    );
  }
  if (overview.hasRecurring && parts.length < 3) {
    parts.add(
      overview.recurringCount == 1
          ? '1 fixo'
          : '${overview.recurringCount} fixos',
    );
  }
  return parts.join(' · ');
}

IconData _accountKindIcon(String kind) => switch (kind) {
  'account' => Icons.account_balance_rounded,
  'digital' => Icons.smartphone_rounded,
  'savings' => Icons.savings_rounded,
  'investment' => Icons.trending_up_rounded,
  'cash' => Icons.account_balance_wallet_rounded,
  'benefit' => Icons.card_giftcard_rounded,
  _ => Icons.account_balance_wallet_outlined,
};

Color _accountAccentColor(FinanceAccount account) {
  if (account.kind == 'cash') return const Color(0xff10B981);
  if (account.kind == 'savings') return const Color(0xff3B82F6);
  if (account.kind == 'investment') return const Color(0xff8B5CF6);
  if (account.kind == 'benefit') return const Color(0xffF59E0B);
  final theme = resolveCardVisualTheme(
    name: account.name,
    cardStyle: account.cardStyle,
  );
  return theme.accentColor ?? theme.gradientColors.first;
}

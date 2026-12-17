import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:core/core.dart';

import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../../ai/inline_voice_capture.dart';
import 'card_visual_themes.dart';

part 'mobile_voice_button.dart';
part 'navigation_bars.dart';
part 'navigation_sidebar_items.dart';

abstract final class FinancePageIndex {
  static const dashboard = 0;
  static const transactions = 1;
  static const accounts = 2;
  static const cards = 3;
  static const fixed = 4;
  static const budgets = 5;
  static const analytics = 6;
  static const assistant = 7;
  static const settings = 8;
}

const financePageNames = [
  'Início',
  'Transações',
  'Contas',
  'Cartões',
  'Fixos & Parcelas',
  'Orçamento',
  'Análises',
  'Assistente',
  'Configurações',
];

const financePageIcons = [
  Icons.home_outlined,
  Icons.swap_horiz_rounded,
  Icons.account_balance_outlined,
  Icons.credit_card_outlined,
  Icons.calendar_today_outlined,
  Icons.donut_small_outlined,
  Icons.bar_chart_rounded,
  Icons.auto_awesome_outlined,
  Icons.settings_outlined,
];

const financePageSelectedIcons = [
  Icons.home_rounded,
  Icons.swap_horiz_rounded,
  Icons.account_balance_rounded,
  Icons.credit_card_rounded,
  Icons.calendar_today_rounded,
  Icons.donut_small_rounded,
  Icons.bar_chart_rounded,
  Icons.auto_awesome_rounded,
  Icons.settings_rounded,
];

class FinanceSidebar extends StatefulWidget {
  const FinanceSidebar({
    super.key,
    required this.selected,
    required this.dark,
    required this.displayName,
    required this.onTheme,
    required this.onSelect,
    this.onCommandPalette,
    this.onNewTransaction,
    this.accounts = const [],
    this.balanceFor,
    this.invoiceSummaryFor,
    this.selectedMonth,
    this.onOpenAccount,
    this.syncStatusLabel,
    this.syncHealthy = true,
  });

  final int selected;
  final bool dark;
  final String displayName;
  final VoidCallback onTheme;
  final ValueChanged<int> onSelect;
  final VoidCallback? onCommandPalette;
  final VoidCallback? onNewTransaction;
  final List<FinanceAccount> accounts;
  final double Function(FinanceAccount)? balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime)?
  invoiceSummaryFor;
  final DateTime? selectedMonth;
  final ValueChanged<FinanceAccount>? onOpenAccount;
  final String? syncStatusLabel;
  final bool syncHealthy;

  @override
  State<FinanceSidebar> createState() => _FinanceSidebarState();
}

class _FinanceSidebarState extends State<FinanceSidebar> {
  static const _contentPadding = EdgeInsets.fromLTRB(12, 16, 12, 12);
  final _scrollController = ScrollController();

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final sidebarBg = dark
        ? SaldoBrandColors.darkSidebar
        : SaldoBrandColors.beige100;
    final activeMonth = widget.selectedMonth ?? monthStart(DateTime.now());
    final cashAccounts = widget.accounts
        .where((a) => !a.isCard && !a.archived)
        .toList(growable: false);
    final cardAccounts = widget.accounts
        .where((a) => a.isCard && !a.archived)
        .toList(growable: false);
    final totalCash = widget.balanceFor == null
        ? 0.0
        : cashAccounts.fold<double>(
            0,
            (sum, account) => sum + widget.balanceFor!(account),
          );
    final totalInvoices = widget.invoiceSummaryFor == null
        ? 0.0
        : cardAccounts.fold<double>(
            0,
            (sum, card) =>
                sum + widget.invoiceSummaryFor!(card, activeMonth).remaining,
          );

    return SizedBox(
      width: 244,
      child: DecoratedBox(
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(
          border: Border(
            right: BorderSide(color: saldoHairlineBorder(context)),
          ),
        ),
        child: Material(
          color: sidebarBg,
          child: LayoutBuilder(
            builder: (context, constraints) => Scrollbar(
              controller: _scrollController,
              thumbVisibility: true,
              interactive: true,
              radius: const Radius.circular(4),
              thickness: 5,
              child: ScrollConfiguration(
                behavior: ScrollConfiguration.of(context)
                    .copyWith(scrollbars: false),
                child: SingleChildScrollView(
                  controller: _scrollController,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minHeight: constraints.maxHeight,
                    ),
                    child: Padding(
                      padding: _contentPadding,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Padding(
                                padding: const EdgeInsets.fromLTRB(4, 2, 2, 14),
                                child: Row(
                                  children: [
                                    const Expanded(
                                      child: Align(
                                        alignment: Alignment.centerLeft,
                                        child: Brand(
                                          markSize: 28,
                                          fontSize: 16.5,
                                        ),
                                      ),
                                    ),
                                    if (widget.onCommandPalette != null)
                                      InkWell(
                                        onTap: widget.onCommandPalette,
                                        borderRadius: BorderRadius.circular(6),
                                        child: const ShortcutKeyBadge('Ctrl K'),
                                      ),
                                  ],
                                ),
                              ),
                              for (var index = 0; index < 8; index++)
                                _SidebarNavItem(
                                  label: financePageNames[index],
                                  icon: widget.selected == index
                                      ? financePageSelectedIcons[index]
                                      : financePageIcons[index],
                                  shortcut: '${index + 1}',
                                  selected: widget.selected == index,
                                  onTap: () => widget.onSelect(index),
                                ),
                              if (cashAccounts.isNotEmpty &&
                                  widget.balanceFor != null) ...[
                                const SizedBox(height: 16),
                                _SidebarGroupHeader(
                                  title: 'CONTAS',
                                  total: compactMoney(totalCash),
                                  onTap: () => widget.onSelect(
                                    FinancePageIndex.accounts,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                for (final account in cashAccounts.take(5))
                                  _SidebarAccountRow(
                                    account: account,
                                    amountText: money(
                                      widget.balanceFor!(account),
                                    ).replaceFirst('R\$ ', ''),
                                    onTap: () => widget.onOpenAccount != null
                                        ? widget.onOpenAccount!(account)
                                        : widget.onSelect(
                                            FinancePageIndex.accounts,
                                          ),
                                  ),
                              ],
                              if (cardAccounts.isNotEmpty &&
                                  widget.invoiceSummaryFor != null) ...[
                                const SizedBox(height: 14),
                                _SidebarGroupHeader(
                                  title: 'CARTÕES',
                                  total: compactMoney(totalInvoices),
                                  onTap: () =>
                                      widget.onSelect(FinancePageIndex.cards),
                                ),
                                const SizedBox(height: 4),
                                for (final card in cardAccounts.take(5))
                                  _SidebarAccountRow(
                                    account: card,
                                    amountText:
                                        '-${money(widget.invoiceSummaryFor!(card, activeMonth).remaining).replaceFirst('R\$ ', '')}',
                                    mutedAmount: true,
                                    onTap: () => widget.onOpenAccount != null
                                        ? widget.onOpenAccount!(card)
                                        : widget.onSelect(
                                            FinancePageIndex.cards,
                                          ),
                                  ),
                              ],
                            ],
                          ),
                          Padding(
                            padding: const EdgeInsets.only(top: 16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Divider(
                                  height: 14,
                                  color: saldoHairlineBorder(context),
                                ),
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 6,
                                    vertical: 4,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: InkWell(
                                          onTap: () => widget.onSelect(
                                            FinancePageIndex.settings,
                                          ),
                                          borderRadius: BorderRadius.circular(
                                            8,
                                          ),
                                          child: Padding(
                                            padding: const EdgeInsets.symmetric(
                                              vertical: 6,
                                              horizontal: 4,
                                            ),
                                            child: Row(
                                              children: [
                                                Icon(
                                                  Icons.settings_outlined,
                                                  size: 16,
                                                  color:
                                                      widget.selected ==
                                                          FinancePageIndex
                                                              .settings
                                                      ? colors.onSurface
                                                      : colors.onSurfaceVariant,
                                                ),
                                                const SizedBox(width: 7),
                                                Flexible(
                                                  child: Text(
                                                    'Configurações',
                                                    maxLines: 1,
                                                    overflow:
                                                        TextOverflow.ellipsis,
                                                    style: TextStyle(
                                                      fontSize: 12.5,
                                                      fontWeight:
                                                          widget.selected ==
                                                              FinancePageIndex
                                                                  .settings
                                                          ? FontWeight.w700
                                                          : FontWeight.w500,
                                                      color:
                                                          widget.selected ==
                                                              FinancePageIndex
                                                                  .settings
                                                          ? colors.onSurface
                                                          : colors
                                                                .onSurfaceVariant,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 4),
                                      Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Container(
                                            width: 7,
                                            height: 7,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              color: widget.syncHealthy
                                                  ? context.accentGreen
                                                  : context.accentAmber,
                                            ),
                                          ),
                                          const SizedBox(width: 5),
                                          Text(
                                            widget.syncStatusLabel ?? 'Sync OK',
                                            style: TextStyle(
                                              fontSize: 11.5,
                                              fontWeight: FontWeight.w600,
                                              color: widget.syncHealthy
                                                  ? context.accentGreen
                                                  : context.accentAmber,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                ListTile(
                                  dense: true,
                                  visualDensity: VisualDensity.compact,
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                  ),
                                  leading: Icon(
                                    widget.dark
                                        ? Icons.light_mode_outlined
                                        : Icons.dark_mode_outlined,
                                    size: 17,
                                    color: colors.onSurfaceVariant,
                                  ),
                                  title: Text(
                                    widget.dark ? 'Modo claro' : 'Modo escuro',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w600,
                                      color: colors.onSurfaceVariant,
                                    ),
                                  ),
                                  onTap: widget.onTheme,
                                ),
                                ListTile(
                                  dense: true,
                                  visualDensity: VisualDensity.compact,
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 6,
                                  ),
                                  leading: CircleAvatar(
                                    radius: 13,
                                    backgroundColor: dark
                                        ? SaldoBrandColors.darkSurfaceHigh
                                        : SaldoBrandColors.white,
                                    child: Text(
                                      _initials(widget.displayName),
                                      style: TextStyle(
                                        color: colors.onSurface,
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                  title: Text(
                                    widget.displayName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  subtitle: const Text(
                                    'Dados locais',
                                    style: TextStyle(fontSize: 11),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

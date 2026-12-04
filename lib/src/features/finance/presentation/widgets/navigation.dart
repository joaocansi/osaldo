import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import 'card_visual_themes.dart';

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
                behavior: ScrollConfiguration.of(
                  context,
                ).copyWith(scrollbars: false),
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
                                padding: const EdgeInsets.fromLTRB(
                                  4,
                                  2,
                                  2,
                                  14,
                                ),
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

class _SidebarGroupHeader extends StatelessWidget {
  const _SidebarGroupHeader({
    required this.title,
    required this.total,
    required this.onTap,
  });

  final String title;
  final String total;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        child: Row(
          children: [
            Text(
              title,
              style: SaldoTextStyles.monoMeta(
                context,
                fontSize: 11.5,
                letterSpacing: 0.7,
                color: colors.onSurfaceVariant.withValues(alpha: .8),
              ),
            ),
            const Spacer(),
            Text(
              total,
              style: SaldoTextStyles.monoMeta(
                context,
                fontSize: 11.5,
                color: colors.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SidebarAccountRow extends StatelessWidget {
  const _SidebarAccountRow({
    required this.account,
    required this.amountText,
    required this.onTap,
    this.mutedAmount = false,
  });

  final FinanceAccount account;
  final String amountText;
  final VoidCallback onTap;
  final bool mutedAmount;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dotColor = resolveAccountDotColor(
      name: account.name,
      isCard: account.isCard,
      cardStyle: account.cardStyle,
      brightness: theme.brightness,
    );
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        child: Row(
          children: [
            Container(
              width: 7,
              height: 7,
              decoration: BoxDecoration(
                color: dotColor,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                account.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ),
            const SizedBox(width: 6),
            Text(
              amountText,
              style: SaldoTextStyles.money(
                context,
                fontSize: 12.5,
                fontWeight: mutedAmount ? FontWeight.w600 : FontWeight.w700,
                color: mutedAmount ? colors.onSurfaceVariant : colors.onSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SidebarNavItem extends StatelessWidget {
  const _SidebarNavItem({
    required this.label,
    required this.icon,
    required this.shortcut,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final String shortcut;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final selectedBg = dark
        ? SaldoBrandColors.darkSurfaceHigh
        : SaldoBrandColors.white;

    return Padding(
      padding: const EdgeInsets.only(bottom: 2),
      child: Material(
        color: selected ? selectedBg : Colors.transparent,
        borderRadius: BorderRadius.circular(9),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(9),
          child: Container(
            height: 38,
            decoration: selected
                ? BoxDecoration(
                    borderRadius: BorderRadius.circular(9),
                    border: Border.all(color: saldoHairlineBorder(context)),
                  )
                : null,
            child: Row(
              children: [
                AnimatedContainer(
                  duration: const Duration(milliseconds: 140),
                  width: 3,
                  height: selected ? 18 : 0,
                  decoration: BoxDecoration(
                    color: context.accentBlue,
                    borderRadius: const BorderRadius.horizontal(
                      right: Radius.circular(3),
                    ),
                  ),
                ),
                const SizedBox(width: 9),
                Icon(
                  icon,
                  size: 18,
                  color: selected ? colors.onSurface : colors.onSurfaceVariant,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected
                          ? colors.onSurface
                          : colors.onSurfaceVariant,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(right: 10),
                  child: Text(
                    shortcut,
                    style: SaldoTextStyles.monoMeta(
                      context,
                      fontSize: 11.5,
                      fontWeight: FontWeight.w500,
                      color: colors.onSurfaceVariant.withValues(alpha: .55),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String _initials(String name) {
  final parts = name.trim().split(RegExp(r'\s+'));
  if (parts.isEmpty || parts.first.isEmpty) return 'O';
  if (parts.length == 1) {
    return parts.first.characters.take(2).toString().toUpperCase();
  }
  return '${parts.first.characters.first}${parts.last.characters.first}'
      .toUpperCase();
}

class Brand extends StatelessWidget {
  const Brand({super.key, this.markSize = 32, this.fontSize = 18});

  final double markSize;
  final double fontSize;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      SaldoMark(size: markSize, showBackground: true),
      const SizedBox(width: 9),
      Flexible(
        child: FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: SaldoWordmark(fontSize: fontSize),
        ),
      ),
    ],
  );
}

class FinanceTopBar extends StatelessWidget {
  const FinanceTopBar({
    super.key,
    required this.desktop,
    required this.dark,
    required this.onTheme,
    required this.onPage,
    this.onCommandPalette,
    this.monthLabelText,
    this.onTapMonth,
  });

  final bool desktop, dark;
  final VoidCallback onTheme;
  final ValueChanged<int> onPage;
  final VoidCallback? onCommandPalette;
  final String? monthLabelText;
  final VoidCallback? onTapMonth;

  @override
  Widget build(BuildContext context) {
    if (desktop) return const SizedBox.shrink();
    final colors = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 10, 6),
      child: Row(
        children: [
          const Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: Brand(markSize: 26, fontSize: 16),
            ),
          ),
          const SizedBox(width: 6),
          if (monthLabelText != null)
            Padding(
              padding: const EdgeInsets.only(right: 4),
              child: Material(
                color: colors.surface,
                borderRadius: BorderRadius.circular(20),
                child: InkWell(
                  onTap: onTapMonth,
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: saldoHairlineBorder(context)),
                    ),
                    child: Text(
                      monthLabelText!,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: colors.onSurface,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          IconButton(
            tooltip: dark ? 'Modo claro' : 'Modo escuro',
            onPressed: onTheme,
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 36, height: 36),
            padding: EdgeInsets.zero,
            icon: Icon(
              dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
              size: 19,
            ),
          ),
          IconButton(
            tooltip: 'Assistente IA',
            onPressed: () => onPage(FinancePageIndex.assistant),
            visualDensity: VisualDensity.compact,
            constraints: const BoxConstraints.tightFor(width: 36, height: 36),
            padding: EdgeInsets.zero,
            icon: const Icon(Icons.auto_awesome_outlined, size: 19),
          ),
          PopupMenuButton<int>(
            icon: const Icon(Icons.more_horiz_rounded, size: 20),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
            borderRadius: BorderRadius.circular(12),
            clipBehavior: Clip.antiAlias,
            position: PopupMenuPosition.under,
            offset: const Offset(0, 6),
            tooltip: 'Abrir mais opções',
            onSelected: onPage,
            itemBuilder: (_) => const [
              PopupMenuItem(
                value: FinancePageIndex.accounts,
                child: Text('Contas'),
              ),
              PopupMenuItem(
                value: FinancePageIndex.cards,
                child: Text('Cartões'),
              ),
              PopupMenuItem(
                value: FinancePageIndex.budgets,
                child: Text('Orçamento'),
              ),
              PopupMenuItem(
                value: FinancePageIndex.analytics,
                child: Text('Análises'),
              ),
              PopupMenuItem(
                value: FinancePageIndex.settings,
                child: Text('Configurações'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Mobile Native thumb-first navigation: matte floating dock on the left
/// (`Início`, `Extrato`, `Agenda`, `Mais`) + high-contrast right-thumb
/// rounded-square Voice / Quick-Entry button.
class SaldoMobileBottomBar extends StatelessWidget {
  const SaldoMobileBottomBar({
    super.key,
    required this.selectedPage,
    required this.onSelectPage,
    required this.onOpenMore,
    required this.onRegister,
    this.aiQuickEntry = false,
    this.voiceEnabled = true,
    this.onRegisterLongPress,
  });

  final int selectedPage;
  final ValueChanged<int> onSelectPage;
  final VoidCallback onOpenMore;
  final VoidCallback onRegister;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final VoidCallback? onRegisterLongPress;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final dockBg = dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white;
    final isMore =
        selectedPage == FinancePageIndex.accounts ||
        selectedPage == FinancePageIndex.cards ||
        selectedPage == FinancePageIndex.budgets ||
        selectedPage == FinancePageIndex.analytics ||
        selectedPage == FinancePageIndex.assistant ||
        selectedPage == FinancePageIndex.settings;

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 6, 14, 10),
        child: Row(
          children: [
            Expanded(
              child: Container(
                height: 58,
                padding: const EdgeInsets.symmetric(horizontal: 6),
                decoration: BoxDecoration(
                  color: dockBg,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: saldoHairlineBorder(context)),
                  boxShadow: dark
                      ? null
                      : [
                          BoxShadow(
                            color: const Color(0xff0F172A).withValues(
                              alpha: .08,
                            ),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: _MobileBarItem(
                        icon: selectedPage == FinancePageIndex.dashboard
                            ? Icons.home_rounded
                            : Icons.home_outlined,
                        label: 'Início',
                        selected: selectedPage == FinancePageIndex.dashboard,
                        onTap: () => onSelectPage(FinancePageIndex.dashboard),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: Icons.swap_horiz_rounded,
                        label: 'Extrato',
                        selected: selectedPage == FinancePageIndex.transactions,
                        onTap: () =>
                            onSelectPage(FinancePageIndex.transactions),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: selectedPage == FinancePageIndex.fixed
                            ? Icons.calendar_today_rounded
                            : Icons.calendar_today_outlined,
                        label: 'Agenda',
                        selected: selectedPage == FinancePageIndex.fixed,
                        onTap: () => onSelectPage(FinancePageIndex.fixed),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: Icons.menu_rounded,
                        label: 'Mais',
                        selected: isMore,
                        onTap: onOpenMore,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 10),
            Semantics(
              button: true,
              label: aiQuickEntry ? 'Lançar com IA' : 'Registrar lançamento',
              child: Material(
                color: colors.primary,
                borderRadius: BorderRadius.circular(18),
                elevation: dark ? 0 : 2,
                child: InkWell(
                  key: const ValueKey('mobile-quick-register-btn'),
                  onTap: onRegister,
                  onLongPress: onRegisterLongPress,
                  borderRadius: BorderRadius.circular(18),
                  child: SizedBox(
                    width: 58,
                    height: 58,
                    child: Center(
                      child: aiQuickEntry
                          ? (voiceEnabled
                                ? Icon(
                                    Icons.mic_none_rounded,
                                    color: colors.onPrimary,
                                    size: 25,
                                  )
                                : Icon(
                                    Icons.auto_awesome_rounded,
                                    color: colors.onPrimary,
                                    size: 23,
                                  ))
                          : Icon(
                              Icons.add_rounded,
                              color: colors.onPrimary,
                              size: 27,
                            ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MobileBarItem extends StatelessWidget {
  const _MobileBarItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final fg = selected ? context.accentBlue : colors.onSurfaceVariant;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, size: 20, color: fg),
          const SizedBox(height: 2),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

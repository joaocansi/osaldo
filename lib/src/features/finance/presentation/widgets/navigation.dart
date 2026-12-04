import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';

const financePageNames = [
  'Início',
  'Transações',
  'Contas e cartões',
  'Orçamento',
  'Relatórios',
  'Assistente',
  'Configurações',
];

const financePageIcons = [
  Icons.home_outlined,
  Icons.swap_horiz_rounded,
  Icons.account_balance_wallet_outlined,
  Icons.pie_chart_outline_rounded,
  Icons.bar_chart_rounded,
  Icons.auto_awesome_outlined,
  Icons.settings_outlined,
];

const financePageSelectedIcons = [
  Icons.home_rounded,
  Icons.swap_horiz_rounded,
  Icons.account_balance_wallet_rounded,
  Icons.pie_chart_rounded,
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
  });

  final int selected;
  final bool dark;
  final String displayName;
  final VoidCallback onTheme;
  final ValueChanged<int> onSelect;
  final VoidCallback? onCommandPalette;
  final VoidCallback? onNewTransaction;

  @override
  State<FinanceSidebar> createState() => _FinanceSidebarState();
}

class _FinanceSidebarState extends State<FinanceSidebar> {
  static const _contentPadding = EdgeInsets.fromLTRB(14, 20, 14, 14);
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

    return SizedBox(
      width: 250,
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
              thickness: 6,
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
                              const Padding(
                                padding: EdgeInsets.only(left: 4, bottom: 18),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: Brand(),
                                ),
                              ),
                              if (widget.onCommandPalette != null) ...[
                                _CommandTrigger(
                                  onTap: widget.onCommandPalette!,
                                ),
                                const SizedBox(height: 16),
                              ],
                              for (
                                var index = 0;
                                index < financePageNames.length;
                                index++
                              )
                                _SidebarNavItem(
                                  label: financePageNames[index],
                                  icon: widget.selected == index
                                      ? financePageSelectedIcons[index]
                                      : financePageIcons[index],
                                  selected: widget.selected == index,
                                  onTap: () => widget.onSelect(index),
                                ),
                            ],
                          ),
                          Padding(
                            padding: const EdgeInsets.only(top: 18),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Divider(
                                  height: 16,
                                  color: saldoHairlineBorder(context),
                                ),
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 6,
                                  ),
                                  child: Row(
                                    children: [
                                      Icon(
                                        Icons.lock_outline_rounded,
                                        size: 15,
                                        color: colors.onSurfaceVariant,
                                      ),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          'Local · Drive sync',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w500,
                                            color: colors.onSurfaceVariant,
                                          ),
                                        ),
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
                                    size: 19,
                                    color: colors.onSurfaceVariant,
                                  ),
                                  title: Text(
                                    widget.dark ? 'Modo claro' : 'Modo escuro',
                                    style: TextStyle(
                                      fontSize: 13.5,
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
                                    radius: 15,
                                    backgroundColor: colors.primaryContainer,
                                    child: Text(
                                      _initials(widget.displayName),
                                      style: TextStyle(
                                        color: colors.onPrimaryContainer,
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                  title: Text(
                                    widget.displayName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  subtitle: const Text(
                                    'Dados locais',
                                    style: TextStyle(fontSize: 12),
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

class _CommandTrigger extends StatelessWidget {
  const _CommandTrigger({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    return Material(
      color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          height: 40,
          padding: const EdgeInsets.symmetric(horizontal: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: saldoHairlineBorder(context)),
          ),
          child: Row(
            children: [
              Icon(
                Icons.search_rounded,
                size: 17,
                color: colors.onSurfaceVariant,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Buscar ou comando…',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    color: colors.onSurfaceVariant,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              const ShortcutKeyBadge('Ctrl+K'),
            ],
          ),
        ),
      ),
    );
  }
}

class _SidebarNavItem extends StatelessWidget {
  const _SidebarNavItem({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final selectedBg = dark
        ? SaldoBrandColors.sageDarkContainer
        : SaldoBrandColors.forest;
    final selectedFg = dark
        ? SaldoBrandColors.sageSoft
        : SaldoBrandColors.white;

    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Material(
        color: selected ? selectedBg : Colors.transparent,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: SizedBox(
            height: 44,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  Icon(
                    icon,
                    size: 20,
                    color: selected ? selectedFg : colors.onSurfaceVariant,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: selected
                            ? FontWeight.w700
                            : FontWeight.w500,
                        color: selected ? selectedFg : colors.onSurface,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

String _initials(String name) {
  final parts = name.trim().split(RegExp(r'\s+'));
  if (parts.isEmpty || parts.first.isEmpty) return 'V';
  if (parts.length == 1) {
    return parts.first.characters.take(2).toString().toUpperCase();
  }
  return '${parts.first.characters.first}${parts.last.characters.first}'
      .toUpperCase();
}

class Brand extends StatelessWidget {
  const Brand({super.key, this.markSize = 34, this.fontSize = 20});

  final double markSize;
  final double fontSize;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      SaldoMark(size: markSize, showBackground: true),
      const SizedBox(width: 10),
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
      padding: const EdgeInsets.fromLTRB(16, 10, 8, 6),
      child: Row(
        children: [
          const Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: Brand(markSize: 28, fontSize: 16),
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
          PopupMenuButton<int>(
            icon: const Icon(Icons.more_horiz_rounded, size: 21),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
            borderRadius: BorderRadius.circular(12),
            clipBehavior: Clip.antiAlias,
            position: PopupMenuPosition.under,
            offset: const Offset(0, 6),
            tooltip: 'Abrir mais opções',
            onSelected: onPage,
            itemBuilder: (_) => const [
              PopupMenuItem(value: 3, child: Text('Orçamento')),
              PopupMenuItem(value: 4, child: Text('Relatórios')),
              PopupMenuItem(value: 6, child: Text('Configurações')),
            ],
          ),
        ],
      ),
    );
  }
}

/// Sleek mobile bottom bar with a centered forest-green quick-register button
/// (either manual "+" or AI capture depending on the user's preference).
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
    final barBg = dark ? SaldoBrandColors.darkSidebar : SaldoBrandColors.white;
    final isMore =
        selectedPage == 2 ||
        selectedPage == 3 ||
        selectedPage == 4 ||
        selectedPage == 6;

    return DecoratedBox(
      decoration: BoxDecoration(
        color: barBg,
        border: Border(top: BorderSide(color: saldoHairlineBorder(context))),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 68,
          child: Row(
            children: [
              Expanded(
                child: _MobileBarItem(
                  icon: selectedPage == 0
                      ? Icons.home_rounded
                      : Icons.home_outlined,
                  label: 'Início',
                  selected: selectedPage == 0,
                  onTap: () => onSelectPage(0),
                ),
              ),
              Expanded(
                child: _MobileBarItem(
                  icon: Icons.receipt_long_rounded,
                  label: 'Transações',
                  selected: selectedPage == 1,
                  onTap: () => onSelectPage(1),
                ),
              ),
              SizedBox(
                width: 74,
                child: InkWell(
                  key: const ValueKey('mobile-quick-register-btn'),
                  onTap: onRegister,
                  onLongPress: onRegisterLongPress,
                  borderRadius: BorderRadius.circular(20),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          color: colors.primary,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: colors.primary.withValues(
                                alpha: dark ? .28 : .22,
                              ),
                              blurRadius: 12,
                              offset: const Offset(0, 3),
                            ),
                          ],
                        ),
                        child: aiQuickEntry
                            ? (voiceEnabled
                                  ? Stack(
                                      alignment: Alignment.center,
                                      children: [
                                        Icon(
                                          Icons.mic_none_rounded,
                                          color: colors.onPrimary,
                                          size: 22,
                                        ),
                                        Positioned(
                                          top: 7,
                                          right: 7,
                                          child: Icon(
                                            Icons.auto_awesome_rounded,
                                            color: colors.onPrimary,
                                            size: 10,
                                          ),
                                        ),
                                      ],
                                    )
                                  : Icon(
                                      Icons.auto_awesome_rounded,
                                      color: colors.onPrimary,
                                      size: 21,
                                    ))
                            : Icon(
                                Icons.add_rounded,
                                color: colors.onPrimary,
                                size: 24,
                              ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        aiQuickEntry ? 'Lançar' : 'Registrar',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: colors.primary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Expanded(
                child: _MobileBarItem(
                  icon: selectedPage == 5
                      ? Icons.auto_awesome_rounded
                      : Icons.auto_awesome_outlined,
                  label: 'Assistente',
                  selected: selectedPage == 5,
                  onTap: () => onSelectPage(5),
                ),
              ),
              Expanded(
                child: _MobileBarItem(
                  icon: Icons.grid_view_rounded,
                  label: 'Mais',
                  selected: isMore,
                  onTap: onOpenMore,
                ),
              ),
            ],
          ),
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
    final fg = selected ? colors.primary : colors.onSurfaceVariant;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, size: 22, color: fg),
          const SizedBox(height: 3),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

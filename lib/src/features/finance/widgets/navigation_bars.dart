part of 'navigation.dart';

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
                            color: const Color(0xff0F172A)
                                .withValues(alpha: .08),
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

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

/// Classic 5-slot edge-to-edge bottom bar (`Início`, `Extrato`, central `+`/mic,
/// `Agenda`, `Mais`) with direct inline voice capture on the center circle.
class SaldoMobileBottomBar extends StatefulWidget {
  const SaldoMobileBottomBar({
    super.key,
    required this.selectedPage,
    required this.onSelectPage,
    required this.onOpenMore,
    required this.onRegister,
    this.aiQuickEntry = false,
    this.voiceEnabled = true,
    this.onRegisterLongPress,
    this.voiceState = const InlineVoiceSnapshot(),
    this.onVoiceHoldStart,
    this.onVoiceHoldEnd,
    this.onVoiceCancel,
    this.onVoiceToggle,
    this.holdToRecord,
  });

  final int selectedPage;
  final ValueChanged<int> onSelectPage;
  final VoidCallback onOpenMore;
  final VoidCallback onRegister;
  final bool aiQuickEntry;
  final bool voiceEnabled;
  final VoidCallback? onRegisterLongPress;
  final InlineVoiceSnapshot voiceState;
  final VoidCallback? onVoiceHoldStart;
  final VoidCallback? onVoiceHoldEnd;
  final VoidCallback? onVoiceCancel;
  final VoidCallback? onVoiceToggle;
  final bool? holdToRecord;

  @override
  State<SaldoMobileBottomBar> createState() => _SaldoMobileBottomBarState();
}

class _SaldoMobileBottomBarState extends State<SaldoMobileBottomBar> {
  double _slideCancelProgress = 0;

  bool get _useHoldToRecord {
    if (widget.holdToRecord != null) return widget.holdToRecord!;
    return defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    final barBg = dark ? const Color(0xff10131A) : SaldoBrandColors.white;
    final isMore =
        widget.selectedPage == FinancePageIndex.accounts ||
        widget.selectedPage == FinancePageIndex.cards ||
        widget.selectedPage == FinancePageIndex.budgets ||
        widget.selectedPage == FinancePageIndex.analytics ||
        widget.selectedPage == FinancePageIndex.assistant ||
        widget.selectedPage == FinancePageIndex.settings;
    final showBanner = !widget.voiceState.isIdle;

    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.bottomCenter,
      children: [
        if (showBanner)
          Positioned(
            top: -48,
            left: 12,
            right: 12,
            child: Center(
              child: _InlineVoiceFloatingBanner(
                voiceState: widget.voiceState,
                holdToRecord: _useHoldToRecord,
                cancelProgress: _slideCancelProgress,
                onCancel: widget.onVoiceCancel,
              ),
            ),
          ),
        DecoratedBox(
          decoration: BoxDecoration(
            color: barBg,
            border: Border(
              top: BorderSide(color: saldoHairlineBorder(context)),
            ),
          ),
          child: SafeArea(
            top: false,
            child: SizedBox(
              height: 62,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6),
                child: Row(
                  children: [
                    Expanded(
                      child: _MobileBarItem(
                        icon: widget.selectedPage == FinancePageIndex.dashboard
                            ? Icons.home_rounded
                            : Icons.home_outlined,
                        label: 'Início',
                        selected:
                            widget.selectedPage == FinancePageIndex.dashboard,
                        onTap: () =>
                            widget.onSelectPage(FinancePageIndex.dashboard),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: Icons.swap_horiz_rounded,
                        label: 'Extrato',
                        selected:
                            widget.selectedPage ==
                            FinancePageIndex.transactions,
                        onTap: () =>
                            widget.onSelectPage(FinancePageIndex.transactions),
                      ),
                    ),
                    SizedBox(
                      width: 72,
                      child: Center(
                        child: _CenterVoiceRegisterButton(
                          aiQuickEntry: widget.aiQuickEntry,
                          voiceEnabled: widget.voiceEnabled,
                          voiceState: widget.voiceState,
                          holdToRecord: _useHoldToRecord,
                          onRegister: widget.onRegister,
                          onRegisterLongPress: widget.onRegisterLongPress,
                          onVoiceHoldStart: widget.onVoiceHoldStart,
                          onVoiceHoldEnd: widget.onVoiceHoldEnd,
                          onVoiceCancel: widget.onVoiceCancel,
                          onVoiceToggle: widget.onVoiceToggle,
                          onSlideCancelChanged: (value) {
                            if ((value - _slideCancelProgress).abs() >= 0.02 ||
                                value == 0) {
                              setState(() => _slideCancelProgress = value);
                            }
                          },
                        ),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: widget.selectedPage == FinancePageIndex.fixed
                            ? Icons.calendar_today_rounded
                            : Icons.calendar_today_outlined,
                        label: 'Agenda',
                        selected: widget.selectedPage == FinancePageIndex.fixed,
                        onTap: () =>
                            widget.onSelectPage(FinancePageIndex.fixed),
                      ),
                    ),
                    Expanded(
                      child: _MobileBarItem(
                        icon: Icons.menu_rounded,
                        label: 'Mais',
                        selected: isMore,
                        onTap: widget.onOpenMore,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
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
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final activeColor = dark ? SaldoBrandColors.sageDark : SaldoBrandColors.ink;
    final fg = selected ? activeColor : colors.onSurfaceVariant;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned(
            top: 0,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 160),
              curve: Curves.easeOutCubic,
              width: selected ? 24 : 0,
              height: 2,
              decoration: BoxDecoration(
                color: activeColor,
                borderRadius: const BorderRadius.vertical(
                  bottom: Radius.circular(2),
                ),
              ),
            ),
          ),
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 3,
            children: [
              Icon(icon, size: 20, color: fg),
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
        ],
      ),
    );
  }
}

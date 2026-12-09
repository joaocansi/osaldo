part of 'navigation.dart';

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

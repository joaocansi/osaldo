part of 'finance_widgets.dart';

class StatusPill extends StatelessWidget {
  const StatusPill(this.label, this.color, {super.key, this.compact = false});

  final String label;
  final Color color;
  final bool compact;

  @override
  Widget build(BuildContext context) => Container(
    margin: compact ? EdgeInsets.zero : const EdgeInsets.only(left: 5, top: 2),
    padding: EdgeInsets.symmetric(
      horizontal: compact ? 8 : 8,
      vertical: compact ? 2.5 : 3,
    ),
    decoration: BoxDecoration(
      color: color.withValues(alpha: .14),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: color,
        fontSize: compact ? 11.5 : 12,
        fontWeight: FontWeight.w600,
      ),
    ),
  );
}

String statusLabel(String status) => status == 'paid'
    ? 'Pago'
    : status == 'pending'
    ? 'Pendente'
    : 'Previsto';

Color statusColor(BuildContext context, String status) {
  final colors = FinanceColors.of(context);
  return status == 'paid'
      ? colors.income
      : status == 'pending'
      ? colors.warning
      : colors.installment;
}

class PageHeading extends StatelessWidget {
  const PageHeading(this.title, this.subtitle, {super.key});

  final String title, subtitle;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            fontSize: 25,
            fontWeight: FontWeight.w800,
            letterSpacing: -.55,
            color: dark ? SaldoBrandColors.sageDark : SaldoBrandColors.ink,
          ),
        ),
        if (subtitle.isNotEmpty) ...[
          const SizedBox(height: 3),
          Text(
            subtitle,
            style: TextStyle(
              fontSize: 13.5,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ],
    );
  }
}

/// Primary desktop register button that respects the user's chosen default mode
/// (AI quick entry or manual form) while keeping the alternate mode one click away.
class QuickRegisterSplitButton extends StatelessWidget {
  const QuickRegisterSplitButton({
    super.key,
    required this.aiPrimary,
    required this.voiceEnabled,
    required this.onPrimary,
    this.onAlternative,
  });

  final bool aiPrimary;
  final bool voiceEnabled;
  final VoidCallback onPrimary;
  final VoidCallback? onAlternative;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final primaryIcon = aiPrimary
        ? (voiceEnabled ? Icons.mic_none_rounded : Icons.auto_awesome_rounded)
        : Icons.add_rounded;
    final primaryLabel = aiPrimary ? 'Lançar com IA' : 'Registrar';
    final altLabel = aiPrimary ? 'Lançamento manual' : 'Lançar com IA';
    final altIcon = aiPrimary
        ? Icons.list_alt_rounded
        : (voiceEnabled ? Icons.mic_none_rounded : Icons.auto_awesome_rounded);

    if (onAlternative == null) {
      return FilledButton.icon(
        onPressed: onPrimary,
        style: FilledButton.styleFrom(
          backgroundColor: colors.primary,
          foregroundColor: colors.onPrimary,
          minimumSize: const Size(0, 42),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        icon: Icon(primaryIcon, size: 19),
        label: Text(
          primaryLabel,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        ),
      );
    }

    return Material(
      color: colors.primary,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: SizedBox(
        height: 42,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              onTap: onPrimary,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 15),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(primaryIcon, size: 18, color: colors.onPrimary),
                    const SizedBox(width: 7),
                    Text(
                      primaryLabel,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: colors.onPrimary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Container(
              width: 1,
              height: 22,
              color: colors.onPrimary.withValues(alpha: .25),
            ),
            PopupMenuButton<String>(
              tooltip: 'Outras formas de lançar',
              position: PopupMenuPosition.under,
              offset: const Offset(0, 6),
              onSelected: (_) => onAlternative?.call(),
              itemBuilder: (_) => [
                PopupMenuItem<String>(
                  value: 'alt',
                  child: Row(
                    children: [
                      Icon(altIcon, size: 18, color: colors.primary),
                      const SizedBox(width: 10),
                      Text(
                        altLabel,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 9),
                child: Icon(
                  Icons.keyboard_arrow_down_rounded,
                  size: 20,
                  color: colors.onPrimary,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

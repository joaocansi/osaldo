import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/app_theme.dart';
import '../../../../ui/widgets/design_system.dart';

class AccountCardGrid extends StatelessWidget {
  const AccountCardGrid({
    super.key,
    required this.columns,
    required this.children,
  });

  final int columns;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    if (columns <= 1) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) const SizedBox(height: 10),
            children[i],
          ],
        ],
      );
    }
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i += columns) {
      rows.add(
        Padding(
          padding: EdgeInsets.only(
            bottom: i + columns < children.length ? 12 : 0,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var c = 0; c < columns; c++) ...[
                if (c > 0) const SizedBox(width: 12),
                Expanded(
                  child: i + c < children.length
                      ? children[i + c]
                      : const SizedBox.shrink(),
                ),
              ],
            ],
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

class ResponsiveTwoColumnSection extends StatelessWidget {
  const ResponsiveTwoColumnSection({
    super.key,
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

class AccountsSectionHeader extends StatelessWidget {
  const AccountsSectionHeader({
    super.key,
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
        Icon(icon, size: 19, color: context.accentBlue),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w700,
              color: colors.onSurface,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2),
          decoration: BoxDecoration(
            color: colors.surfaceContainer,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: saldoHairlineBorder(context)),
          ),
          child: Text(
            '$count',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: colors.onSurface,
              fontFeatures: SaldoTextStyles.tabularFeatures,
            ),
          ),
        ),
      ],
    );
  }
}

class AccountsOverviewStrip extends StatelessWidget {
  const AccountsOverviewStrip({
    super.key,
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
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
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
      Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 11.5)),
      const SizedBox(height: 4),
      Text(
        value,
        style: SaldoTextStyles.money(
          context,
          fontSize: 21,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    ],
  );
}

class AccountsEmptyState extends StatelessWidget {
  const AccountsEmptyState({
    super.key,
    required this.onCreate,
    this.title = 'Comece organizando seu dinheiro',
    this.subtitle = 'Adicione sua primeira conta, carteira ou cartão para acompanhar saldos, gastos e faturas em um só lugar.',
    this.buttonLabel = 'Criar conta ou cartão',
  });

  final VoidCallback onCreate;
  final String title, subtitle, buttonLabel;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: colors.surfaceContainerLow,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: saldoHairlineBorder(context)),
            ),
            child: Icon(
              Icons.account_balance_wallet_outlined,
              size: 26,
              color: context.accentBlue,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 18),
          FilledButton.icon(
            onPressed: onCreate,
            icon: const Icon(Icons.add_rounded),
            label: Text(buttonLabel),
          ),
        ],
      ),
    );
  }
}

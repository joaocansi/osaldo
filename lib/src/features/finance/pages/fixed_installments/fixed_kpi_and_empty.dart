import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../../ui/widgets/design_system.dart';

class FixedKpiStrip extends StatelessWidget {
  const FixedKpiStrip({
    super.key,
    required this.fixedTotal,
    required this.fixedCount,
    required this.installmentTotal,
    required this.installmentCount,
    required this.totalCommitted,
    required this.annualFixedCost,
    required this.freeingSoonAmount,
  });

  final double fixedTotal,
      installmentTotal,
      totalCommitted,
      annualFixedCost,
      freeingSoonAmount;
  final int fixedCount, installmentCount;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final items = [
      (
        label: 'FIXOS NO MÊS',
        value: money(fixedTotal),
        sub: '$fixedCount ${fixedCount == 1 ? 'recorrente' : 'recorrentes'}',
        color: colors.onSurface,
      ),
      (
        label: 'PARCELAS NO MÊS',
        value: money(installmentTotal),
        sub:
            '$installmentCount ${installmentCount == 1 ? 'parcela ativa' : 'parcelas ativas'}',
        color: context.accentBlue,
      ),
      (
        label: 'TOTAL COMPROMETIDO',
        value: money(totalCommitted),
        sub: 'sai todo mês',
        color: colors.onSurface,
      ),
      (
        label: freeingSoonAmount > 0 ? 'LIBERA EM BREVE' : 'CUSTO ANUAL FIXOS',
        value: freeingSoonAmount > 0
            ? '+${money(freeingSoonAmount)}/mês'
            : money(annualFixedCost),
        sub: freeingSoonAmount > 0 ? 'últimas parcelas' : 'projeção 12 meses',
        color: freeingSoonAmount > 0
            ? context.accentGreen
            : colors.onSurfaceVariant,
      ),
    ];

    return SaldoMatteCard(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 15),
      child: LayoutBuilder(
        builder: (context, box) {
          if (box.maxWidth < 680) {
            return Wrap(
              spacing: 24,
              runSpacing: 14,
              children: [
                for (final item in items)
                  _KpiBlock(
                    label: item.label,
                    value: item.value,
                    sub: item.sub,
                    color: item.color,
                  ),
              ],
            );
          }
          return Row(
            children: [
              for (var i = 0; i < items.length; i++) ...[
                if (i > 0)
                  Container(
                    width: 1,
                    height: 44,
                    margin: const EdgeInsets.symmetric(horizontal: 16),
                    color: saldoHairlineBorder(context),
                  ),
                Expanded(
                  child: _KpiBlock(
                    label: items[i].label,
                    value: items[i].value,
                    sub: items[i].sub,
                    color: items[i].color,
                  ),
                ),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _KpiBlock extends StatelessWidget {
  const _KpiBlock({
    required this.label,
    required this.value,
    required this.sub,
    required this.color,
  });

  final String label, value, sub;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: SaldoTextStyles.monoMeta(context, fontSize: 11.5)),
        const SizedBox(height: 4),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            value,
            style: SaldoTextStyles.money(
              context,
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          sub,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(fontSize: 11.5, color: colors.onSurfaceVariant),
        ),
      ],
    );
  }
}

class MiniFilterChip extends StatelessWidget {
  const MiniFilterChip({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: selected ? colors.primary : colors.surface,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: selected ? colors.primary : saldoHairlineBorder(context),
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected ? colors.onPrimary : colors.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class FixedEmptyState extends StatelessWidget {
  const FixedEmptyState({super.key, this.onCreate});

  final VoidCallback? onCreate;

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
              Icons.calendar_today_outlined,
              size: 25,
              color: context.accentBlue,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Nenhum gasto fixo ou parcelado neste mês',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 6),
          Text(
            'Cadastre assinaturas, aluguel, contas recorrentes ou compras parceladas para ver onde cada débito cai e acompanhar na agenda.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13.5, color: colors.onSurfaceVariant),
          ),
          if (onCreate != null) ...[
            const SizedBox(height: 18),
            FilledButton.icon(
              onPressed: onCreate,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Cadastrar primeiro gasto fixo'),
            ),
          ],
        ],
      ),
    );
  }
}

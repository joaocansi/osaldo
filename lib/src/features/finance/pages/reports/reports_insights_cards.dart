part of '../reports_page.dart';

class _CategoryDeviationCard extends StatelessWidget {
  const _CategoryDeviationCard({required this.deviations});

  final List<({String category, double current, double avg3m, double deltaPct})>
  deviations;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 4,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text(
                'Variação vs. média de 3 meses',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Desvios automáticos',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (deviations.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                'Sem despesas neste mês para comparar com sua média trimestral.',
                style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
              ),
            )
          else
            for (var i = 0; i < deviations.take(5).length; i++) ...[
              if (i > 0)
                Divider(height: 14, color: saldoHairlineBorder(context)),
              Builder(
                builder: (context) {
                  final d = deviations[i];
                  final up = d.deltaPct > 0;
                  final badgeColor = d.avg3m <= 0
                      ? colors.onSurfaceVariant
                      : up
                      ? context.accentRed
                      : context.accentGreen;
                  final badgeLabel = d.avg3m <= 0
                      ? 'Novo'
                      : '${up ? '+' : ''}${d.deltaPct.round()}%';
                  return Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              d.category,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            Text(
                              d.avg3m > 0
                                  ? 'Média ${compactMoney(d.avg3m)} → Atual ${compactMoney(d.current)}'
                                  : 'Sem histórico nos 3 meses anteriores',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        money(d.current),
                        style: SaldoTextStyles.money(
                          context,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusPill(badgeLabel, badgeColor, compact: true),
                    ],
                  );
                },
              ),
            ],
        ],
      ),
    );
  }
}

class _WeekdaySpendCard extends StatelessWidget {
  const _WeekdaySpendCard({required this.totals});

  final List<double> totals;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const fullNames = [
      'segundas',
      'terças',
      'quartas',
      'quintas',
      'sextas',
      'sábados',
      'domingos',
    ];
    final maxVal = totals.fold(0.0, math.max);
    final peakIdx = maxVal > 0 ? totals.indexOf(maxVal) : -1;
    final avg = totals.fold(0.0, (s, v) => s + v) / 7;
    final pctAbove = avg > 0 && peakIdx >= 0
        ? (((totals[peakIdx] - avg) / avg) * 100).round()
        : 0;

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 4,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text(
                'Gastos por dia da semana',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              if (peakIdx >= 0)
                Text(
                  'Pico: ${labels[peakIdx]}',
                  style: TextStyle(
                    fontSize: 11.5,
                    color: colors.onSurfaceVariant,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 120,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < 7; i++)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Expanded(
                            child: Align(
                              alignment: Alignment.bottomCenter,
                              child: FractionallySizedBox(
                                heightFactor: maxVal > 0
                                    ? (totals[i] / maxVal).clamp(0.10, 1.0)
                                    : 0.10,
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: i == peakIdx
                                        ? context.accentBlue
                                        : colors.surfaceContainerHighest,
                                    borderRadius: const BorderRadius.vertical(
                                      top: Radius.circular(6),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            labels[i],
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: i == peakIdx
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: i == peakIdx
                                  ? context.accentBlue
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Text(
            peakIdx >= 0 && pctAbove > 0
                ? 'Você gasta $pctAbove% acima da média às ${fullNames[peakIdx]}.'
                : 'Seus gastos semanais aparecem aqui conforme você registra.',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _MonthPeriodSpendCard extends StatelessWidget {
  const _MonthPeriodSpendCard({required this.totals});

  /// 3 buckets: [0] Início (days 1–10), [1] Meio (11–20), [2] Final (21–31).
  final List<double> totals;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    const labels = ['Início', 'Meio', 'Final'];
    const ranges = ['1–10', '11–20', '21–31'];
    const phrases = [
      'no início do mês (dias 1 a 10)',
      'no meio do mês (dias 11 a 20)',
      'no final do mês (dias 21 a 31)',
    ];
    final sum = totals.fold(0.0, (s, v) => s + v);
    final maxVal = totals.fold(0.0, math.max);
    final peakIdx = maxVal > 0 ? totals.indexOf(maxVal) : -1;
    final peakPct = sum > 0 && peakIdx >= 0
        ? ((totals[peakIdx] / sum) * 100).round()
        : 0;

    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 4,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text(
                'Concentração no mês',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                peakIdx >= 0
                    ? 'Pico: ${labels[peakIdx]}'
                    : 'Início · Meio · Final',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 120,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < 3; i++)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          if (sum > 0)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 4),
                              child: Text(
                                '${((totals[i] / sum) * 100).round()}%',
                                style: SaldoTextStyles.monoMeta(
                                  context,
                                  fontSize: 11,
                                  fontWeight: i == peakIdx
                                      ? FontWeight.w800
                                      : FontWeight.w600,
                                  color: i == peakIdx
                                      ? context.accentBlue
                                      : colors.onSurfaceVariant,
                                ),
                              ),
                            ),
                          Expanded(
                            child: Align(
                              alignment: Alignment.bottomCenter,
                              child: FractionallySizedBox(
                                heightFactor: maxVal > 0
                                    ? (totals[i] / maxVal).clamp(0.12, 1.0)
                                    : 0.12,
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: i == peakIdx
                                        ? context.accentBlue
                                        : colors.surfaceContainerHighest,
                                    borderRadius: const BorderRadius.vertical(
                                      top: Radius.circular(8),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            labels[i],
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: i == peakIdx
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: i == peakIdx
                                  ? context.accentBlue
                                  : colors.onSurface,
                            ),
                          ),
                          Text(
                            sum > 0 ? compactMoney(totals[i]) : ranges[i],
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: SaldoTextStyles.monoMeta(
                              context,
                              fontSize: 10,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Text(
            peakIdx >= 0
                ? '$peakPct% dos seus gastos acontecem ${phrases[peakIdx]}.'
                : 'Veja se você gasta mais no início, meio ou final do mês.',
            style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

class _TopMerchantsCard extends StatelessWidget {
  const _TopMerchantsCard({required this.merchants});

  final List<MapEntry<String, ({double total, int count, String category})>>
  merchants;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return SaldoMatteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 4,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text(
                'Onde o dinheiro mais sai',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              Text(
                'Top estabelecimentos',
                style: TextStyle(
                  fontSize: 11.5,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (merchants.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                'Nenhuma despesa registrada no período.',
                style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
              ),
            )
          else
            for (var i = 0; i < merchants.length; i++) ...[
              if (i > 0)
                Divider(height: 14, color: saldoHairlineBorder(context)),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          merchants[i].key,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '${merchants[i].value.count} ${merchants[i].value.count == 1 ? 'lançamento' : 'lançamentos'} · ${merchants[i].value.category}',
                          style: TextStyle(
                            fontSize: 11.5,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    money(merchants[i].value.total),
                    style: SaldoTextStyles.money(
                      context,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ],
        ],
      ),
    );
  }
}

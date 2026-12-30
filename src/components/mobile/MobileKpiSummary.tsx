import ButtonBase from '@mui/material/ButtonBase';
import { ChevronDown } from 'lucide-react';
import { memo, useState } from 'react';
import type { DashboardViewDto } from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import { triggerHaptic } from '../../utils/haptics';

interface MobileKpiSummaryProps {
  dashboard: DashboardViewDto;
}

/**
 * 2-level Mobile KPI header for `Razão`:
 * - Level 1 (always visible): `SALDO DISPONÍVEL` + `PROJETADO FIM MÊS`
 * - Level 2 (collapsible summary bar): compact `Entradas · Saídas · Faturas ▾`
 *   that expands into the 4 detailed breakdown KPIs on tap.
 */
export const MobileKpiSummary = memo(function MobileKpiSummary({ dashboard }: MobileKpiSummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const { maskBrl, maskCompact } = usePrivacyMode();

  const marginPct =
    dashboard.monthIncomeCents > 0
      ? ((dashboard.netResultCents / dashboard.monthIncomeCents) * 100).toFixed(1)
      : '0.0';

  const secondary = [
    {
      label: 'ENTRADAS',
      value: maskBrl(dashboard.monthIncomeCents, true),
      colorClass: 'text-saldo-green',
    },
    {
      label: 'SAÍDAS',
      value: maskBrl(-dashboard.monthExpenseCents),
      colorClass: 'text-saldo-red',
    },
    {
      label: 'FATURAS ABERTAS',
      value: maskBrl(dashboard.openCardsCents),
      colorClass: dashboard.openCardsCents > 0 ? 'text-saldo-red' : 'text-saldo-green',
    },
    {
      label: `RESULTADO (${marginPct}%)`,
      value: maskBrl(dashboard.netResultCents, true),
      colorClass: dashboard.netResultCents >= 0 ? 'text-saldo-green' : 'text-saldo-red',
    },
  ];

  return (
    <div className="border-b border-saldo-border bg-saldo-bg">
      {/* Level 1: 2 Primary Hero KPIs */}
      <div className="grid grid-cols-2 border-b border-saldo-grid">
        <div className="border-r border-saldo-grid bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold tracking-[0.04em] text-saldo-muted">
            SALDO DISPONÍVEL
          </div>
          <div className="tabular mt-0.5 whitespace-nowrap text-[15.5px] font-extrabold text-saldo-ink">
            {maskBrl(dashboard.availableBalanceCents)}
          </div>
          <div className="mt-0.5 text-[9.5px] text-saldo-muted">
            {dashboard.accountOverviews.length}{' '}
            {dashboard.accountOverviews.length === 1 ? 'conta ativa' : 'contas ativas'}
          </div>
        </div>

        <div className="bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold tracking-[0.04em] text-saldo-muted">
            PROJETADO FIM MÊS
          </div>
          <div className="tabular mt-0.5 whitespace-nowrap text-[15.5px] font-extrabold text-saldo-blue">
            {maskBrl(dashboard.projectedEndOfMonthCents)}
          </div>
          <div className="mt-0.5 text-[9.5px] text-saldo-muted">Após pend. + faturas</div>
        </div>
      </div>

      {/* Level 2: Collapsible Secondary Summary Strip */}
      <ButtonBase
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          triggerHaptic('selection');
          setExpanded((v) => !v);
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-2 bg-saldo-bg px-3 py-2 text-left active:bg-saldo-hover-surface"
      >
        <div className="tabular flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-saldo-muted">
          <span>
            Entradas{' '}
            <strong className="text-saldo-green">
              {maskCompact(dashboard.monthIncomeCents, true)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Saídas{' '}
            <strong className="text-saldo-red">
              {maskCompact(-dashboard.monthExpenseCents)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Faturas{' '}
            <strong
              className={dashboard.openCardsCents > 0 ? 'text-saldo-red' : 'text-saldo-green'}
            >
              {maskCompact(dashboard.openCardsCents)}
            </strong>
          </span>
        </div>

        <ChevronDown
          size={14}
          className={`shrink-0 text-saldo-muted transition-transform duration-150 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </ButtonBase>

      {expanded && (
        <div className="grid grid-cols-2 border-t border-saldo-grid">
          {secondary.map((item, idx) => (
            <div
              key={item.label}
              className={`bg-saldo-bg px-3 py-2 ${idx % 2 === 0 ? 'border-r border-saldo-grid' : ''} ${
                idx < 2 ? 'border-b border-saldo-grid' : ''
              }`}
            >
              <div className="text-[8.5px] font-bold tracking-[0.03em] text-saldo-muted">
                {item.label}
              </div>
              <div
                className={`tabular mt-0.5 whitespace-nowrap text-[13.5px] font-extrabold ${item.colorClass}`}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';
import { ChevronRight, Plus } from 'lucide-react';
import { memo } from 'react';
import {
  formatMonthLabel,
  type FinanceBudget,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { PeriodRangeBar } from '../../components/shared/PeriodRangeBar';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

interface AnalyticsViewProps {
  platform: 'desktop' | 'mobile';
  monthKey: string;
  revision: number;
  palette: ClassicPalette;
  /** Optional budget management callbacks (used on Mobile where Análises & Metas share one screen). */
  onNewBudget?: () => void;
  onEditBudget?: (b: FinanceBudget) => void;
  onDeleteBudget?: (id: string) => void;
}

const TOP_CATEGORY_COLORS_LIGHT = ['#B45309', '#1D4ED8', '#047857', '#4F46E5', '#9F1239'];
const TOP_CATEGORY_COLORS_DARK = ['#C7A26B', '#7FA3CC', '#6FA88C', '#9396D4', '#C97A7A'];

const PROGRESS_BASE_SX = {
  height: 6,
  borderRadius: '2px',
  bgcolor: 'var(--saldo-grid)',
  '& .MuiLinearProgress-bar': { borderRadius: '2px' },
} as const;

/**
 * Unified multi-month Analytics view (`1M | 3M | 6M | 12M | Personalizado`)
 * shared by Desktop and Mobile shells.
 * Owns `useAnalyticsRange` locally so range switches never re-render the parent Shell.
 */
export const AnalyticsView = memo(function AnalyticsView({
  platform,
  monthKey,
  revision,
  palette,
  onNewBudget,
  onEditBudget,
}: AnalyticsViewProps) {
  const isMobile = platform === 'mobile';
  const editableBudgets = Boolean(onNewBudget && onEditBudget);
  const { maskBrl, maskPlain } = usePrivacyMode();

  const {
    preset,
    setPreset,
    startMonth,
    endMonth,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    report,
  } = useAnalyticsRange(monthKey, revision);

  const totalOut = report?.totalExpenseCents ?? 0;
  const pctNum = (v: number) => (totalOut > 0 ? Math.min(100, (v / totalOut) * 100) : 0);
  const pct = (v: number) => pctNum(v).toFixed(1);
  const catColors = palette.dark ? TOP_CATEGORY_COLORS_DARK : TOP_CATEGORY_COLORS_LIGHT;

  const kpis = report
    ? [
        {
          l: `ENTRADAS (${report.monthCount}M)`,
          v: maskBrl(report.totalIncomeCents, true),
          cls: 'text-saldo-green',
        },
        {
          l: `SAÍDAS (${report.monthCount}M)`,
          v: maskBrl(-report.totalExpenseCents),
          cls: 'text-saldo-red',
        },
        {
          l: isMobile ? 'RESULTADO' : 'RESULTADO NO PERÍODO',
          v: maskBrl(report.netCents, true),
          cls: report.netCents >= 0 ? 'text-saldo-green' : 'text-saldo-red',
        },
        {
          l: isMobile ? 'MÉDIA MENSAL' : 'MÉDIA MENSAL DE SAÍDAS',
          v: maskBrl(Math.round(report.totalExpenseCents / Math.max(1, report.monthCount))),
          cls: 'text-saldo-ink',
        },
      ]
    : [];

  const topCategoriesCard =
    report &&
    report.concentration.topCategories.length > 0 && (
      <section className="flex flex-col gap-2.5 rounded border border-saldo-border bg-saldo-bg p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[0.03em] text-saldo-muted">
            TOP CATEGORIAS ({report.monthCount}M)
          </span>
          <span className="tabular text-[10.5px] font-semibold text-saldo-muted">
            Total {maskBrl(report.totalExpenseCents)}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {report.concentration.topCategories.slice(0, 5).map((c, idx) => {
            const barColor = catColors[idx % catColors.length];
            return (
              <div key={c.category} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-saldo-ink">
                    <CategoryIcon category={c.category} size={13} color={barColor} />
                    <span className="truncate">{c.category}</span>
                  </span>
                  <span className="tabular inline-flex shrink-0 items-center gap-2">
                    <span className="text-[11px] font-medium text-saldo-muted">
                      {c.percent.toFixed(0)}%
                    </span>
                    <strong className="font-bold text-saldo-ink">{maskBrl(c.totalCents)}</strong>
                  </span>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, Math.max(2, c.percent))}
                  sx={{
                    ...PROGRESS_BASE_SX,
                    '& .MuiLinearProgress-bar': { bgcolor: barColor, borderRadius: '2px' },
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>
    );

  const raioXCard = report && (
    <section
      className={`flex flex-col rounded border border-saldo-border bg-saldo-bg ${
        isMobile ? 'gap-2.5 p-3' : 'gap-3 p-3.5'
      }`}
    >
      <div
        className={`font-bold ${
          isMobile ? 'text-[10px] text-saldo-muted' : 'text-[11px] text-saldo-ink'
        }`}
      >
        {isMobile
          ? `RAIO-X DAS SAÍDAS · ${maskBrl(report.totalExpenseCents)}`
          : 'RAIO-X DAS SAÍDAS (FIXO · PARCELADO · VARIÁVEL)'}
      </div>

      <div className="flex flex-col gap-2">
        {[
          {
            label: isMobile ? 'Fixo mensal' : 'Fixo mensal contínuo',
            val: report.fixedExpenseCents,
            barColor: palette.dark ? '#4B6B91' : palette.accentBg,
          },
          {
            label: 'Parcelado',
            val: report.installmentExpenseCents,
            barColor: palette.amber,
          },
          {
            label: 'Variável',
            val: report.variableExpenseCents,
            barColor: palette.blue,
          },
        ].map((r) => (
          <div key={r.label} className="flex flex-col gap-1">
            <div
              className={`flex items-center justify-between ${
                isMobile ? 'text-[12px]' : 'text-[12.5px]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-saldo-ink">
                {r.label}
                {isMobile ? ` (${pct(r.val)}%)` : ''}
              </span>
              <span className="tabular font-bold text-saldo-ink">
                {maskBrl(r.val)}
                {!isMobile ? ` (${pct(r.val)}%)` : ''}
              </span>
            </div>
            <LinearProgress
              variant="determinate"
              value={Math.max(r.val > 0 ? 2 : 0, pctNum(r.val))}
              sx={{
                ...PROGRESS_BASE_SX,
                height: isMobile ? 5 : 6,
                '& .MuiLinearProgress-bar': { bgcolor: r.barColor, borderRadius: '2px' },
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );

  const concentrationCard = report && (
    <section
      className={`flex flex-col rounded border border-saldo-border bg-saldo-bg ${
        isMobile ? 'gap-2 p-3' : 'gap-2 p-3.5'
      }`}
    >
      <div
        className={`font-bold ${
          isMobile ? 'text-[10px] text-saldo-muted' : 'text-[11px] text-saldo-ink'
        }`}
      >
        {isMobile ? 'CONCENTRAÇÃO NO PERÍODO' : 'CONCENTRAÇÃO & TOP CATEGORIAS'}
      </div>
      {report.concentration.buckets.map((b) => (
        <div
          key={b.label}
          className={`flex justify-between ${isMobile ? 'text-[11.5px]' : 'text-[12px]'}`}
        >
          <span className="text-saldo-ink">{b.label}</span>
          <span className="tabular font-bold text-saldo-ink">
            {maskBrl(b.totalCents)} {isMobile ? `· ${b.percent.toFixed(1)}%` : `(${b.percent.toFixed(1)}%)`}
          </span>
        </div>
      ))}
      {!isMobile && report.concentration.topCategories.length > 0 && (
        <>
          <div className="my-1 h-px bg-saldo-grid" />
          {report.concentration.topCategories.slice(0, 4).map((c) => (
            <div key={c.category} className="flex justify-between text-[12px]">
              <span className="font-semibold text-saldo-ink">{c.category}</span>
              <span className="tabular font-bold text-saldo-blue">
                {maskBrl(c.totalCents)} ({c.percent.toFixed(1)}%)
              </span>
            </div>
          ))}
        </>
      )}
    </section>
  );

  const monthlySeriesCard =
    report &&
    (!isMobile || report.monthlySeries.length > 1) && (
      <section className="overflow-hidden rounded border border-saldo-border bg-saldo-bg">
        <div
          className={`border-b border-saldo-border bg-saldo-head font-bold text-saldo-ink ${
            isMobile ? 'px-3 py-2 text-[10px]' : 'px-3.5 py-2 text-[10.5px]'
          }`}
        >
          {isMobile
            ? `EVOLUÇÃO MENSAL (${report.monthCount} MESES)`
            : 'EVOLUÇÃO MENSAL NO INTERVALO SELECIONADO'}
        </div>
        {isMobile ? (
          report.monthlySeries.map((pt, i) => (
            <div
              key={pt.monthKey}
              className={`flex flex-col gap-0.5 border-b border-saldo-grid px-3 py-2 last:border-b-0 ${
                i % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
              }`}
            >
              <div className="flex items-center justify-between text-[12px]">
                <strong className="text-saldo-ink">{formatMonthLabel(pt.monthKey, true)}</strong>
                <strong
                  className={`tabular ${
                    pt.netCents >= 0 ? 'text-saldo-green' : 'text-saldo-red'
                  }`}
                >
                  Resultado: {maskBrl(pt.netCents, true)}
                </strong>
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="tabular text-saldo-green">
                  Entradas: {maskBrl(pt.incomeCents, true)}
                </span>
                <span className="tabular text-saldo-red">
                  Saídas: {maskBrl(-pt.expenseCents)}
                </span>
              </div>
            </div>
          ))
        ) : (
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-saldo-grid bg-saldo-sub-head text-[9.5px] text-saldo-muted">
                <th className="px-3.5 py-1.5 text-left">MÊS</th>
                <th className="px-3.5 py-1.5 text-right">ENTRADAS</th>
                <th className="px-3.5 py-1.5 text-right">SAÍDAS</th>
                <th className="px-3.5 py-1.5 text-right">RESULTADO</th>
              </tr>
            </thead>
            <tbody>
              {report.monthlySeries.map((pt, i) => (
                <tr
                  key={pt.monthKey}
                  className={`border-b border-saldo-grid last:border-b-0 ${
                    i % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                  }`}
                >
                  <td className="px-3.5 py-2 font-bold text-saldo-ink">
                    {formatMonthLabel(pt.monthKey)}
                  </td>
                  <td className="tabular px-3.5 py-2 text-right text-saldo-green">
                    {maskPlain(pt.incomeCents)}
                  </td>
                  <td className="tabular px-3.5 py-2 text-right text-saldo-red">
                    {maskPlain(pt.expenseCents)}
                  </td>
                  <td
                    className={`tabular px-3.5 py-2 text-right font-bold ${
                      pt.netCents >= 0 ? 'text-saldo-green' : 'text-saldo-red'
                    }`}
                  >
                    {maskBrl(pt.netCents, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    );

  const budgetsCard =
    report &&
    (editableBudgets || report.budgets.length > 0) && (
      <section className="overflow-hidden rounded border border-saldo-border bg-saldo-bg">
        {editableBudgets ? (
          <>
            <div className="flex items-center justify-between border-b border-saldo-border bg-saldo-head px-3 py-2">
              <span className="text-[10px] font-bold tracking-[0.03em] text-saldo-ink">
                METAS DO MÊS ({report.budgets.length})
              </span>
              <LedgerButton palette={palette} variant="primary" compact onClick={onNewBudget}>
                <Plus size={12} /> Meta
              </LedgerButton>
            </div>
            {report.budgets.length === 0 ? (
              <div className="px-3 py-4 text-center text-[12px] text-saldo-muted">
                Nenhuma meta cadastrada. Toque em <strong>+ Meta</strong> para definir um teto por categoria.
              </div>
            ) : (
              report.budgets.map((b, idx) => {
                const tone = b.status === 'exceeded' ? 'red' : b.status === 'warning' ? 'amber' : 'green';
                const barColor =
                  b.status === 'exceeded'
                    ? palette.red
                    : b.status === 'warning'
                      ? palette.amber
                      : palette.green;
                const amountCls =
                  b.status === 'exceeded'
                    ? 'text-saldo-red'
                    : b.status === 'warning'
                      ? 'text-saldo-amber'
                      : 'text-saldo-green';
                return (
                  <ButtonBase
                    key={b.budget.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      onEditBudget?.(b.budget);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2.5 border-b border-saldo-grid px-3 py-2.5 text-left last:border-b-0 active:bg-saldo-hover-row ${
                      idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CategoryIcon category={b.budget.category} size={13} color={palette.muted} />
                          <strong className="truncate text-[12.5px] text-saldo-ink">
                            {b.budget.category}
                          </strong>
                          {b.status !== 'ok' && (
                            <StatusBadge
                              label={b.status === 'exceeded' ? 'EXCEDIDO' : 'ATENÇÃO'}
                              tone={tone}
                              palette={palette}
                            />
                          )}
                        </span>
                        <span className={`tabular shrink-0 text-[11.5px] font-bold ${amountCls}`}>
                          {maskBrl(b.spentCents)} / {maskBrl(b.budget.limitCents)}
                        </span>
                      </div>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(100, Math.max(2, b.usagePercent))}
                        sx={{
                          ...PROGRESS_BASE_SX,
                          '& .MuiLinearProgress-bar': { bgcolor: barColor, borderRadius: '2px' },
                        }}
                      />
                    </div>
                    <ChevronRight size={15} className="shrink-0 text-saldo-muted" />
                  </ButtonBase>
                );
              })
            )}
          </>
        ) : (
          <div className="flex flex-col gap-2.5 p-3.5">
            <div className="text-[11px] font-bold text-saldo-ink">
              METAS NO PERÍODO ({report.monthCount} {report.monthCount === 1 ? 'MÊS' : 'MESES'})
            </div>
            {report.budgets.map((b) => (
              <div
                key={b.budget.id}
                className="flex items-center justify-between text-[12.5px]"
              >
                <span className="inline-flex items-center gap-2">
                  <strong className="text-saldo-ink">{b.budget.category}</strong>
                  <StatusBadge
                    label={b.status === 'exceeded' ? 'EXCEDIDO' : b.status === 'warning' ? 'ATENÇÃO' : 'OK'}
                    tone={b.status === 'exceeded' ? 'red' : b.status === 'warning' ? 'amber' : 'green'}
                    palette={palette}
                  />
                </span>
                <span className="tabular font-bold text-saldo-ink">
                  {maskBrl(b.spentCents)} / {maskBrl(b.budget.limitCents)} ({b.usagePercent}%)
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-saldo-canvas">
      <PeriodRangeBar
        preset={preset}
        onSelectPreset={setPreset}
        startMonth={startMonth}
        endMonth={endMonth}
        customStart={customStart}
        customEnd={customEnd}
        onChangeCustomStart={setCustomStart}
        onChangeCustomEnd={setCustomEnd}
        palette={palette}
        compact={isMobile}
      />

      <div
        className={`flex flex-1 flex-col overflow-y-auto overscroll-y-contain ${
          isMobile ? 'gap-3 p-3' : 'gap-3.5 p-4'
        }`}
      >
        {!report ? (
          <div className={isMobile ? 'text-[12.5px] text-saldo-muted' : 'text-[13px] text-saldo-muted'}>
            {isMobile ? 'Calculando período...' : 'Calculando análises do período...'}
          </div>
        ) : (
          <>
            {/* Range KPI Strip */}
            <div
              className={`grid rounded border border-saldo-border bg-saldo-bg ${
                isMobile ? 'grid-cols-2' : 'grid-cols-4'
              }`}
            >
              {kpis.map((k, i) => (
                <div
                  key={k.l}
                  className={`${isMobile ? 'px-2.5 py-2' : 'px-3.5 py-3'} ${
                    (isMobile ? i % 2 === 0 : i < 3) ? 'border-r border-saldo-grid' : ''
                  } ${isMobile && i < 2 ? 'border-b border-saldo-grid' : ''}`}
                >
                  <div
                    className={`font-bold text-saldo-muted ${
                      isMobile ? 'text-[8.5px]' : 'text-[9.5px]'
                    }`}
                  >
                    {k.l}
                  </div>
                  <div
                    className={`tabular font-bold ${k.cls} ${
                      isMobile ? 'mt-0.5 text-[13.5px]' : 'mt-1 text-base'
                    }`}
                  >
                    {k.v}
                  </div>
                </div>
              ))}
            </div>

            {isMobile ? (
              <>
                {topCategoriesCard}
                {budgetsCard}
                {raioXCard}
                {monthlySeriesCard}
                {concentrationCard}
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3.5">
                  {raioXCard}
                  {concentrationCard}
                </div>
                {monthlySeriesCard}
                {budgetsCard}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
});

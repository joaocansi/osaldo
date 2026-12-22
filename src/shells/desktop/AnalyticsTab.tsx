import {
  formatBrl,
  formatMonthLabel,
  formatPlainNumber,
  type AnalyticsRangeReport,
} from '../../api/types';
import { PeriodRangeBar } from '../../components/shared/PeriodRangeBar';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { RangePreset } from '../../hooks/useAnalyticsRange';
import type { ClassicPalette } from '../../theme/classicTokens';

interface AnalyticsTabProps {
  preset: RangePreset;
  onSelectPreset: (p: RangePreset) => void;
  startMonth: string;
  endMonth: string;
  customStart: string;
  customEnd: string;
  onChangeCustomStart: (v: string) => void;
  onChangeCustomEnd: (v: string) => void;
  report: AnalyticsRangeReport | null;
  palette: ClassicPalette;
}

/**
 * Desktop Classic multi-month Analytics tab supporting `1M | 3M | 6M | 12M | Personalizado`.
 * Renders Raio-X breakdown (Fixo / Parcelado / Variável), Monthly Evolution, Concentration, and Scaled Budgets.
 */
export function AnalyticsTab({
  preset,
  onSelectPreset,
  startMonth,
  endMonth,
  customStart,
  customEnd,
  onChangeCustomStart,
  onChangeCustomEnd,
  report,
  palette,
}: AnalyticsTabProps) {
  const totalOut = report?.totalExpenseCents ?? 0;
  const pct = (v: number) => (totalOut > 0 ? ((v / totalOut) * 100).toFixed(1) : '0.0');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.canvas }}>
      <PeriodRangeBar
        preset={preset}
        onSelectPreset={onSelectPreset}
        startMonth={startMonth}
        endMonth={endMonth}
        customStart={customStart}
        customEnd={customEnd}
        onChangeCustomStart={onChangeCustomStart}
        onChangeCustomEnd={onChangeCustomEnd}
        palette={palette}
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!report ? (
          <div style={{ color: palette.muted, fontSize: 13 }}>Calculando análises do período...</div>
        ) : (
          <>
            {/* Range KPI Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                background: palette.bg,
                border: `1px solid ${palette.border}`,
                borderRadius: 4,
              }}
            >
              {[
                { l: `ENTRADAS (${report.monthCount}M)`, v: formatBrl(report.totalIncomeCents, true), c: palette.green },
                { l: `SAÍDAS (${report.monthCount}M)`, v: formatBrl(-report.totalExpenseCents), c: palette.red },
                { l: 'RESULTADO NO PERÍODO', v: formatBrl(report.netCents, true), c: report.netCents >= 0 ? palette.green : palette.red },
                { l: 'MÉDIA MENSAL DE SAÍDAS', v: formatBrl(Math.round(report.totalExpenseCents / Math.max(1, report.monthCount))), c: palette.ink },
              ].map((k, i) => (
                <div key={k.l} style={{ padding: '12px 14px', borderRight: i < 3 ? `1px solid ${palette.grid}` : 'none' }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: k.c, marginTop: 3 }}>
                    {k.v}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Raio-X Breakdown */}
              <div style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: palette.ink }}>
                  RAIO-X DAS SAÍDAS (FIXO · PARCELADO · VARIÁVEL)
                </div>
                <div style={{ display: 'flex', height: 18, borderRadius: 2, overflow: 'hidden', gap: 2, background: palette.grid }}>
                  <div style={{ width: `${pct(report.fixedExpenseCents)}%`, background: palette.accentBg }} />
                  <div style={{ width: `${pct(report.installmentExpenseCents)}%`, background: palette.amber }} />
                  <div style={{ width: `${pct(report.variableExpenseCents)}%`, background: palette.blue }} />
                </div>
                {[
                  { label: 'Fixo mensal contínuo', val: report.fixedExpenseCents, color: palette.accentBg },
                  { label: 'Parcelado', val: report.installmentExpenseCents, color: palette.amber },
                  { label: 'Variável', val: report.variableExpenseCents, color: palette.blue },
                ].map((r) => (
                  <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: palette.ink }}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: r.color }} />
                      {r.label}
                    </span>
                    <span className="mono" style={{ fontWeight: 700, color: palette.ink }}>
                      {formatBrl(r.val)} ({pct(r.val)}%)
                    </span>
                  </div>
                ))}
              </div>

              {/* Concentration & Top Categories */}
              <div style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: palette.ink }}>
                  CONCENTRAÇÃO & TOP CATEGORIAS
                </div>
                {report.concentration.buckets.map((b) => (
                  <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: palette.ink }}>{b.label}</span>
                    <span className="mono" style={{ fontWeight: 700, color: palette.ink }}>
                      {formatBrl(b.totalCents)} ({b.percent.toFixed(1)}%)
                    </span>
                  </div>
                ))}
                <div style={{ height: 1, background: palette.grid, margin: '4px 0' }} />
                {report.concentration.topCategories.slice(0, 4).map((c) => (
                  <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 600, color: palette.ink }}>{c.category}</span>
                    <span className="mono" style={{ fontWeight: 700, color: palette.blue }}>
                      {formatBrl(c.totalCents)} ({c.percent.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Series Table */}
            <div style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10.5, fontWeight: 700, color: palette.ink }}>
                EVOLUÇÃO MENSAL NO INTERVALO SELECIONADO
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: palette.subHead, borderBottom: `1px solid ${palette.grid}`, fontSize: 9.5, color: palette.muted }}>
                    <th style={{ padding: '6px 14px', textAlign: 'left' }}>MÊS</th>
                    <th style={{ padding: '6px 14px', textAlign: 'right' }}>ENTRADAS</th>
                    <th style={{ padding: '6px 14px', textAlign: 'right' }}>SAÍDAS</th>
                    <th style={{ padding: '6px 14px', textAlign: 'right' }}>RESULTADO</th>
                  </tr>
                </thead>
                <tbody>
                  {report.monthlySeries.map((pt, i) => (
                    <tr key={pt.monthKey} style={{ background: i % 2 === 0 ? palette.rowEven : palette.rowOdd, borderBottom: `1px solid ${palette.grid}` }}>
                      <td style={{ padding: '7px 14px', fontWeight: 700, color: palette.ink }}>{formatMonthLabel(pt.monthKey)}</td>
                      <td className="mono" style={{ padding: '7px 14px', textAlign: 'right', color: palette.green }}>{formatPlainNumber(pt.incomeCents)}</td>
                      <td className="mono" style={{ padding: '7px 14px', textAlign: 'right', color: palette.red }}>{formatPlainNumber(pt.expenseCents)}</td>
                      <td className="mono" style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 700, color: pt.netCents >= 0 ? palette.green : palette.red }}>
                        {formatBrl(pt.netCents, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {report.budgets.length > 0 && (
              <div style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: palette.ink }}>
                  METAS NO PERÍODO ({report.monthCount} {report.monthCount === 1 ? 'MÊS' : 'MESES'})
                </div>
                {report.budgets.map((b) => (
                  <div key={b.budget.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ color: palette.ink }}>{b.budget.category}</strong>
                      <StatusBadge
                        label={b.status === 'exceeded' ? 'ESTOURADO' : b.status === 'warning' ? 'ATENÇÃO' : 'OK'}
                        tone={b.status === 'exceeded' ? 'red' : b.status === 'warning' ? 'amber' : 'green'}
                        palette={palette}
                      />
                    </span>
                    <span className="mono" style={{ fontWeight: 700, color: palette.ink }}>
                      {formatBrl(b.spentCents)} / {formatBrl(b.budget.limitCents)} ({b.usagePercent}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

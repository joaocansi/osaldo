import { Plus, Trash2 } from 'lucide-react';
import {
  formatBrl,
  formatMonthLabel,
  formatPlainNumber,
  type AnalyticsRangeReport,
  type FinanceBudget,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { PeriodRangeBar } from '../../components/shared/PeriodRangeBar';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { RangePreset } from '../../hooks/useAnalyticsRange';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileAnalyticsViewProps {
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
  onNewBudget: () => void;
  onEditBudget: (b: FinanceBudget) => void;
  onDeleteBudget: (id: string) => void;
}

/**
 * Mobile Classic `Análises & Metas` screen integrated directly inside the main
 * layout (persistent Header + Month Stepper + Bottom Bar) with multi-month range selector.
 */
export function MobileAnalyticsView({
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
  onNewBudget,
  onEditBudget,
  onDeleteBudget,
}: MobileAnalyticsViewProps) {
  const totalOut = report?.totalExpenseCents ?? 0;
  const pct = (v: number) => (totalOut > 0 ? ((v / totalOut) * 100).toFixed(1) : '0.0');

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas }}>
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
        compact
      />

      {!report ? (
        <div style={{ padding: 20, fontSize: 12.5, color: palette.muted }}>Calculando período...</div>
      ) : (
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Range KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4 }}>
            {[
              { l: `ENTRADAS (${report.monthCount}M)`, v: formatBrl(report.totalIncomeCents, true), c: palette.green },
              { l: `SAÍDAS (${report.monthCount}M)`, v: formatBrl(-report.totalExpenseCents), c: palette.red },
              { l: 'RESULTADO', v: formatBrl(report.netCents, true), c: report.netCents >= 0 ? palette.green : palette.red },
              { l: 'MÉDIA MENSAL', v: formatBrl(Math.round(report.totalExpenseCents / Math.max(1, report.monthCount))), c: palette.ink },
            ].map((k, idx) => (
              <div
                key={k.l}
                style={{
                  padding: '9px 10px',
                  borderRight: idx % 2 === 0 ? `1px solid ${palette.grid}` : 'none',
                  borderBottom: idx < 2 ? `1px solid ${palette.grid}` : 'none',
                }}
              >
                <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
                <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: k.c, marginTop: 2 }}>{k.v}</div>
              </div>
            ))}
          </div>

          {/* Raio-X Card */}
          <section style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>
              RAIO-X DAS SAÍDAS · {formatBrl(report.totalExpenseCents)}
            </div>
            <div style={{ display: 'flex', height: 14, borderRadius: 2, overflow: 'hidden', gap: 2, background: palette.grid }}>
              <div style={{ width: `${pct(report.fixedExpenseCents)}%`, background: palette.accentBg }} />
              <div style={{ width: `${pct(report.installmentExpenseCents)}%`, background: palette.amber }} />
              <div style={{ width: `${pct(report.variableExpenseCents)}%`, background: palette.blue }} />
            </div>
            {[
              { l: 'Fixo mensal', v: report.fixedExpenseCents, c: palette.accentBg },
              { l: 'Parcelado', v: report.installmentExpenseCents, c: palette.amber },
              { l: 'Variável', v: report.variableExpenseCents, c: palette.blue },
            ].map((row) => (
              <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: palette.ink }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: row.c }} />
                  {row.l} ({pct(row.v)}%)
                </span>
                <span className="mono" style={{ fontWeight: 700, color: palette.ink }}>{formatBrl(row.v)}</span>
              </div>
            ))}
          </section>

          {/* Monthly Evolution */}
          {report.monthlySeries.length > 1 && (
            <section style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ padding: '7px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
                EVOLUÇÃO MENSAL ({report.monthCount} MESES)
              </div>
              {report.monthlySeries.map((pt, i) => (
                <div
                  key={pt.monthKey}
                  style={{
                    padding: '8px 12px',
                    background: i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11.5,
                  }}
                >
                  <strong style={{ color: palette.ink }}>{formatMonthLabel(pt.monthKey, true)}</strong>
                  <span className="mono" style={{ color: palette.green }}>+{formatPlainNumber(pt.incomeCents)}</span>
                  <span className="mono" style={{ color: palette.red }}>-{formatPlainNumber(pt.expenseCents)}</span>
                  <strong className="mono" style={{ color: pt.netCents >= 0 ? palette.green : palette.red }}>
                    {formatPlainNumber(pt.netCents)}
                  </strong>
                </div>
              ))}
            </section>
          )}

          {/* Budgets Section */}
          <section style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>
                ORÇAMENTOS ({report.budgets.length})
              </span>
              <LedgerButton palette={palette} variant="primary" compact onClick={onNewBudget}>
                <Plus size={12} /> Meta
              </LedgerButton>
            </div>

            {report.budgets.length === 0 ? (
              <div style={{ fontSize: 12, color: palette.muted }}>Nenhuma meta cadastrada.</div>
            ) : (
              report.budgets.map((b) => {
                const tone = b.status === 'exceeded' ? 'red' : b.status === 'warning' ? 'amber' : 'green';
                const color = b.status === 'exceeded' ? palette.red : b.status === 'warning' ? palette.amber : palette.green;
                return (
                  <div key={b.budget.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <CategoryIcon category={b.budget.category} size={13} color={palette.muted} />
                        <strong style={{ fontSize: 12.5, color: palette.ink }}>{b.budget.category}</strong>
                        <StatusBadge
                          label={b.status === 'exceeded' ? 'ESTOURADO' : b.status === 'warning' ? 'ATENÇÃO' : 'OK'}
                          tone={tone}
                          palette={palette}
                        />
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => onEditBudget(b.budget)}
                          className="mono"
                          style={{ border: 'none', background: 'transparent', color, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          {formatBrl(b.spentCents)} / {formatBrl(b.budget.limitCents)}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBudget(b.budget.id)}
                          style={{ border: 'none', background: 'transparent', color: palette.muted, padding: 2, cursor: 'pointer' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </span>
                    </div>
                    <div style={{ height: 6, background: palette.grid, borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.max(2, b.usagePercent))}%`, height: '100%', background: color }} />
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Concentration */}
          <section style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>CONCENTRAÇÃO NO PERÍODO</div>
            {report.concentration.buckets.map((bk) => (
              <div key={bk.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                <span style={{ color: palette.ink }}>{bk.label}</span>
                <strong className="mono" style={{ color: palette.ink }}>
                  {formatBrl(bk.totalCents)} · {bk.percent.toFixed(1)}%
                </strong>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}

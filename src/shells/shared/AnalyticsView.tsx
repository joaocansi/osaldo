import LinearProgress from '@mui/material/LinearProgress';
import { Plus, Trash2 } from 'lucide-react';
import { memo } from 'react';
import {
  formatBrl,
  formatMonthLabel,
  formatPlainNumber,
  type FinanceBudget,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { PeriodRangeBar } from '../../components/shared/PeriodRangeBar';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAnalyticsRange } from '../../hooks/useAnalyticsRange';
import type { ClassicPalette } from '../../theme/classicTokens';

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
  onDeleteBudget,
}: AnalyticsViewProps) {
  const isMobile = platform === 'mobile';
  const editableBudgets = Boolean(onNewBudget && onEditBudget && onDeleteBudget);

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
  const pct = (v: number) => (totalOut > 0 ? ((v / totalOut) * 100).toFixed(1) : '0.0');
  const fixedBarColor = palette.dark ? '#4B6B91' : palette.accentBg;

  const kpis = report
    ? [
        { l: `ENTRADAS (${report.monthCount}M)`, v: formatBrl(report.totalIncomeCents, true), c: palette.green },
        { l: `SAÍDAS (${report.monthCount}M)`, v: formatBrl(-report.totalExpenseCents), c: palette.red },
        {
          l: isMobile ? 'RESULTADO' : 'RESULTADO NO PERÍODO',
          v: formatBrl(report.netCents, true),
          c: report.netCents >= 0 ? palette.green : palette.red,
        },
        {
          l: isMobile ? 'MÉDIA MENSAL' : 'MÉDIA MENSAL DE SAÍDAS',
          v: formatBrl(Math.round(report.totalExpenseCents / Math.max(1, report.monthCount))),
          c: palette.ink,
        },
      ]
    : [];

  const raioXCard = report && (
    <section
      style={{
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: 4,
        padding: isMobile ? 12 : 14,
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? 9 : 12,
      }}
    >
      <div style={{ fontSize: isMobile ? 10 : 11, fontWeight: 700, color: isMobile ? palette.muted : palette.ink }}>
        {isMobile
          ? `RAIO-X DAS SAÍDAS · ${formatBrl(report.totalExpenseCents)}`
          : 'RAIO-X DAS SAÍDAS (FIXO · PARCELADO · VARIÁVEL)'}
      </div>
      <div style={{ display: 'flex', height: isMobile ? 14 : 18, borderRadius: 2, overflow: 'hidden', gap: 2, background: palette.grid }}>
        <div style={{ width: `${pct(report.fixedExpenseCents)}%`, background: fixedBarColor }} />
        <div style={{ width: `${pct(report.installmentExpenseCents)}%`, background: palette.amber }} />
        <div style={{ width: `${pct(report.variableExpenseCents)}%`, background: palette.blue }} />
      </div>
      {[
        { label: isMobile ? 'Fixo mensal' : 'Fixo mensal contínuo', val: report.fixedExpenseCents, color: fixedBarColor },
        { label: 'Parcelado', val: report.installmentExpenseCents, color: palette.amber },
        { label: 'Variável', val: report.variableExpenseCents, color: palette.blue },
      ].map((r) => (
        <div
          key={r.label}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: isMobile ? 12 : 12.5 }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: isMobile ? 6 : 8, color: palette.ink }}>
            <span style={{ width: isMobile ? 9 : 10, height: isMobile ? 9 : 10, borderRadius: 2, background: r.color }} />
            {r.label}
            {isMobile ? ` (${pct(r.val)}%)` : ''}
          </span>
          <span className="tabular" style={{ fontWeight: 700, color: palette.ink }}>
            {formatBrl(r.val)}
            {!isMobile ? ` (${pct(r.val)}%)` : ''}
          </span>
        </div>
      ))}
    </section>
  );

  const concentrationCard = report && (
    <section
      style={{
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: 4,
        padding: isMobile ? 12 : 14,
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? 7 : 8,
      }}
    >
      <div style={{ fontSize: isMobile ? 10 : 11, fontWeight: 700, color: isMobile ? palette.muted : palette.ink }}>
        {isMobile ? 'CONCENTRAÇÃO NO PERÍODO' : 'CONCENTRAÇÃO & TOP CATEGORIAS'}
      </div>
      {report.concentration.buckets.map((b) => (
        <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: isMobile ? 11.5 : 12 }}>
          <span style={{ color: palette.ink }}>{b.label}</span>
          <span className="tabular" style={{ fontWeight: 700, color: palette.ink }}>
            {formatBrl(b.totalCents)} {isMobile ? `· ${b.percent.toFixed(1)}%` : `(${b.percent.toFixed(1)}%)`}
          </span>
        </div>
      ))}
      {!isMobile && report.concentration.topCategories.length > 0 && (
        <>
          <div style={{ height: 1, background: palette.grid, margin: '4px 0' }} />
          {report.concentration.topCategories.slice(0, 4).map((c) => (
            <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ fontWeight: 600, color: palette.ink }}>{c.category}</span>
              <span className="tabular" style={{ fontWeight: 700, color: palette.blue }}>
                {formatBrl(c.totalCents)} ({c.percent.toFixed(1)}%)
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
      <section style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, overflow: 'hidden' }}>
        <div
          style={{
            padding: isMobile ? '7px 12px' : '8px 14px',
            background: palette.head,
            borderBottom: `1px solid ${palette.border}`,
            fontSize: isMobile ? 10 : 10.5,
            fontWeight: 700,
            color: palette.ink,
          }}
        >
          {isMobile
            ? `EVOLUÇÃO MENSAL (${report.monthCount} MESES)`
            : 'EVOLUÇÃO MENSAL NO INTERVALO SELECIONADO'}
        </div>
        {isMobile ? (
          report.monthlySeries.map((pt, i) => (
            <div
              key={pt.monthKey}
              style={{
                padding: '8px 12px',
                background: i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <strong style={{ color: palette.ink }}>{formatMonthLabel(pt.monthKey, true)}</strong>
                <strong className="tabular" style={{ color: pt.netCents >= 0 ? palette.green : palette.red }}>
                  Resultado: {formatBrl(pt.netCents, true)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5 }}>
                <span className="tabular" style={{ color: palette.green }}>
                  Entradas: {formatBrl(pt.incomeCents, true)}
                </span>
                <span className="tabular" style={{ color: palette.red }}>
                  Saídas: {formatBrl(-pt.expenseCents)}
                </span>
              </div>
            </div>
          ))
        ) : (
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
                  <td className="tabular" style={{ padding: '7px 14px', textAlign: 'right', color: palette.green }}>{formatPlainNumber(pt.incomeCents)}</td>
                  <td className="tabular" style={{ padding: '7px 14px', textAlign: 'right', color: palette.red }}>{formatPlainNumber(pt.expenseCents)}</td>
                  <td className="tabular" style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 700, color: pt.netCents >= 0 ? palette.green : palette.red }}>
                    {formatBrl(pt.netCents, true)}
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
      <section
        style={{
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          borderRadius: 4,
          padding: isMobile ? 12 : 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {editableBudgets ? (
          <>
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
                          onClick={() => onEditBudget?.(b.budget)}
                          className="tabular"
                          style={{ border: 'none', background: 'transparent', color, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          {formatBrl(b.spentCents)} / {formatBrl(b.budget.limitCents)}
                        </button>
                        <button
                          type="button"
                          aria-label="Excluir meta"
                          onClick={() => onDeleteBudget?.(b.budget.id)}
                          style={{ border: 'none', background: 'transparent', color: palette.muted, padding: 2, cursor: 'pointer' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </span>
                    </div>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, Math.max(2, b.usagePercent))}
                      sx={{
                        height: 6,
                        borderRadius: '2px',
                        bgcolor: palette.grid,
                        '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: '2px' },
                      }}
                    />
                  </div>
                );
              })
            )}
          </>
        ) : (
          <>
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
                <span className="tabular" style={{ fontWeight: 700, color: palette.ink }}>
                  {formatBrl(b.spentCents)} / {formatBrl(b.budget.limitCents)} ({b.usagePercent}%)
                </span>
              </div>
            ))}
          </>
        )}
      </section>
    );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.canvas }}>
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
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: isMobile ? 12 : 16,
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? 12 : 14,
        }}
      >
        {!report ? (
          <div style={{ color: palette.muted, fontSize: isMobile ? 12.5 : 13 }}>
            {isMobile ? 'Calculando período...' : 'Calculando análises do período...'}
          </div>
        ) : (
          <>
            {/* Range KPI Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
                background: palette.bg,
                border: `1px solid ${palette.border}`,
                borderRadius: 4,
              }}
            >
              {kpis.map((k, i) => (
                <div
                  key={k.l}
                  style={{
                    padding: isMobile ? '9px 10px' : '12px 14px',
                    borderRight: (isMobile ? i % 2 === 0 : i < 3) ? `1px solid ${palette.grid}` : 'none',
                    borderBottom: isMobile && i < 2 ? `1px solid ${palette.grid}` : 'none',
                  }}
                >
                  <div style={{ fontSize: isMobile ? 8.5 : 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
                  <div className="tabular" style={{ fontSize: isMobile ? 13.5 : 16, fontWeight: 700, color: k.c, marginTop: isMobile ? 2 : 3 }}>
                    {k.v}
                  </div>
                </div>
              ))}
            </div>

            {isMobile ? (
              <>
                {raioXCard}
                {monthlySeriesCard}
                {budgetsCard}
                {concentrationCard}
              </>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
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

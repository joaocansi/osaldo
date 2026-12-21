import { useState } from 'react';
import { Download } from 'lucide-react';
import { formatBRL, formatShortMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

const WEEK_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

/**
 * Flutter-faithful expanded Modern `Análises` page (zero dead whitespace, no
 * unused Taxa de Poupança card): 4 KPIs, Raio-X Fixo/Parcelado/Variável,
 * Concentração no Mês (Início/Meio/Fim), Gastos por dia da semana,
 * Onde o dinheiro mais sai, and Evolução de gastos (6 meses).
 */
export function ModernAnalyticsTab({ p }: { p: ModernPalette }) {
  const { month, setMonth } = useSaldo();
  const [rangeMonths, setRangeMonths] = useState<1 | 3 | 6 | 12>(6);
  const { totals: cash } = useCashAccounts();
  const { totals: cards } = useCreditCards();
  const { buildCsv } = useLedgerRegister();
  const { projections, concentration, expenseXRay, monthTransactions } = useAnalytics(rangeMonths === 1 ? 6 : rangeMonths);

  const netWorth = cash.balanceCents - cards.totalOpenInvoicesCents;
  const dailyAvg = Math.round(cash.monthExpenseCents / 30);
  const cardShare =
    cash.monthExpenseCents > 0
      ? Math.round((cards.totalOpenInvoicesCents / cash.monthExpenseCents) * 100)
      : 0;
  const fixedShare =
    expenseXRay.totalCents > 0
      ? Math.round(((expenseXRay.fixedCents + expenseXRay.installmentCents) / expenseXRay.totalCents) * 100)
      : 0;

  // Weekday spending distribution (Mon..Sun)
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  const merchantMap = new Map<string, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== 'expense') continue;
    const [y, m, d] = tx.date.split('-').map(Number);
    const dow = (new Date(y!, m! - 1, d!).getDay() + 6) % 7;
    weekdayTotals[dow] = (weekdayTotals[dow] ?? 0) + tx.amountCents;
    merchantMap.set(tx.name, (merchantMap.get(tx.name) ?? 0) + tx.amountCents);
  }
  const maxWeekday = Math.max(1, ...weekdayTotals);
  const topMerchants = [...merchantMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxProjExp = Math.max(1, ...projections.map((r) => r.expenseCents));

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: p.ink }}>Análises</h1>
          <div style={{ fontSize: 13, color: p.muted, marginTop: 2 }}>
            Raio-X de comprometimento, concentração no mês e comportamento de gastos.
          </div>
        </div>
        <div style={{ display: 'inline-flex', background: p.surface, border: `1px solid ${p.border}`, borderRadius: 12, padding: 3, gap: 2 }}>
          {([1, 3, 6, 12] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setRangeMonths(m)}
              style={{
                height: 30,
                padding: '0 10px',
                borderRadius: 9,
                border: 'none',
                background: rangeMonths === m ? p.primary : 'transparent',
                color: rangeMonths === m ? p.onPrimary : p.muted,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {m === 1 ? 'Mês' : m === 12 ? 'Ano' : `${m}m`}
            </button>
          ))}
        </div>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="Exportar CSV" icon={<Download size={14} />} onClick={() => void navigator.clipboard?.writeText(buildCsv())} />
      </div>

      {/* 4-KPI Strip */}
      <ModernCard p={p} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {[
          ['Patrimônio líquido', formatBRL(netWorth), `Contas ${formatBRL(cash.balanceCents)} – Faturas ${formatBRL(cards.totalOpenInvoicesCents)}`, p.ink],
          ['Média de gasto diário', formatBRL(dailyAvg), 'por dia no período', p.ink],
          ['Concentração em cartões', `${cardShare}%`, 'das despesas totais', p.blue],
          ['Comprometimento fixo', `${fixedShare}%`, 'fixos + parcelados no mês', p.amber],
        ].map(([l, v, s, c]) => (
          <div key={l}>
            <div style={{ fontSize: 12, color: p.muted }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: c, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{v}</div>
            <div style={{ fontSize: 11.5, color: p.muted, marginTop: 4 }}>{s}</div>
          </div>
        ))}
      </ModernCard>

      {/* Row 1: Raio-X + Concentração no Mês */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15, color: p.ink }}>Raio-X dos gastos (Fixo · Parcelado · Variável)</strong>
            <strong style={{ fontSize: 13.5, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(expenseXRay.totalCents)}</strong>
          </div>
          <ModernProgressBar
            p={p}
            ratio={expenseXRay.totalCents > 0 ? expenseXRay.fixedCents / expenseXRay.totalCents : 0}
            secondaryRatio={expenseXRay.totalCents > 0 ? expenseXRay.installmentCents / expenseXRay.totalCents : 0}
            color={p.ink}
            secondaryColor={p.blue}
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              ['Fixo', expenseXRay.fixedCents, p.ink],
              ['Parcelado', expenseXRay.installmentCents, p.blue],
              ['Variável', expenseXRay.variableCents, p.muted],
            ].map(([lbl, cents, dot]) => (
              <div key={lbl as string} style={{ padding: 12, borderRadius: 12, background: p.surfaceAlt, border: `1px solid ${p.border}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: p.muted }}>
                  <span style={{ width: 7, height: 7, borderRadius: 99, background: dot as string }} />
                  {lbl as string}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: p.ink, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  {formatBRL(cents as number)}
                </div>
              </div>
            ))}
          </div>
        </ModernCard>

        <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15, color: p.ink }}>Concentração de gastos no mês</strong>
            <span style={{ fontSize: 12, color: p.muted }}>Início · Meio · Final</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {concentration.buckets.map((b) => (
              <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: p.ink, fontWeight: 600 }}>{b.label}</span>
                  <span style={{ color: p.ink, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatBRL(b.totalCents)} ({b.percent.toFixed(1)}%)
                  </span>
                </div>
                <ModernProgressBar p={p} ratio={b.percent / 100} color={p.blue} />
              </div>
            ))}
          </div>
        </ModernCard>
      </div>

      {/* Row 2: Gastos por dia da semana + Onde o dinheiro mais sai */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <strong style={{ fontSize: 15, color: p.ink }}>Gastos por dia da semana</strong>
          <div style={{ height: 120, display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            {WEEK_LABELS.map((w, idx) => {
              const v = weekdayTotals[idx] ?? 0;
              const pct = Math.max(8, Math.round((v / maxWeekday) * 100));
              return (
                <div key={w} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
                  <div title={formatBRL(v)} style={{ width: '100%', height: `${pct}%`, borderRadius: 6, background: v > 0 ? p.blue : p.surfaceAlt }} />
                  <span style={{ fontSize: 11.5, color: p.muted }}>{w}</span>
                </div>
              );
            })}
          </div>
        </ModernCard>

        <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 15, color: p.ink }}>Onde o dinheiro mais sai</strong>
            <span style={{ fontSize: 12, color: p.muted }}>Top estabelecimentos</span>
          </div>
          {topMerchants.length === 0 ? (
            <div style={{ fontSize: 13, color: p.muted }}>Nenhuma despesa registrada no período.</div>
          ) : (
            topMerchants.map(([name, cents]) => (
              <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                <span style={{ color: p.ink, fontWeight: 600 }}>{name}</span>
                <strong style={{ color: p.red, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(cents)}</strong>
              </div>
            ))
          )}
        </ModernCard>
      </div>

      {/* Row 3: Evolução de gastos (Full Width) */}
      <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15, color: p.ink }}>Evolução de gastos</strong>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: p.muted }}>{projections.length} MESES</span>
        </div>
        <div style={{ height: 130, display: 'flex', alignItems: 'flex-end', gap: 14 }}>
          {projections.map((row) => {
            const pct = Math.max(8, Math.round((row.expenseCents / maxProjExp) * 100));
            return (
              <div key={row.monthKey} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: p.muted, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(row.expenseCents)}</span>
                <div style={{ width: '100%', height: `${pct}%`, borderRadius: 8, background: p.red, opacity: 0.8 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: p.ink }}>{formatShortMonthLabel(row.monthKey)}</span>
              </div>
            );
          })}
        </div>
      </ModernCard>
    </div>
  );
}

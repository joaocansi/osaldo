import { formatBRL, formatShortDate, formatShortMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ModernButton, ModernCard, ModernMonthStepper } from '../ui/ModernPrimitives';

/**
 * Modern Desktop `Início` Bento Dashboard faithful to the Flutter Modern UI:
 * Free-to-Spend dark hero card + Entradas/Saídas, 3m Cash-Flow Evolution chart,
 * Accounts & Cards list, and Recent Transactions.
 */
export function ModernDashboardTab({
  p,
  onRegister,
  onOpenExtrato,
}: {
  p: ModernPalette;
  onRegister: () => void;
  onOpenExtrato: () => void;
}) {
  const { snapshot, month, setMonth } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { monthTransactions } = useLedgerRegister();
  const { projections } = useAnalytics(3);

  const freeToSpend = cash.balanceCents - cash.plannedOutflowCents - cardTotals.totalOpenInvoicesCents;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <span style={{ fontSize: 14, color: p.muted, flex: 1 }}>
          Olá, {snapshot.displayName ?? 'Usuário'}
        </span>
        <ModernButton p={p} label="+ Registrar" primary onClick={onRegister} />
      </div>

      {/* Top 3 KPI Bento Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 14 }}>
        <div
          style={{
            background: p.heroBg,
            color: p.heroInk,
            borderRadius: 16,
            padding: 22,
            border: `1px solid ${p.border}`,
          }}
        >
          <div style={{ fontSize: 13, opacity: 0.72 }}>Livre para gastar</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(freeToSpend)}
          </div>
          <div style={{ fontSize: 12, opacity: 0.65, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
            Contas {formatBRL(cash.balanceCents)} – Pendentes {formatBRL(cash.plannedOutflowCents)} – Faturas {formatBRL(cardTotals.totalOpenInvoicesCents)}
          </div>
        </div>
        <ModernCard p={p}>
          <div style={{ fontSize: 13, color: p.muted }}>Entradas</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: p.green, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(cash.monthIncomeCents)}
          </div>
          <div style={{ fontSize: 12, color: p.muted, marginTop: 6 }}>no mês</div>
        </ModernCard>
        <ModernCard p={p}>
          <div style={{ fontSize: 13, color: p.muted }}>Saídas</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: p.red, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(cash.monthExpenseCents)}
          </div>
          <div style={{ fontSize: 12, color: p.muted, marginTop: 6 }}>no mês</div>
        </ModernCard>
      </div>

      {/* Bento Main Split */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 14.5, color: p.ink }}>Evolução do caixa</strong>
            <span style={{ fontSize: 12, color: p.muted }}>Projeção 3m</span>
          </div>
          <div style={{ height: 140, borderRadius: 12, background: p.surfaceAlt, border: `1px solid ${p.border}`, display: 'flex', alignItems: 'flex-end', gap: 14, padding: 16 }}>
            {projections.map((row) => {
              const maxAbs = Math.max(1, ...projections.map((x) => Math.abs(x.endBalanceCents)));
              const hPct = Math.max(12, Math.round((Math.abs(row.endBalanceCents) / maxAbs) * 100));
              return (
                <div key={row.monthKey} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ width: '100%', height: `${hPct}%`, borderRadius: 6, background: row.endBalanceCents >= 0 ? p.green : p.red, opacity: 0.85 }} />
                </div>
              );
            })}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {projections.map((row) => (
              <div key={row.monthKey}>
                <div style={{ fontSize: 11.5, color: p.muted }}>{formatShortMonthLabel(row.monthKey)}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: row.endBalanceCents >= 0 ? p.green : p.red, fontVariantNumeric: 'tabular-nums' }}>
                  {formatBRL(row.endBalanceCents)}
                </div>
              </div>
            ))}
          </div>
        </ModernCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ModernCard p={p}>
            <strong style={{ fontSize: 14.5, color: p.ink }}>Contas e cartões</strong>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {overviews.map((o) => (
                <div key={o.account.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: `1px solid ${p.border}`, fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: p.ink }}>{o.account.name}</span>
                  <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: o.currentBalanceCents < 0 ? p.red : p.ink }}>
                    {formatBRL(o.currentBalanceCents)}
                  </span>
                </div>
              ))}
              {cards.map((c) => (
                <div key={c.card.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: `1px solid ${p.border}`, fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: p.ink }}>
                    {c.card.name}{c.card.lastFourDigits ? ` · •••• ${c.card.lastFourDigits}` : ''}
                  </span>
                  <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: p.red }}>
                    {formatBRL(c.remainingCents)}
                  </span>
                </div>
              ))}
            </div>
          </ModernCard>

          <ModernCard p={p}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14.5, color: p.ink }}>Transações recentes</strong>
              <button type="button" onClick={onOpenExtrato} style={{ background: 'none', border: 'none', color: p.blue, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Ver todas
              </button>
            </div>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {monthTransactions.slice(0, 4).map((tx) => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <div>
                    <div style={{ fontWeight: 600, color: p.ink }}>{tx.name}</div>
                    <div style={{ fontSize: 11.5, color: p.muted }}>{tx.category} · {formatShortDate(tx.date)}</div>
                  </div>
                  <span style={{ fontWeight: 700, color: tx.type === 'income' ? p.green : p.red, fontVariantNumeric: 'tabular-nums' }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          </ModernCard>
        </div>
      </div>
    </div>
  );
}

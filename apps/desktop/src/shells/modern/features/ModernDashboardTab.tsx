import { ArrowRight, CreditCard, Wallet } from 'lucide-react';
import {
  formatBRL,
  formatShortDate,
  formatShortMonthLabel,
  type FinanceAccount,
} from '@saldo/core';
import {
  resolveCardVisualTheme,
  type ModernPalette,
} from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { CategoryIcon } from '../ui/CategoryIcons';
import { DayBadge } from '../ui/DayBadge';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';
import { RegisterSplitButton } from '../ui/RegisterSplitButton';

/** Smooth SVG area chart for `Evolução do caixa (Projeção 3m)`. */
function CashEvolutionAreaChart({
  p,
  values,
  labels,
}: {
  p: ModernPalette;
  values: number[];
  labels: string[];
}) {
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(100, ...values);
  const span = Math.max(1, maxVal - minVal);
  const width = 460;
  const height = 148;
  const padY = 18;

  const pts = values.map((v, i) => {
    const x = values.length <= 1 ? width / 2 : (i / (values.length - 1)) * width;
    const y = padY + (1 - (v - minVal) / span) * (height - padY * 2);
    return { x, y };
  });

  const linePath = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const strokeColor = (values[values.length - 1] ?? 0) >= 0 ? p.ink : p.red;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 156, overflow: 'visible' }}>
        <defs>
          <linearGradient id="cashAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={0}
            x2={width}
            y1={height * f}
            y2={height * f}
            stroke={p.border}
            strokeDasharray="3 4"
            strokeWidth={1}
          />
        ))}
        <path d={areaPath} fill="url(#cashAreaGrad)" />
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((pt, idx) => (
          <circle key={idx} cx={pt.x} cy={pt.y} r={4.5} fill={p.surface} stroke={strokeColor} strokeWidth={2.5} />
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: p.muted }}>
        {labels.map((l) => <span key={l}>{l}</span>)}
      </div>
    </div>
  );
}

/**
 * Flutter-faithful Modern `Início` Bento Dashboard:
 * Header + split `+ Registrar | ▾`, 3-card Hero/Income/Expense strip,
 * Evolução do caixa SVG area chart, Contas e cartões with bank icons & card bars,
 * Próximos vencimentos with DayBadge + inline Pagar, Transações recentes, and Gastos por categoria.
 */
export function ModernDashboardTab({
  p,
  onNewExpense,
  onNewIncome,
  onTransfer,
  onOpenAI,
  onOpenExtrato,
  onOpenFixed,
  onSelectAccount,
}: {
  p: ModernPalette;
  onNewExpense: () => void;
  onNewIncome: () => void;
  onTransfer: () => void;
  onOpenAI: () => void;
  onOpenExtrato: () => void;
  onOpenFixed: () => void;
  onSelectAccount: (acc: FinanceAccount) => void;
}) {
  const { snapshot, month, setMonth } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const { monthTransactions, togglePaid, accountById } = useLedgerRegister();
  const { projections, concentration, availableBalanceForMonthCents, projectedAfterCardsCents } = useAnalytics(3);

  const freeToSpend = projectedAfterCardsCents;
  const upcoming = monthTransactions
    .filter((t) => t.type === 'expense' && t.status !== 'paid')
    .slice(0, 4);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <span style={{ fontSize: 15, fontWeight: 500, color: p.muted, flex: 1 }}>
          Olá, {snapshot.displayName ?? 'João'}
        </span>
        <RegisterSplitButton
          p={p}
          onNewExpense={onNewExpense}
          onNewIncome={onNewIncome}
          onTransfer={onTransfer}
          onOpenAI={onOpenAI}
        />
      </div>

      {/* Top 3 Hero Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1.8fr) 1fr 1fr', gap: 14 }}>
        <div
          style={{
            background: p.heroBg,
            color: p.heroInk,
            borderRadius: 16,
            padding: '22px 24px',
            border: `1px solid ${p.border}`,
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 600, opacity: 0.72 }}>Livre para gastar</div>
          <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(freeToSpend)}
          </div>
          <div style={{ fontSize: 12.5, opacity: 0.65, marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
            {cash.isFutureMonth ? 'Saldo previsto' : 'Contas'} {formatBRL(availableBalanceForMonthCents)}
            {cash.plannedInflowCents > 0 ? ` + Prev. entradas ${formatBRL(cash.plannedInflowCents)}` : ''}
            {' '}– Pendentes {formatBRL(cash.plannedOutflowCents)} – Faturas {formatBRL(cardTotals.totalOpenInvoicesCents)}
          </div>
        </div>
        <ModernCard p={p} style={{ padding: '22px 24px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: p.muted }}>Entradas</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: p.green, letterSpacing: '-0.02em', marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(cash.totalMonthIncomeCents)}
          </div>
          <div style={{ fontSize: 12.5, color: p.muted, marginTop: 8 }}>no mês</div>
        </ModernCard>
        <ModernCard p={p} style={{ padding: '22px 24px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: p.muted }}>Saídas</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: p.red, letterSpacing: '-0.02em', marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(cash.totalMonthExpenseCents)}
          </div>
          <div style={{ fontSize: 12.5, color: p.muted, marginTop: 8 }}>no mês</div>
        </ModernCard>
      </div>

      {/* Main 2-Column Bento */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }}>
        {/* Left: Evolução do caixa + Próximos vencimentos */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15.5, color: p.ink }}>Evolução do caixa</strong>
              <span style={{ fontSize: 12, color: p.muted }}>Projeção 3m</span>
            </div>
            <CashEvolutionAreaChart
              p={p}
              values={projections.map((x) => x.endBalanceCents)}
              labels={projections.map((x) => formatShortMonthLabel(x.monthKey).split(' ')[0] ?? '')}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, paddingTop: 10, borderTop: `1px solid ${p.border}` }}>
              {projections.map((row) => (
                <div key={row.monthKey}>
                  <div style={{ fontSize: 11.5, color: p.muted }}>{formatShortMonthLabel(row.monthKey)}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: row.endBalanceCents >= 0 ? p.green : p.red, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>
                    {formatBRL(row.endBalanceCents)}
                  </div>
                </div>
              ))}
            </div>
          </ModernCard>

          {upcoming.length > 0 && (
            <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 15, color: p.ink }}>Próximos vencimentos</strong>
                <button type="button" onClick={onOpenFixed} style={{ background: 'none', border: 'none', color: p.blue, fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                  Ver agenda <ArrowRight size={13} />
                </button>
              </div>
              {upcoming.map((tx) => (
                <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottom: `1px solid ${p.border}` }}>
                  <DayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: p.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.name}</div>
                    <div style={{ fontSize: 11.5, color: p.muted }}>{accountById.get(tx.accountId)?.name ?? 'Conta'} · Pendente</div>
                  </div>
                  <strong style={{ fontSize: 13.5, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(tx.amountCents)}</strong>
                  <ModernButton p={p} label="Pagar" compact onClick={() => void togglePaid(tx)} />
                </div>
              ))}
            </ModernCard>
          )}
        </div>

        {/* Right: Contas e cartões + Transações recentes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ fontSize: 15.5, color: p.ink }}>Contas e cartões</strong>
            {overviews.length === 0 && cards.length === 0 ? (
              <div style={{ fontSize: 13, color: p.muted }}>Nenhuma conta ou cartão cadastrado ainda.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {overviews.map((o) => {
                  const displayBal = cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents;
                  return (
                    <button
                      key={o.account.id}
                      type="button"
                      onClick={() => onSelectAccount(o.account)}
                      style={{ background: 'transparent', border: 'none', borderBottom: `1px solid ${p.border}`, padding: '4px 0 10px', display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer', width: '100%' }}
                    >
                      <div style={{ width: 34, height: 34, borderRadius: 99, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Wallet size={16} color={p.muted} />
                      </div>
                      <span style={{ flex: 1, textAlign: 'left', fontSize: 14, fontWeight: 600, color: p.ink }}>{o.account.name}</span>
                      <strong style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums', color: displayBal < 0 ? p.red : p.ink }}>
                        {formatBRL(displayBal)}
                      </strong>
                    </button>
                  );
                })}
                {cards.map((c) => {
                  const theme = resolveCardVisualTheme(c.card.name, c.card.cardStyle);
                  return (
                    <button
                      key={c.card.id}
                      type="button"
                      onClick={() => onSelectAccount(c.card)}
                      style={{ background: 'transparent', border: 'none', borderBottom: `1px solid ${p.border}`, padding: '4px 0 10px', display: 'flex', flexDirection: 'column', gap: 7, cursor: 'pointer', width: '100%' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%' }}>
                        <div style={{ width: 34, height: 34, borderRadius: 99, background: `linear-gradient(135deg, ${theme.gradient[0]}, ${theme.gradient[2]})`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <CreditCard size={16} color="#FFFFFF" />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left' }}>
                          <div style={{ fontSize: 14, fontWeight: 600, color: p.ink }}>{c.card.name}</div>
                          <div style={{ fontSize: 11.5, color: p.muted }}>
                            {c.card.cardBrand ? `${c.card.cardBrand} · ` : ''}
                            {c.card.lastFourDigits ? `•••• ${c.card.lastFourDigits}` : 'Cartão de crédito'}
                          </div>
                        </div>
                        <strong style={{ fontSize: 14, fontVariantNumeric: 'tabular-nums', color: p.ink }}>
                          {formatBRL(c.remainingCents)}
                        </strong>
                      </div>
                      <div style={{ paddingLeft: 45, width: '100%', boxSizing: 'border-box' }}>
                        <ModernProgressBar p={p} ratio={c.usageRatio} color={c.usageRatio >= 0.85 ? p.red : p.blue} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </ModernCard>

          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15.5, color: p.ink }}>Transações recentes</strong>
              <button type="button" onClick={onOpenExtrato} style={{ background: 'none', border: 'none', color: p.blue, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Ver todas
              </button>
            </div>
            {monthTransactions.length === 0 ? (
              <div style={{ fontSize: 13, color: p.muted }}>Nenhuma transação registrada neste mês.</div>
            ) : (
              monthTransactions.slice(0, 5).map((tx) => (
                <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CategoryIcon category={tx.category} size={15} color={p.muted} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: p.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.name}</div>
                    <div style={{ fontSize: 11.5, color: p.muted }}>{tx.category} · {formatShortDate(tx.date)}</div>
                  </div>
                  <strong style={{ fontSize: 13.5, fontVariantNumeric: 'tabular-nums', color: tx.type === 'income' ? p.green : p.red }}>
                    {tx.type === 'income' ? '+' : '-'} {formatBRL(tx.amountCents)}
                  </strong>
                </div>
              ))
            )}
          </ModernCard>
        </div>
      </div>

      {/* Bottom Full-Width Gastos por Categoria */}
      <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15.5, color: p.ink }}>Gastos por categoria</strong>
          <strong style={{ fontSize: 14, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(concentration.totalExpenseCents)}</strong>
        </div>
        {concentration.topCategories.length === 0 ? (
          <div style={{ fontSize: 13, color: p.muted }}>Suas despesas categorizadas aparecerão aqui.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {concentration.topCategories.slice(0, 6).map((c) => (
              <div key={c.category} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CategoryIcon category={c.category} size={14} color={p.muted} />
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: p.ink }}>{c.category}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
                    {formatBRL(c.totalCents)} ({c.percent.toFixed(0)}%)
                  </span>
                </div>
                <ModernProgressBar p={p} ratio={c.percent / 100} color={p.blue} />
              </div>
            ))}
          </div>
        )}
      </ModernCard>
    </div>
  );
}

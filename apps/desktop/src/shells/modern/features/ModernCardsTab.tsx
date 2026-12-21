import { useState } from 'react';
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  formatBRL,
  formatShortDate,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import {
  resolveCardVisualTheme,
  type ModernPalette,
} from '@saldo/design-tokens';
import { useCashAccounts, useCreditCards, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/**
 * Flutter-faithful Option 2 Credit Cards view with physical bank-gradient card
 * banners, EMV chip, decorative radial rings, two-tone usage bar, direct Pay
 * Invoice CTA, and right-side Invoice Inspector + full card detail drill-down.
 */
export function ModernCardsTab({
  p,
  onNewCard,
  onEditCard,
  onOpenCard,
  onPayInvoice,
}: {
  p: ModernPalette;
  onNewCard: () => void;
  onEditCard: (card: FinanceAccount) => void;
  onOpenCard: (card: FinanceAccount) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { summaries, totals } = useCreditCards();
  const { deleteAccount } = useCashAccounts();
  const { monthTransactions } = useLedgerRegister();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inspected = summaries.find((s) => s.card.id === selectedId) ?? summaries[0] ?? null;
  const invoiceCharges = inspected
    ? monthTransactions.filter((t) => t.accountId === inspected.card.id || t.targetAccountId === inspected.card.id)
    : [];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: p.ink }}>
          Cartões de crédito
        </h1>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="Novo cartão" icon={<Plus size={16} />} primary onClick={onNewCard} />
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['Faturas abertas', formatBRL(totals.totalOpenInvoicesCents), totals.totalOpenInvoicesCents > 0 ? p.red : p.ink],
          ['Limite disponível', formatBRL(totals.totalAvailableCents), p.green],
          ['Limite total', formatBRL(totals.totalLimitCents), p.ink],
          ['Uso global', `${Math.round(totals.usageRatio * 100)}%`, p.blue],
        ].map(([lbl, val, col]) => (
          <ModernCard key={lbl} p={p} style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>{lbl}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: col, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
          </ModernCard>
        ))}
      </div>

      {summaries.length === 0 ? (
        <ModernCard p={p} style={{ textAlign: 'center', padding: 40 }}>
          <CreditCard size={28} color={p.muted} />
          <div style={{ fontSize: 16, fontWeight: 700, color: p.ink, marginTop: 10 }}>Nenhum cartão cadastrado</div>
          <div style={{ fontSize: 13, color: p.muted, marginTop: 4, marginBottom: 16 }}>
            Adicione seus cartões para acompanhar faturas, limite disponível e parcelas.
          </div>
          <ModernButton p={p} label="Adicionar cartão" primary onClick={onNewCard} />
        </ModernCard>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 16, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {summaries.map((s) => {
              const theme = resolveCardVisualTheme(s.card.name, s.card.cardStyle);
              const pct = Math.min(100, Math.round(s.usageRatio * 100));
              const monthRatio = s.card.creditLimitCents > 0 ? s.remainingCents / s.card.creditLimitCents : 0;
              const futureRatio = Math.max(0, s.usageRatio - monthRatio);
              const isSel = inspected?.card.id === s.card.id;

              return (
                <ModernCard
                  key={s.card.id}
                  p={p}
                  onClick={() => setSelectedId(s.card.id)}
                  style={{ padding: 18, borderColor: isSel ? p.blue : p.border, display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  {/* Physical-style Bank Card Banner */}
                  <div
                    style={{
                      position: 'relative',
                      overflow: 'hidden',
                      borderRadius: 14,
                      padding: 18,
                      background: `linear-gradient(135deg, ${theme.gradient[0]}, ${theme.gradient[1]}, ${theme.gradient[2]})`,
                      border: '1px solid rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                    }}
                  >
                    <div style={{ position: 'absolute', right: -26, top: -30, width: 126, height: 126, borderRadius: 999, background: 'rgba(255,255,255,0.08)' }} />
                    <div style={{ position: 'absolute', right: 26, bottom: -40, width: 104, height: 104, borderRadius: 999, background: 'rgba(255,255,255,0.05)' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
                      {/* Metallic EMV chip */}
                      <div style={{ width: 32, height: 22, borderRadius: 5, background: theme.chip, border: '1px solid rgba(255,255,255,0.35)' }} />
                      <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.9, letterSpacing: '0.04em' }}>
                        {(s.card.cardBrand ?? 'CRÉDITO').toUpperCase()}
                      </span>
                    </div>
                    <div style={{ marginTop: 18, position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 800 }}>{s.card.name}</div>
                        <div style={{ fontSize: 12, opacity: 0.82, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                          {s.card.lastFourDigits ? `•••• •••• •••• ${s.card.lastFourDigits}` : `Fecha dia ${s.card.closingDay} · Vence dia ${s.card.dueDay}`}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, opacity: 0.78 }}>Fatura atual</div>
                        <div style={{ fontSize: 19, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(s.remainingCents)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Glanceable Limit Breakdown */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <ModernProgressBar
                      p={p}
                      ratio={monthRatio}
                      secondaryRatio={futureRatio}
                      color={pct >= 85 ? p.red : p.blue}
                      secondaryColor={p.amber}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: p.muted, fontVariantNumeric: 'tabular-nums' }}>
                      <span>Disponível: <strong style={{ color: p.green }}>{formatBRL(s.availableLimitCents)}</strong></span>
                      <span>Limite: <strong style={{ color: p.ink }}>{formatBRL(s.card.creditLimitCents)}</strong> ({pct}%)</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: `1px solid ${p.border}` }}>
                      <span style={{ fontSize: 12, color: p.muted }}>Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay}</span>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {s.remainingCents > 0 && (
                          <ModernButton p={p} label="Pagar fatura" compact primary onClick={() => onPayInvoice(s)} />
                        )}
                        <button type="button" title="Editar" onClick={(e) => { e.stopPropagation(); onEditCard(s.card); }} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                          <Pencil size={15} />
                        </button>
                        <button type="button" title="Excluir" onClick={(e) => { e.stopPropagation(); void deleteAccount(s.card.id); }} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </ModernCard>
              );
            })}
          </div>

          {inspected && (
            <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>Fatura · {inspected.card.name}</div>
                  <div style={{ fontSize: 12, color: p.muted }}>
                    Total {formatBRL(inspected.totalChargesCents)} · Pago {formatBRL(inspected.paidCents)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <ModernButton p={p} label="Ver fatura" compact onClick={() => onOpenCard(inspected.card)} />
                  {inspected.remainingCents > 0 && (
                    <ModernButton p={p} label="Pagar" compact primary onClick={() => onPayInvoice(inspected)} />
                  )}
                </div>
              </div>
              {invoiceCharges.length === 0 ? (
                <div style={{ fontSize: 13, color: p.muted, padding: '16px 0' }}>Nenhuma compra lançada nesta fatura.</div>
              ) : (
                invoiceCharges.map((tx) => (
                  <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                    <CategoryIcon category={tx.category} size={15} color={p.muted} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: p.ink }}>
                        {tx.name}{tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                      </div>
                      <div style={{ fontSize: 11.5, color: p.muted }}>{formatShortDate(tx.date)} · {tx.category}</div>
                    </div>
                    <strong style={{ fontSize: 13, color: tx.type === 'cardPayment' ? p.green : p.red, fontVariantNumeric: 'tabular-nums' }}>
                      {tx.type === 'cardPayment' ? '+' : '-'}{formatBRL(tx.amountCents)}
                    </strong>
                  </div>
                ))
              )}
            </ModernCard>
          )}
        </div>
      )}
    </div>
  );
}

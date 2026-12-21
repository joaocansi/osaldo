import { useState } from 'react';
import { CheckCircle2, CreditCard, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import {
  formatBRL,
  formatShortDate,
  invoiceStatusLabel,
  type CardInvoiceStatus,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import { useCashAccounts, useCreditCards, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

function statusTone(status: CardInvoiceStatus, p: ModernPalette): { bg: string; fg: string } {
  if (status === 'paid') return { bg: `${p.green}1F`, fg: p.green };
  if (status === 'partial') return { bg: `${p.amber}22`, fg: p.amber };
  if (status === 'open') return { bg: `${p.red}1F`, fg: p.red };
  return { bg: p.surfaceAlt, fg: p.muted };
}

/**
 * Modern Credit Cards view with physical bank-gradient card banners, live invoice status
 * (`Aberta`, `Aberta (parcial)`, `Paga`, `Sem lançamentos`), visible payment history,
 * two-tone limit bar, direct Pay Invoice CTA, and full card detail drill-down.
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
  const { accountById, deleteTransaction } = useLedgerRegister();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inspected = summaries.find((s) => s.card.id === selectedId) ?? summaries[0] ?? null;
  const inspectedTone = inspected ? statusTone(inspected.invoiceStatus, p) : null;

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
          ['Faturas em aberto', formatBRL(totals.totalOpenInvoicesCents), totals.totalOpenInvoicesCents > 0 ? p.red : p.green],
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
            Adicione seus cartões para acompanhar faturas, limite disponível e pagamentos.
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
              const tone = statusTone(s.invoiceStatus, p);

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
                        <div style={{ fontSize: 11, opacity: 0.82 }}>
                          {s.invoiceStatus === 'paid' ? 'Fatura paga' : 'Em aberto'}
                        </div>
                        <div style={{ fontSize: 19, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                          {s.invoiceStatus === 'paid' ? formatBRL(s.totalChargesCents) : formatBRL(s.remainingCents)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Status + Payment Feedback Strip */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: 99,
                        background: tone.bg,
                        color: tone.fg,
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}
                    >
                      {s.invoiceStatus === 'paid' && <CheckCircle2 size={13} />}
                      {invoiceStatusLabel(s.invoiceStatus)}
                    </span>
                    <span style={{ fontSize: 12, color: p.muted, fontVariantNumeric: 'tabular-nums' }}>
                      {s.paidCents > 0
                        ? `Pago ${formatBRL(s.paidCents)} de ${formatBRL(s.totalChargesCents)}${s.remainingCents > 0 ? ` · Resta ${formatBRL(s.remainingCents)}` : ''}`
                        : `Total fatura: ${formatBRL(s.totalChargesCents)}`}
                    </span>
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
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                        {s.remainingCents > 0 && (
                          <ModernButton p={p} label={s.paidCents > 0 ? 'Pagar restante' : 'Pagar fatura'} compact primary onClick={() => onPayInvoice(s)} />
                        )}
                        <button type="button" title="Editar" onClick={() => onEditCard(s.card)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                          <Pencil size={15} />
                        </button>
                        <button type="button" title="Excluir" onClick={() => void deleteAccount(s.card.id)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </ModernCard>
              );
            })}
          </div>

          {inspected && inspectedTone && (
            <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>Fatura · {inspected.card.name}</span>
                    <span style={{ padding: '2px 8px', borderRadius: 99, background: inspectedTone.bg, color: inspectedTone.fg, fontSize: 11, fontWeight: 700 }}>
                      {invoiceStatusLabel(inspected.invoiceStatus)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: p.muted, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                    Total {formatBRL(inspected.totalChargesCents)} · Pago {formatBRL(inspected.paidCents)} · Em aberto <strong style={{ color: inspected.remainingCents > 0 ? p.red : p.green }}>{formatBRL(inspected.remainingCents)}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <ModernButton p={p} label="Ver detalhes" compact onClick={() => onOpenCard(inspected.card)} />
                  {inspected.remainingCents > 0 && (
                    <ModernButton p={p} label="Pagar" compact primary onClick={() => onPayInvoice(inspected)} />
                  )}
                </div>
              </div>

              {/* Payments History Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, borderRadius: 12, background: p.surfaceAlt, border: `1px solid ${p.border}` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: p.ink }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Receipt size={13} color={p.green} />
                    Pagamentos registrados ({inspected.payments.length})
                  </span>
                  <span style={{ color: p.green, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(inspected.paidCents)}</span>
                </div>
                {inspected.payments.length === 0 ? (
                  <div style={{ fontSize: 12, color: p.muted }}>Nenhum pagamento registrado para esta fatura.</div>
                ) : (
                  inspected.payments.map((pay) => (
                    <div key={pay.id} style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6, borderTop: `1px solid ${p.border}` }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: p.ink }}>
                          Pago via {accountById.get(pay.accountId)?.name ?? 'Conta'}
                        </div>
                        <div style={{ fontSize: 11, color: p.muted }}>
                          {formatShortDate(pay.date)}{pay.notes ? ` · ${pay.notes}` : ''}
                        </div>
                      </div>
                      <strong style={{ fontSize: 12.5, color: p.green, fontVariantNumeric: 'tabular-nums' }}>
                        +{formatBRL(pay.amountCents)}
                      </strong>
                      <button
                        type="button"
                        title="Remover pagamento"
                        onClick={() => void deleteTransaction(pay, 'onlyThis')}
                        style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Purchases Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: p.muted }}>
                  COMPRAS DA FATURA ({inspected.charges.length})
                </div>
                {inspected.charges.length === 0 ? (
                  <div style={{ fontSize: 13, color: p.muted, padding: '8px 0' }}>Nenhuma compra lançada nesta fatura.</div>
                ) : (
                  inspected.charges.map((tx) => (
                    <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                      <CategoryIcon category={tx.category} size={15} color={p.muted} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: p.ink }}>
                          {tx.name}{tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                        </div>
                        <div style={{ fontSize: 11.5, color: p.muted }}>{formatShortDate(tx.date)} · {tx.category}</div>
                      </div>
                      <strong style={{ fontSize: 13, color: p.red, fontVariantNumeric: 'tabular-nums' }}>
                        -{formatBRL(tx.amountCents)}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </ModernCard>
          )}
        </div>
      )}
    </div>
  );
}

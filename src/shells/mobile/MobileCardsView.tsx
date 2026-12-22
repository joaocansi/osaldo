import { Plus } from 'lucide-react';
import { useState } from 'react';
import {
  formatBrl,
  formatShortDate,
  type CardInvoiceStatus,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge, type BadgeTone } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileCardsViewProps {
  summaries: CardInvoiceSummary[];
  accounts: FinanceAccount[];
  palette: ClassicPalette;
  onNewCard: () => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
  onEditCard: (card: FinanceAccount) => void;
}

function badgeFor(st: CardInvoiceStatus): { label: string; tone: BadgeTone } {
  switch (st) {
    case 'paid':
      return { label: 'PAGA', tone: 'green' };
    case 'partial':
      return { label: 'PARCIAL', tone: 'amber' };
    case 'open':
      return { label: 'ABERTA', tone: 'red' };
    default:
      return { label: 'SEM LANÇAMENTOS', tone: 'muted' };
  }
}

/** Mobile Classic Credit Cards screen with invoice status badges & payment history. */
export function MobileCardsView({
  summaries,
  accounts,
  palette,
  onNewCard,
  onPayInvoice,
  onEditCard,
}: MobileCardsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const accMap = new Map(accounts.map((a) => [a.id, a.name]));

  const totalOpen = summaries.reduce((s, c) => s + c.remainingCents, 0);
  const totalAvail = summaries.reduce((s, c) => s + c.availableLimitCents, 0);
  const totalLimit = summaries.reduce((s, c) => s + c.card.creditLimitCents, 0);
  const globalUsage = totalLimit > 0 ? Math.round(((totalLimit - totalAvail) / totalLimit) * 100) : 0;

  const allPayments = summaries.flatMap((s) =>
    s.payments.map((p) => ({ payment: p, cardName: s.card.name, status: s.invoiceStatus })),
  );

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.bg }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {[
          { l: 'FATURAS ABERTAS', v: formatBrl(totalOpen), c: totalOpen > 0 ? palette.red : palette.green },
          { l: 'DISPONÍVEL', v: formatBrl(totalAvail), c: palette.green },
          { l: 'USO GLOBAL', v: `${globalUsage}%`, c: palette.blue },
        ].map((k, i) => (
          <div key={k.l} style={{ padding: '9px 10px', borderRight: i < 2 ? `1px solid ${palette.grid}` : 'none' }}>
            <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: k.c, marginTop: 2 }}>{k.v}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: '9px 12px', background: palette.toolbar, borderBottom: `1px solid ${palette.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <LedgerButton palette={palette} variant="primary" compact onClick={onNewCard}>
          <Plus size={13} /> Novo cartão
        </LedgerButton>
        <span style={{ fontSize: 11, color: palette.muted }}>{summaries.length} cartões ativos</span>
      </div>

      {summaries.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
          Nenhum cartão cadastrado.
        </div>
      ) : (
        summaries.map((s, idx) => {
          const st = badgeFor(s.invoiceStatus);
          const expanded = expandedId === s.card.id;
          return (
            <div key={s.card.id} style={{ background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd, borderBottom: `1px solid ${palette.grid}` }}>
              <div style={{ padding: 12, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <MethodIcon kind="card" size={14} color={palette.accentBg} />
                    <strong style={{ fontSize: 13, color: palette.ink }}>
                      {s.card.name}
                      {s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                    </strong>
                    <StatusBadge label={st.label} tone={st.tone} palette={palette} />
                  </div>
                  <div style={{ fontSize: 10.5, color: palette.muted, marginTop: 4 }}>
                    Fecha {s.card.closingDay} · Vence {s.card.dueDay} · Pago {formatBrl(s.paidCents)}
                  </div>
                  <div style={{ height: 5, background: palette.grid, borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.round(s.usageRatio * 100))}%`, height: '100%', background: palette.blue }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, fontSize: 10, color: palette.muted }}>
                    <span>Disp. {formatBrl(s.availableLimitCents)} ({Math.round(s.usageRatio * 100)}%)</span>
                    <span style={{ display: 'inline-flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : s.card.id)}
                        style={{ border: 'none', background: 'transparent', color: palette.blue, fontSize: 10.5, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        Fatura ({s.charges.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCard(s.card)}
                        style={{ border: 'none', background: 'transparent', color: palette.muted, fontSize: 10.5, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        Editar
                      </button>
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
                  <span className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: s.remainingCents > 0 ? palette.red : palette.green }}>
                    {formatBrl(s.remainingCents)}
                  </span>
                  {s.remainingCents > 0 && (
                    <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(s)}>
                      Pagar
                    </LedgerButton>
                  )}
                </div>
              </div>

              {expanded && (
                <div style={{ padding: '8px 12px', background: palette.toolbar, borderTop: `1px solid ${palette.grid}` }}>
                  {s.charges.length === 0 ? (
                    <div style={{ fontSize: 11.5, color: palette.muted }}>Sem compras nesta fatura.</div>
                  ) : (
                    s.charges.map((c) => (
                      <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 11.5 }}>
                        <span style={{ color: palette.ink }}>{formatShortDate(c.date)} · {c.name}</span>
                        <span className="mono" style={{ fontWeight: 700, color: palette.red }}>{formatBrl(c.amountCents)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Payment History Section */}
      <div style={{ padding: '8px 12px', background: palette.head, borderTop: `1px solid ${palette.border}`, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
        PAGAMENTOS DE FATURA REGISTRADOS ({allPayments.length})
      </div>
      {allPayments.length === 0 ? (
        <div style={{ padding: 16, fontSize: 12, color: palette.muted }}>
          Nenhum pagamento de fatura registrado para este mês.
        </div>
      ) : (
        allPayments.map(({ payment, cardName, status }) => (
          <div
            key={payment.id}
            style={{
              padding: '10px 12px',
              borderBottom: `1px solid ${palette.grid}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: palette.ink }}>
                {formatShortDate(payment.date)} · {cardName}
              </div>
              <div style={{ fontSize: 10.5, color: palette.muted }}>
                Via {accMap.get(payment.accountId) ?? 'Conta'} · {status === 'paid' ? 'Quitada' : 'Parcial'}
              </div>
            </div>
            <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: palette.green }}>
              {formatBrl(payment.amountCents)}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

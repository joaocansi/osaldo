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
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge, type BadgeTone } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface CardsTabProps {
  summaries: CardInvoiceSummary[];
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onNewCard: () => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
  onEditCard: (card: FinanceAccount) => void;
}

function statusMeta(st: CardInvoiceStatus): { label: string; tone: BadgeTone } {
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

/**
 * Desktop Classic Credit Cards & Invoice Payments tab.
 * Displays `ABERTA` / `PARCIAL` / `PAGA` / `SEM LANÇAMENTOS` statuses, expandable
 * invoice charges, and the visible Payment History table for the period.
 */
export function CardsTab({
  summaries,
  accounts,
  monthKey,
  palette,
  onChangeMonth,
  onNewCard,
  onPayInvoice,
  onEditCard,
}: CardsTabProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const accMap = new Map(accounts.map((a) => [a.id, a.name]));

  const totalOpen = summaries.reduce((s, c) => s + c.remainingCents, 0);
  const totalAvail = summaries.reduce((s, c) => s + c.availableLimitCents, 0);
  const totalLimit = summaries.reduce((s, c) => s + c.card.creditLimitCents, 0);
  const globalUsage = totalLimit > 0 ? Math.round(((totalLimit - totalAvail) / totalLimit) * 100) : 0;

  const allPayments = summaries.flatMap((s) =>
    s.payments.map((p) => ({ payment: p, cardName: s.card.name, status: s.invoiceStatus })),
  );
  const selectedSummary = summaries.find((s) => s.card.id === selectedCardId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewCard}>
            <Plus size={13} /> Novo cartão
          </LedgerButton>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: palette.ink }}>
            Em aberto: {formatBrl(totalOpen)} · Disponível: {formatBrl(totalAvail)} · Uso: {globalUsage}%
          </span>
        </div>
        <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, color: palette.muted }}>
              <th style={{ padding: '8px 14px', textAlign: 'left' }}>CARTÃO</th>
              <th style={{ padding: '8px 12px', textAlign: 'left' }}>CICLO</th>
              <th style={{ padding: '8px 12px', textAlign: 'left' }}>SITUAÇÃO</th>
              <th style={{ padding: '8px 12px', textAlign: 'right' }}>TOTAL FATURA</th>
              <th style={{ padding: '8px 12px', textAlign: 'right' }}>PAGO</th>
              <th style={{ padding: '8px 12px', textAlign: 'right' }}>EM ABERTO</th>
              <th style={{ padding: '8px 12px', textAlign: 'right' }}>DISPONÍVEL</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {summaries.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: 32, textAlign: 'center', color: palette.muted }}>
                  Nenhum cartão cadastrado.
                </td>
              </tr>
            ) : (
              summaries.map((s, i) => {
                const st = statusMeta(s.invoiceStatus);
                return (
                  <tr
                    key={s.card.id}
                    style={{
                      background: selectedCardId === s.card.id ? palette.blueBg : i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                      borderBottom: `1px solid ${palette.grid}`,
                    }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: palette.ink }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <MethodIcon kind="card" size={15} color={palette.accentBg} />
                        {s.card.name}
                        {s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: palette.muted }}>
                      Fecha {s.card.closingDay} · Vence {s.card.dueDay}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <StatusBadge label={st.label} tone={st.tone} palette={palette} />
                    </td>
                    <td className="mono" style={{ padding: '10px 12px', textAlign: 'right', color: palette.ink }}>
                      {formatBrl(s.totalChargesCents)}
                    </td>
                    <td className="mono" style={{ padding: '10px 12px', textAlign: 'right', color: palette.green }}>
                      {formatBrl(s.paidCents)}
                    </td>
                    <td className="mono" style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: s.remainingCents > 0 ? palette.red : palette.green }}>
                      {formatBrl(s.remainingCents)}
                    </td>
                    <td className="mono" style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: palette.blue }}>
                      {formatBrl(s.availableLimitCents)} ({Math.round(s.usageRatio * 100)}%)
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <span style={{ display: 'inline-flex', gap: 6 }}>
                        <LedgerButton
                          palette={palette}
                          compact
                          onClick={() => setSelectedCardId((cur) => (cur === s.card.id ? null : s.card.id))}
                        >
                          Fatura ({s.charges.length})
                        </LedgerButton>
                        {s.remainingCents > 0 && (
                          <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(s)}>
                            Pagar
                          </LedgerButton>
                        )}
                        <LedgerButton palette={palette} compact onClick={() => onEditCard(s.card)}>
                          Editar
                        </LedgerButton>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {selectedSummary && (
          <div style={{ borderTop: `1px solid ${palette.border}`, background: palette.toolbar, padding: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: palette.ink, marginBottom: 8 }}>
              ITENS DA FATURA · {selectedSummary.card.name.toUpperCase()} ({selectedSummary.charges.length})
            </div>
            {selectedSummary.charges.length === 0 ? (
              <div style={{ fontSize: 12, color: palette.muted }}>Nenhuma compra nesta fatura.</div>
            ) : (
              selectedSummary.charges.map((ch) => (
                <div
                  key={ch.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    background: palette.bg,
                    borderBottom: `1px solid ${palette.grid}`,
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: palette.ink }}>
                    <span className="mono" style={{ color: palette.muted, marginRight: 10 }}>
                      {formatShortDate(ch.date)}
                    </span>
                    <strong>{ch.name}</strong> · {ch.category}
                  </span>
                  <span className="mono" style={{ fontWeight: 700, color: palette.red }}>
                    {formatBrl(ch.amountCents)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Visible Invoice Payment History Section */}
        <div style={{ borderTop: `1px solid ${palette.border}` }}>
          <div
            style={{
              padding: '8px 14px',
              background: palette.head,
              borderBottom: `1px solid ${palette.border}`,
              fontSize: 10.5,
              fontWeight: 700,
              color: palette.ink,
            }}
          >
            PAGAMENTOS DE FATURA REGISTRADOS NO PERÍODO ({allPayments.length})
          </div>
          {allPayments.length === 0 ? (
            <div style={{ padding: 18, fontSize: 12.5, color: palette.muted }}>
              Nenhum pagamento de fatura registrado para este mês.
            </div>
          ) : (
            allPayments.map(({ payment, cardName, status }, idx) => (
              <div
                key={payment.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 14px',
                  background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                  <span className="mono" style={{ fontSize: 11.5, color: palette.muted }}>
                    {formatShortDate(payment.date)}
                  </span>
                  <strong style={{ color: palette.ink }}>{cardName}</strong>
                  <span style={{ color: palette.muted }}>
                    Pago via {accMap.get(payment.accountId) ?? 'Conta'}
                  </span>
                  <StatusBadge
                    label={status === 'paid' ? 'QUITADA' : 'PARCIAL'}
                    tone={status === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                  />
                </div>
                <span className="mono" style={{ fontWeight: 700, color: palette.green }}>
                  {formatBrl(payment.amountCents)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

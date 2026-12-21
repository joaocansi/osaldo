import {
  formatBRL,
  formatShortDate,
  invoiceStatusLabel,
  type CardInvoiceStatus,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCreditCards, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

function classicStatusColor(status: CardInvoiceStatus, p: ClassicPalette): string {
  if (status === 'paid') return p.green;
  if (status === 'partial') return p.amber;
  if (status === 'open') return p.red;
  return p.muted;
}

/** `Cartões` spreadsheet tab in Ledger Classic Desktop with invoice status & payment history table. */
export function ClassicCardsTab({
  p,
  onNewCard,
  onOpenAccount,
  onEditCard,
  onPayCard,
}: {
  p: ClassicPalette;
  onNewCard: () => void;
  onOpenAccount: (card: FinanceAccount) => void;
  onEditCard: (card: FinanceAccount) => void;
  onPayCard: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { summaries, totals } = useCreditCards();
  const { accountById, deleteTransaction } = useLedgerRegister();

  const allPayments = summaries.flatMap((s) =>
    s.payments.map((pay) => ({ cardName: s.card.name, pay })),
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <LedgerButton p={p} label="+ Novo cartão" primary onClick={onNewCard} />
        <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
          Faturas em aberto: {formatBRL(totals.totalOpenInvoicesCents)} · Disponível: {formatBRL(totals.totalAvailableCents)} · Uso: {Math.round(totals.usageRatio * 100)}%
        </span>
        <div style={{ marginLeft: 'auto' }}>
          <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CARTÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CICLO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>SITUAÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>TOTAL FATURA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>PAGO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>EM ABERTO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>DISPONÍVEL</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((s, i) => {
              const stColor = classicStatusColor(s.invoiceStatus, p);
              return (
                <tr
                  key={s.card.id}
                  onClick={() => onOpenAccount(s.card)}
                  style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}`, cursor: 'pointer' }}
                >
                  <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>
                    {s.card.name}{s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                  </td>
                  <td style={{ padding: '8px 10px', color: p.muted }}>Fecha {s.card.closingDay} · Vence {s.card.dueDay}</td>
                  <td style={{ padding: '8px 10px' }}>
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: 2,
                        border: `1px solid ${stColor}`,
                        background: `${stColor}18`,
                        color: stColor,
                        fontSize: 10.5,
                        fontWeight: 700,
                      }}
                    >
                      {invoiceStatusLabel(s.invoiceStatus).toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.totalChargesCents)}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: s.paidCents > 0 ? p.green : p.muted, fontWeight: s.paidCents > 0 ? 700 : 400 }}>
                    {formatBRL(s.paidCents)}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: s.remainingCents > 0 ? p.red : p.green, fontWeight: 700 }}>
                    {formatBRL(s.remainingCents)}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', color: p.blue, fontWeight: 600 }}>
                    {formatBRL(s.availableLimitCents)} ({Math.round(s.usageRatio * 100)}%)
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <LedgerButton p={p} label="Fatura" height={24} onClick={() => onOpenAccount(s.card)} />
                      {s.remainingCents > 0 && (
                        <LedgerButton p={p} label={s.paidCents > 0 ? 'Pagar rest.' : 'Pagar'} height={24} primary onClick={() => onPayCard(s)} />
                      )}
                      <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditCard(s.card)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Payments History Table for the Selected Period */}
        <div style={{ borderTop: `2px solid ${p.border}`, marginTop: 12 }}>
          <div style={{ padding: '6px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, fontWeight: 700, color: p.muted }}>
            PAGAMENTOS DE FATURA REGISTRADOS NO PERÍODO ({allPayments.length})
          </div>
          {allPayments.length === 0 ? (
            <div style={{ padding: 14, fontSize: 12, color: p.muted }}>
              Nenhum pagamento de fatura registrado para este mês.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr style={{ background: p.subHead, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>DATA PGTO</th>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>CARTÃO</th>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>CONTA ORIGEM</th>
                  <th style={{ padding: '6px 10px', textAlign: 'left' }}>OBS.</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>VALOR PAGO</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right' }}>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {allPayments.map(({ cardName, pay }, i) => (
                  <tr key={pay.id} style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                    <td style={{ padding: '7px 10px', color: p.muted }}>{formatShortDate(pay.date, true)}</td>
                    <td style={{ padding: '7px 10px', fontWeight: 700, color: p.ink }}>{cardName}</td>
                    <td style={{ padding: '7px 10px', color: p.muted }}>{accountById.get(pay.accountId)?.name ?? 'Conta'}</td>
                    <td style={{ padding: '7px 10px', color: p.muted }}>{pay.notes || '—'}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'right', fontWeight: 700, color: p.green }}>+{formatBRL(pay.amountCents)}</td>
                    <td style={{ padding: '7px 10px', textAlign: 'right' }}>
                      <LedgerButton p={p} label="Estornar" height={22} danger onClick={() => void deleteTransaction(pay, 'onlyThis')} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

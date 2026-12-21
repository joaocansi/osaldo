import {
  formatBRL,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCreditCards, useSaldo } from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/** `Cartões` spreadsheet tab in Ledger Classic Desktop. */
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

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <LedgerButton p={p} label="+ Novo cartão" primary onClick={onNewCard} />
        <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
          Faturas abertas: {formatBRL(totals.totalOpenInvoicesCents)} · Disponível: {formatBRL(totals.totalAvailableCents)} · Uso: {Math.round(totals.usageRatio * 100)}%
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
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>LIMITE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>FATURA MÊS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>DISPONÍVEL</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>USO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((s, i) => (
              <tr
                key={s.card.id}
                onClick={() => onOpenAccount(s.card)}
                style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}`, cursor: 'pointer' }}
              >
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>
                  {s.card.name}{s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                </td>
                <td style={{ padding: '8px 10px', color: p.muted }}>Fecha {s.card.closingDay} · Vence {s.card.dueDay}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.card.creditLimitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red, fontWeight: 700 }}>{formatBRL(s.remainingCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.green, fontWeight: 600 }}>{formatBRL(s.availableLimitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.blue, fontWeight: 700 }}>{Math.round(s.usageRatio * 100)}%</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label="Fatura" height={24} onClick={() => onOpenAccount(s.card)} />
                    {s.remainingCents > 0 && (
                      <LedgerButton p={p} label="Pagar" height={24} primary onClick={() => onPayCard(s)} />
                    )}
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditCard(s.card)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

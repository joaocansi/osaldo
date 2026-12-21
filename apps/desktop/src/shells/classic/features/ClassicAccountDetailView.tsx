import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  formatNumericBRL,
  formatShortDate,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/**
 * Individual Account / Credit Card detail & statement screen for Ledger Classic.
 * Shows full KPI strip, cycle/limit breakdown for cards, direct Pay Invoice CTA,
 * and complete monthly movements table with inline Edit, Paid toggle, and Delete.
 */
export function ClassicAccountDetailView({
  p,
  account,
  onBack,
  onEditAccount,
  onDeleteAccount,
  onNewTxForAccount,
  onEditTx,
  onDeleteTx,
  onPayCard,
}: {
  p: ClassicPalette;
  account: FinanceAccount;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onDeleteAccount: (id: string) => void;
  onNewTxForAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
  onPayCard: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews } = useCashAccounts();
  const { summaries } = useCreditCards();
  const { monthTransactions, togglePaid } = useLedgerRegister();

  const isCard = account.kind === 'card';
  const cashOverview = !isCard ? overviews.find((o) => o.account.id === account.id) : null;
  const cardSummary = isCard ? summaries.find((s) => s.card.id === account.id) : null;

  const movements = monthTransactions.filter(
    (t) => t.accountId === account.id || t.targetAccountId === account.id,
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: p.bg }}>
      {/* Top Action Toolbar */}
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={onBack}
          style={{ height: 30, padding: '0 10px', background: p.bg, color: p.ink, border: `1px solid ${p.border}`, borderRadius: 3, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
        >
          <ArrowLeft size={14} /> Voltar
        </button>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <strong style={{ fontSize: 14, color: p.ink }}>
            {account.name}{isCard && account.lastFourDigits ? ` ••${account.lastFourDigits}` : ''}
          </strong>
          <span style={{ fontSize: 11.5, color: p.muted }}>
            {isCard ? `Cartão · Fecha ${account.closingDay} · Vence ${account.dueDay}` : accountKindLabel(account.kind)}
          </span>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
          <LedgerButton p={p} label={isCard ? '+ Nova compra' : '+ Novo lançamento'} primary onClick={() => onNewTxForAccount(account)} />
          {cardSummary && cardSummary.remainingCents > 0 && (
            <LedgerButton p={p} label="Pagar fatura" onClick={() => onPayCard(cardSummary)} />
          )}
          <LedgerButton p={p} label="Editar" onClick={() => onEditAccount(account)} />
          <LedgerButton p={p} label="Excluir" danger onClick={() => onDeleteAccount(account.id)} />
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', background: p.rowEven, borderBottom: `1px solid ${p.border}`, fontVariantNumeric: 'tabular-nums' }}>
        {isCard && cardSummary ? (
          <>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>FATURA {formatMonthLabel(month).toUpperCase()}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.red, marginTop: 2 }}>{formatBRL(cardSummary.totalChargesCents)}</div>
            </div>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>EM ABERTO</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: cardSummary.remainingCents > 0 ? p.red : p.green, marginTop: 2 }}>{formatBRL(cardSummary.remainingCents)}</div>
            </div>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>LIMITE DISPONÍVEL</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.green, marginTop: 2 }}>{formatBRL(cardSummary.availableLimitCents)}</div>
            </div>
            <div style={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>LIMITE TOTAL / USO</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.blue, marginTop: 2 }}>
                {formatBRL(account.creditLimitCents)} ({Math.round(cardSummary.usageRatio * 100)}%)
              </div>
            </div>
          </>
        ) : cashOverview ? (
          <>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>SALDO ATUAL</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: cashOverview.currentBalanceCents < 0 ? p.red : p.ink, marginTop: 2 }}>{formatBRL(cashOverview.currentBalanceCents)}</div>
            </div>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>ENTRADAS NO MÊS</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.green, marginTop: 2 }}>+{formatBRL(cashOverview.monthIncomeCents)}</div>
            </div>
            <div style={{ padding: '10px 14px', borderRight: `1px solid ${p.grid}` }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>SAÍDAS NO MÊS</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.red, marginTop: 2 }}>-{formatBRL(cashOverview.monthExpenseCents)}</div>
            </div>
            <div style={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>PROJETADO FIM MÊS</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: p.blue, marginTop: 2 }}>{formatBRL(cashOverview.projectedBalanceCents)}</div>
            </div>
          </>
        ) : null}
      </div>

      {/* Movements Table */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>DATA</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>STATUS</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>DESCRIÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>VALOR</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {movements.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 30, textAlign: 'center', color: p.muted }}>
                  Nenhuma movimentação registrada para {account.name} em {formatMonthLabel(month)}.
                </td>
              </tr>
            ) : (
              movements.map((tx, idx) => {
                const paid = tx.status === 'paid';
                const isCredit = tx.type === 'income' || (tx.type === 'transfer' && tx.targetAccountId === account.id) || (isCard && tx.type === 'cardPayment');
                return (
                  <tr key={tx.id} style={{ background: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                    <td style={{ padding: '8px 10px', color: p.muted }}>{formatShortDate(tx.date, true)}</td>
                    <td style={{ padding: '8px 10px' }}>
                      <button
                        type="button"
                        onClick={() => void togglePaid(tx)}
                        style={{
                          padding: '2px 7px',
                          borderRadius: 2,
                          border: `1px solid ${paid ? p.green : p.amber}`,
                          background: paid ? `${p.green}18` : `${p.amber}18`,
                          color: paid ? p.green : p.amber,
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {paid ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                      </button>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: 600, color: p.ink }}>
                      {tx.name}
                      {tx.installmentCount > 1 ? ` [${tx.installmentNumber}/${tx.installmentCount}]` : ''}
                      {tx.seriesId ? ' · Mensal' : ''}
                    </td>
                    <td style={{ padding: '8px 10px', color: p.muted }}>{tx.category}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: isCredit ? p.green : p.red }}>
                      {isCredit ? '+' : '-'}{formatNumericBRL(tx.amountCents)}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                      <button type="button" title="Editar" onClick={() => onEditTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', marginRight: 6 }}>
                        <Pencil size={13} />
                      </button>
                      <button type="button" title="Excluir" onClick={() => onDeleteTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

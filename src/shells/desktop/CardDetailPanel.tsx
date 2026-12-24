import { ArrowLeft, CreditCard, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import {
  formatBrl,
  formatMonthLabel,
  formatShortDate,
  type CardInvoiceStatus,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge, type BadgeTone } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface CardDetailPanelProps {
  summary: CardInvoiceSummary;
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onBack: () => void;
  onChangeMonth: (mk: string) => void;
  onNewChargeInCard: (cardId: string) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
  onEditCard: (card: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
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
 * Dedicated Desktop Classic individual Credit Card view (`Fatura Individual`).
 * Isolates a single card's KPIs, usage progress bar, invoice charges, and
 * invoice payments with built-in month browsing.
 */
export function CardDetailPanel({
  summary,
  accounts,
  monthKey,
  palette,
  onBack,
  onChangeMonth,
  onNewChargeInCard,
  onPayInvoice,
  onEditCard,
  onEditTx,
  onDeleteTx,
}: CardDetailPanelProps) {
  const st = statusMeta(summary.invoiceStatus);
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const usagePct = Math.min(100, Math.round(summary.usageRatio * 100));

  return (
    <div className="anim-view" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      {/* Top Individual Card Toolbar */}
      <div
        style={{
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <LedgerButton palette={palette} compact onClick={onBack}>
            <ArrowLeft size={13} /> Voltar
          </LedgerButton>
          <MethodIcon kind="card" size={16} color={palette.accentFg} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>
            {summary.card.name}
            {summary.card.lastFourDigits ? ` ••${summary.card.lastFourDigits}` : ''}
          </span>
          <span style={{ fontSize: 11.5, color: palette.muted }}>
            Fecha {summary.card.closingDay} · Vence {summary.card.dueDay}
          </span>
          <StatusBadge label={st.label} tone={st.tone} palette={palette} />
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
          <LedgerButton
            palette={palette}
            variant="primary"
            compact
            onClick={() => onNewChargeInCard(summary.card.id)}
          >
            <Plus size={13} /> Lançar no cartão
          </LedgerButton>
          {summary.remainingCents > 0 && (
            <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(summary)}>
              <CreditCard size={13} /> Pagar fatura
            </LedgerButton>
          )}
          <LedgerButton palette={palette} compact onClick={() => onEditCard(summary.card)}>
            Editar cartão
          </LedgerButton>
        </div>
      </div>

      {/* Individual Card KPIs */}
      <div style={{ borderBottom: `1px solid ${palette.border}`, background: palette.bg }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[
            { l: `TOTAL FATURA (${formatMonthLabel(monthKey, true).toUpperCase()})`, v: formatBrl(summary.totalChargesCents), c: palette.ink },
            { l: 'PAGO NESTA FATURA', v: formatBrl(summary.paidCents), c: palette.green },
            { l: 'EM ABERTO', v: formatBrl(summary.remainingCents), c: summary.remainingCents > 0 ? palette.red : palette.green },
            {
              l: `LIMITE DISPONÍVEL (${usagePct}% USO)`,
              v: formatBrl(summary.availableLimitCents),
              c: palette.blue,
              sub: `Limite total: ${formatBrl(summary.card.creditLimitCents)}`,
            },
          ].map((k, i) => (
            <div key={k.l} style={{ padding: '10px 14px', borderRight: i < 3 ? `1px solid ${palette.grid}` : 'none' }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
              <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: k.c, marginTop: 2 }}>
                {k.v}
              </div>
              {k.sub && (
                <div className="tabular" style={{ fontSize: 10.5, color: palette.muted, marginTop: 2 }}>
                  {k.sub}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Scrollable Body: Invoice Charges + Dedicated Card Payments */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {/* Section 1: Charges */}
        <div
          style={{
            padding: '8px 14px',
            background: palette.head,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 10.5,
            fontWeight: 700,
            color: palette.ink,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Receipt size={13} /> LANÇAMENTOS DA FATURA ({summary.charges.length})
          </span>
          <span className="tabular" style={{ color: palette.muted }}>
            Total: {formatBrl(summary.totalChargesCents)}
          </span>
        </div>

        {summary.charges.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: palette.muted }}>
            Nenhuma compra lançada neste cartão em {formatMonthLabel(monthKey)}.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: palette.subHead, borderBottom: `1px solid ${palette.grid}`, fontSize: 10, color: palette.muted }}>
                <th style={{ padding: '7px 14px', textAlign: 'left', width: 96 }}>DATA</th>
                <th style={{ padding: '7px 12px', textAlign: 'left' }}>DESCRIÇÃO</th>
                <th style={{ padding: '7px 12px', textAlign: 'left', width: 150 }}>CATEGORIA</th>
                <th style={{ padding: '7px 12px', textAlign: 'left', width: 120 }}>REPETIÇÃO</th>
                <th style={{ padding: '7px 14px', textAlign: 'right', width: 135 }}>VALOR</th>
                <th style={{ padding: '7px 14px', textAlign: 'right', width: 88 }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {summary.charges.map((ch, idx) => (
                <tr
                  key={ch.id}
                  className="ledger-row"
                  style={{
                    background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                  }}
                >
                  <td className="tabular" style={{ padding: '9px 14px', fontSize: 12, color: palette.muted }}>
                    {formatShortDate(ch.date)}
                  </td>
                  <td style={{ padding: '9px 12px', fontWeight: 600, color: palette.ink }}>{ch.name}</td>
                  <td style={{ padding: '9px 12px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: palette.muted, fontSize: 12 }}>
                      <CategoryIcon category={ch.category} size={13} color={palette.muted} />
                      {ch.category}
                    </span>
                  </td>
                  <td style={{ padding: '9px 12px' }}>
                    {ch.installmentCount > 1 ? (
                      <StatusBadge label={`${ch.installmentNumber}/${ch.installmentCount}`} tone="blue" palette={palette} />
                    ) : ch.seriesId || ch.recurrence === 'monthly' ? (
                      <StatusBadge label="MENSAL (∞)" tone="blue" palette={palette} />
                    ) : (
                      <span style={{ fontSize: 11.5, color: palette.muted }}>Única</span>
                    )}
                  </td>
                  <td className="tabular" style={{ padding: '9px 14px', textAlign: 'right', fontWeight: 700, color: palette.red }}>
                    {formatBrl(-ch.amountCents)}
                  </td>
                  <td style={{ padding: '9px 14px', textAlign: 'right' }}>
                    <span style={{ display: 'inline-flex', gap: 4 }}>
                      <button
                        type="button"
                        onClick={() => onEditTx(ch)}
                        title="Editar lançamento"
                        className="ledger-icon-btn"
                        style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTx(ch)}
                        title="Excluir lançamento"
                        className="ledger-icon-btn ledger-icon-btn--danger"
                        style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Section 2: Dedicated Payments Made Toward This Card's Invoice */}
        <div
          style={{
            marginTop: 12,
            borderTop: `1px solid ${palette.border}`,
          }}
        >
          <div
            style={{
              padding: '8px 14px',
              background: palette.head,
              borderBottom: `1px solid ${palette.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 10.5,
              fontWeight: 700,
              color: palette.ink,
            }}
          >
            <span>PAGAMENTOS REGISTRADOS NESTA FATURA ({summary.payments.length})</span>
            <span className="tabular" style={{ color: palette.green }}>
              Total pago: {formatBrl(summary.paidCents)}
            </span>
          </div>

          {summary.payments.length === 0 ? (
            <div style={{ padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 12.5, color: palette.muted }}>
              <span>Nenhum pagamento registrado para esta fatura ainda.</span>
              {summary.remainingCents > 0 && (
                <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(summary)}>
                  Registrar pagamento
                </LedgerButton>
              )}
            </div>
          ) : (
            summary.payments.map((payment, idx) => {
              const sourceAcc = accMap.get(payment.accountId);
              return (
                <div
                  key={payment.id}
                  className="ledger-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span className="tabular" style={{ fontSize: 12, color: palette.muted }}>
                      {formatShortDate(payment.date)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: palette.ink }}>
                      <MethodIcon kind={sourceAcc?.kind} size={13} color={palette.muted} />
                      Pago via {sourceAcc?.name ?? 'Conta'}
                    </span>
                    <StatusBadge
                      label={summary.invoiceStatus === 'paid' ? 'QUITADA' : 'PARCIAL'}
                      tone={summary.invoiceStatus === 'paid' ? 'green' : 'amber'}
                      palette={palette}
                    />
                    {payment.notes && (
                      <span style={{ fontSize: 11.5, color: palette.muted }}>· {payment.notes}</span>
                    )}
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <span className="tabular" style={{ fontWeight: 700, color: palette.green }}>
                      {formatBrl(payment.amountCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTx(payment)}
                      title="Estornar / excluir pagamento"
                      className="ledger-icon-btn ledger-icon-btn--danger"
                      style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

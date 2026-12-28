import LinearProgress from '@mui/material/LinearProgress';
import { ArrowLeft, Plus } from 'lucide-react';
import { memo, useState } from 'react';
import {
  formatBrl,
  formatMonthLabel,
  formatShortDate,
  type CardInvoiceStatus,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge, type BadgeTone } from '../../components/shared/StatusBadge';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileCardsViewProps {
  summaries: CardInvoiceSummary[];
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onNewCard: () => void;
  onNewChargeInCard: (cardId: string) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
  onEditCard: (card: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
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

/**
 * Mobile Classic Credit Cards screen using structured 2x2 internal metric blocks
 * so long card names and large invoice figures never collide, plus dedicated
 * individual card view with isolated charges and payments.
 */
export const MobileCardsView = memo(function MobileCardsView({
  summaries,
  accounts,
  monthKey,
  palette,
  onNewCard,
  onNewChargeInCard,
  onPayInvoice,
  onEditCard,
  onEditTx,
  onDeleteTx,
}: MobileCardsViewProps) {
  const [detailCardId, setDetailCardId] = useState<string | null>(null);
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
  const accMap = new Map(accounts.map((a) => [a.id, a]));

  const detailSummary = detailCardId
    ? summaries.find((s) => s.card.id === detailCardId) ?? null
    : null;

  useMobileBackHandler(Boolean(detailSummary), () => {
    setDetailCardId(null);
    return true;
  });

  if (detailSummary) {
    const st = badgeFor(detailSummary.invoiceStatus);
    const usagePct = Math.min(100, Math.round(detailSummary.usageRatio * 100));

    return (
      <div className="anim-view" style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', background: palette.bg }}>
        <div
          style={{
            padding: '8px 12px',
            background: palette.head,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <LedgerButton palette={palette} compact onClick={() => setDetailCardId(null)}>
              <ArrowLeft size={13} /> Cartões
            </LedgerButton>
            <MethodIcon kind="card" size={14} color={palette.blue} />
            <strong style={{ fontSize: 13, color: palette.ink }}>
              {detailSummary.card.name}
              {detailSummary.card.lastFourDigits ? ` ••${detailSummary.card.lastFourDigits}` : ''}
            </strong>
            <StatusBadge label={st.label} tone={st.tone} palette={palette} />
          </div>
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <LedgerButton
              palette={palette}
              variant="primary"
              compact
              onClick={() => onNewChargeInCard(detailSummary.card.id)}
            >
              + Lançar
            </LedgerButton>
            {detailSummary.remainingCents > 0 && (
              <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(detailSummary)}>
                Pagar
              </LedgerButton>
            )}
            <LedgerButton palette={palette} compact onClick={() => onEditCard(detailSummary.card)}>
              Editar
            </LedgerButton>
          </div>
        </div>

        {/* Individual Card 2x2 KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
          {[
            { l: `TOTAL (${formatMonthLabel(monthKey, true).toUpperCase()})`, v: formatBrl(detailSummary.totalChargesCents), c: palette.ink },
            { l: 'PAGO', v: formatBrl(detailSummary.paidCents), c: palette.green },
            { l: 'EM ABERTO', v: formatBrl(detailSummary.remainingCents), c: detailSummary.remainingCents > 0 ? palette.red : palette.green },
            { l: `DISPONÍVEL (${usagePct}%)`, v: formatBrl(detailSummary.availableLimitCents), c: palette.blue },
          ].map((k, idx) => (
            <div
              key={k.l}
              style={{
                padding: '9px 12px',
                background: idx < 2 ? palette.toolbar : palette.bg,
                borderRight: idx % 2 === 0 ? `1px solid ${palette.grid}` : 'none',
                borderBottom: idx < 2 ? `1px solid ${palette.grid}` : 'none',
              }}
            >
              <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
              <div className="tabular" style={{ fontSize: 14.5, fontWeight: 800, color: k.c, marginTop: 2 }}>{k.v}</div>
            </div>
          ))}
        </div>

        {/* Charges Section (2-strip rows, tap to open Detail Sheet) */}
        <div style={{ padding: '7px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
          LANÇAMENTOS DESTA FATURA ({detailSummary.charges.length})
        </div>
        {detailSummary.charges.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: palette.muted }}>
            Nenhuma compra nesta fatura.
          </div>
        ) : (
          detailSummary.charges.map((ch, idx) => (
            <div
              key={ch.id}
              onClick={() => setActiveTx(ch)}
              className="ledger-row"
              style={{
                padding: '10px 12px',
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.grid}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: palette.ink, lineHeight: 1.3, flex: 1 }}>
                  {ch.name}
                </div>
                <span className="tabular" style={{ fontSize: 13.5, fontWeight: 800, color: palette.red, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {formatBrl(-ch.amountCents)}
                </span>
              </div>
              <div className="tabular" style={{ fontSize: 10.5, color: palette.muted }}>
                {formatShortDate(ch.date)} · {ch.category}
                {ch.installmentCount > 1 ? ` · Parcela ${ch.installmentNumber}/${ch.installmentCount}` : ''}
              </div>
            </div>
          ))
        )}

        {/* Isolated Payments for THIS Card */}
        <div style={{ padding: '7px 12px', background: palette.head, borderTop: `1px solid ${palette.border}`, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
          PAGAMENTOS DESTA FATURA ({detailSummary.payments.length})
        </div>
        {detailSummary.payments.length === 0 ? (
          <div style={{ padding: 16, fontSize: 12, color: palette.muted, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span>Nenhum pagamento registrado nesta fatura.</span>
            {detailSummary.remainingCents > 0 && (
              <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(detailSummary)}>
                Pagar
              </LedgerButton>
            )}
          </div>
        ) : (
          detailSummary.payments.map((payment, idx) => {
            const sourceAcc = accMap.get(payment.accountId);
            return (
              <div
                key={payment.id}
                onClick={() => setActiveTx(payment)}
                className="ledger-row"
                style={{
                  padding: '10px 12px',
                  background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 12.5, color: palette.ink }}>
                    Via {sourceAcc?.name ?? 'Conta'}
                  </strong>
                  <span className="tabular" style={{ fontSize: 13, fontWeight: 800, color: palette.green }}>
                    {formatBrl(payment.amountCents)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: palette.muted }}>
                  <span className="tabular">
                    {formatShortDate(payment.date)}
                    {payment.notes ? ` · ${payment.notes}` : ''}
                  </span>
                  <StatusBadge
                    label={detailSummary.invoiceStatus === 'paid' ? 'QUITADA' : 'PARCIAL'}
                    tone={detailSummary.invoiceStatus === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                  />
                </div>
              </div>
            );
          })
        )}

        <MobileTransactionSheet
          tx={activeTx}
          accounts={accounts}
          palette={palette}
          onClose={() => setActiveTx(null)}
          onEdit={onEditTx}
          onDelete={onDeleteTx}
        />
      </div>
    );
  }

  const totalOpen = summaries.reduce((s, c) => s + c.remainingCents, 0);
  const totalAvail = summaries.reduce((s, c) => s + c.availableLimitCents, 0);
  const totalLimit = summaries.reduce((s, c) => s + c.card.creditLimitCents, 0);
  const globalUsage = totalLimit > 0 ? Math.round(((totalLimit - totalAvail) / totalLimit) * 100) : 0;

  const allPayments = summaries.flatMap((s) =>
    s.payments.map((p) => ({ payment: p, summary: s, cardName: s.card.name, status: s.invoiceStatus })),
  );

  return (
    <div style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', background: palette.bg }}>
      {/* Breathable 2-Column Summary Header */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
        <div style={{ padding: '9px 12px', background: palette.toolbar, borderRight: `1px solid ${palette.grid}` }}>
          <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>FATURAS EM ABERTO</div>
          <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: totalOpen > 0 ? palette.red : palette.green, marginTop: 2 }}>
            {formatBrl(totalOpen)}
          </div>
          <div style={{ fontSize: 9.5, color: palette.muted, marginTop: 1 }}>{summaries.length} cartões ativos</div>
        </div>
        <div style={{ padding: '9px 12px', background: palette.toolbar }}>
          <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>DISPONÍVEL ({globalUsage}% USO)</div>
          <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: palette.green, marginTop: 2 }}>
            {formatBrl(totalAvail)}
          </div>
          <div className="tabular" style={{ fontSize: 9.5, color: palette.muted, marginTop: 1 }}>
            Total {formatBrl(totalLimit)}
          </div>
        </div>
      </div>

      <div style={{ padding: '9px 12px', background: palette.toolbar, borderBottom: `1px solid ${palette.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <LedgerButton palette={palette} variant="primary" compact onClick={onNewCard}>
          <Plus size={13} /> Novo cartão
        </LedgerButton>
        <span style={{ fontSize: 11, color: palette.muted }}>Toque no cartão para abrir fatura</span>
      </div>

      {summaries.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
          Nenhum cartão cadastrado.
        </div>
      ) : (
        summaries.map((s, idx) => {
          const st = badgeFor(s.invoiceStatus);
          const usagePct = Math.min(100, Math.round(s.usageRatio * 100));
          return (
            <div
              key={s.card.id}
              onClick={() => setDetailCardId(s.card.id)}
              className="ledger-row"
              style={{
                padding: 12,
                background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                borderBottom: `1px solid ${palette.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              {/* Card Title + Status */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <MethodIcon kind="card" size={14} color={palette.blue} />
                    <strong style={{ fontSize: 13.5, color: palette.ink, lineHeight: 1.25 }}>
                      {s.card.name}
                      {s.card.lastFourDigits ? ` · ••${s.card.lastFourDigits}` : ''}
                    </strong>
                  </div>
                  <div style={{ fontSize: 10.5, color: palette.muted, marginTop: 2 }}>
                    Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay}
                  </div>
                </div>
                <StatusBadge label={st.label} tone={st.tone} palette={palette} />
              </div>

              {/* Clean 2x2 Internal Metrics Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '6px 10px',
                  padding: '8px 9px',
                  borderRadius: 3,
                  background: palette.toolbar,
                  border: `1px solid ${palette.grid}`,
                }}
              >
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>EM ABERTO</div>
                  <div className="tabular" style={{ fontSize: 13.5, fontWeight: 800, color: s.remainingCents > 0 ? palette.red : palette.green }}>
                    {formatBrl(s.remainingCents)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>PAGO NA FATURA</div>
                  <div className="tabular" style={{ fontSize: 13.5, fontWeight: 800, color: palette.green }}>
                    {formatBrl(s.paidCents)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>DISPONÍVEL ({usagePct}%)</div>
                  <div className="tabular" style={{ fontSize: 13, fontWeight: 700, color: palette.blue }}>
                    {formatBrl(s.availableLimitCents)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>TOTAL DA FATURA</div>
                  <div className="tabular" style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>
                    {formatBrl(s.totalChargesCents)}
                  </div>
                </div>
              </div>

              <LinearProgress
                variant="determinate"
                value={usagePct}
                sx={{
                  height: 5,
                  borderRadius: '2px',
                  bgcolor: palette.grid,
                  '& .MuiLinearProgress-bar': { bgcolor: palette.blue, borderRadius: '2px' },
                }}
              />

              {/* Action Row */}
              <div style={{ display: 'flex', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                <LedgerButton palette={palette} compact style={{ flex: 1 }} onClick={() => setDetailCardId(s.card.id)}>
                  Ver fatura ({s.charges.length}) ›
                </LedgerButton>
                {s.remainingCents > 0 && (
                  <LedgerButton palette={palette} variant="primary" compact onClick={() => onPayInvoice(s)}>
                    Pagar fatura
                  </LedgerButton>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Period Payment History (2-line structured) */}
      <div style={{ padding: '8px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
        PAGAMENTOS DE FATURA REGISTRADOS ({allPayments.length})
      </div>
      {allPayments.length === 0 ? (
        <div style={{ padding: 16, fontSize: 12, color: palette.muted }}>
          Nenhum pagamento de fatura registrado para este mês.
        </div>
      ) : (
        allPayments.map(({ payment, summary, cardName, status }, idx) => (
          <div
            key={payment.id}
            onClick={() => setDetailCardId(summary.card.id)}
            className="ledger-row"
            style={{
              padding: '10px 12px',
              background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
              borderBottom: `1px solid ${palette.grid}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 12.5, color: palette.ink }}>{cardName}</strong>
              <span className="tabular" style={{ fontSize: 13, fontWeight: 800, color: palette.green }}>
                {formatBrl(payment.amountCents)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: palette.muted }}>
              <span className="tabular">
                {formatShortDate(payment.date)} · Pago via {accMap.get(payment.accountId)?.name ?? 'Conta'}
              </span>
              <StatusBadge
                label={status === 'paid' ? 'QUITADA' : 'PARCIAL'}
                tone={status === 'paid' ? 'green' : 'amber'}
                palette={palette}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
});

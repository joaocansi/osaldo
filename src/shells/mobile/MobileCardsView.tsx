import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';
import { Plus } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import {
  formatShortDate,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { cardStatusBadge, MobileCardDetailView } from './MobileCardDetailView';

const CARD_PROGRESS_SX = {
  height: 5,
  borderRadius: '2px',
  bgcolor: 'var(--saldo-grid)',
  '& .MuiLinearProgress-bar': { bgcolor: 'var(--saldo-blue)', borderRadius: '2px' },
} as const;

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

/**
 * Mobile Classic Credit Cards overview screen.
 * Delegates individual invoice drill-down to `MobileCardDetailView`.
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
  const { maskBrl } = usePrivacyMode();
  const [detailCardId, setDetailCardId] = useState<string | null>(null);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const detailSummary = detailCardId
    ? summaries.find((s) => s.card.id === detailCardId) ?? null
    : null;

  useMobileBackHandler(Boolean(detailSummary), () => {
    setDetailCardId(null);
    return true;
  });

  if (detailSummary) {
    return (
      <MobileCardDetailView
        summary={detailSummary}
        accounts={accounts}
        monthKey={monthKey}
        palette={palette}
        onBack={() => setDetailCardId(null)}
        onNewChargeInCard={onNewChargeInCard}
        onPayInvoice={onPayInvoice}
        onEditCard={onEditCard}
        onEditTx={onEditTx}
        onDeleteTx={onDeleteTx}
      />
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
    <div className="flex-1 overflow-y-auto overscroll-y-contain bg-saldo-bg">
      {/* Breathable 2-Column Summary Header */}
      <div className="grid grid-cols-2 border-b border-saldo-border">
        <div className="border-r border-saldo-grid bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">FATURAS EM ABERTO</div>
          <div
            className={`tabular mt-0.5 text-[15px] font-extrabold ${
              totalOpen > 0 ? 'text-saldo-red' : 'text-saldo-green'
            }`}
          >
            {maskBrl(totalOpen)}
          </div>
          <div className="mt-0.5 text-[9.5px] text-saldo-muted">
            {summaries.length} {summaries.length === 1 ? 'cartão ativo' : 'cartões ativos'}
          </div>
        </div>
        <div className="bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">DISPONÍVEL ({globalUsage}% USO)</div>
          <div className="tabular mt-0.5 text-[15px] font-extrabold text-saldo-green">
            {maskBrl(totalAvail)}
          </div>
          <div className="tabular mt-0.5 text-[9.5px] text-saldo-muted">
            Total {maskBrl(totalLimit)}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-saldo-border bg-saldo-toolbar px-3 py-2">
        <LedgerButton palette={palette} variant="primary" compact onClick={onNewCard}>
          <Plus size={13} /> Novo cartão
        </LedgerButton>
        <span className="text-[11px] text-saldo-muted">Toque no cartão para abrir fatura</span>
      </div>

      {summaries.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-9 text-center">
          <span className="text-[13px] font-semibold text-saldo-ink">Nenhum cartão cadastrado.</span>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewCard}>
            <Plus size={14} /> Cadastrar primeiro cartão
          </LedgerButton>
        </div>
      ) : (
        summaries.map((s, idx) => {
          const st = cardStatusBadge(s.invoiceStatus);
          const usagePct = Math.min(100, Math.round(s.usageRatio * 100));
          return (
            <div
              key={s.card.id}
              onClick={() => {
                triggerHaptic('selection');
                setDetailCardId(s.card.id);
              }}
              className={`ledger-row flex cursor-pointer flex-col gap-2 border-b border-saldo-border p-3 ${
                idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
              }`}
            >
              {/* Card Title + Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <MethodIcon kind="card" size={14} color={palette.blue} />
                    <strong className="text-[13.5px] leading-tight text-saldo-ink">
                      {s.card.name}
                      {s.card.lastFourDigits ? ` · ••${s.card.lastFourDigits}` : ''}
                    </strong>
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-saldo-muted">
                    Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay}
                  </div>
                </div>
                <StatusBadge label={st.label} tone={st.tone} palette={palette} />
              </div>

              {/* Clean 2x2 Internal Metrics Grid */}
              <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 rounded-[3px] border border-saldo-grid bg-saldo-toolbar px-2.5 py-2">
                <div>
                  <div className="text-[8.5px] font-bold text-saldo-muted">EM ABERTO</div>
                  <div
                    className={`tabular text-[13.5px] font-extrabold ${
                      s.remainingCents > 0 ? 'text-saldo-red' : 'text-saldo-green'
                    }`}
                  >
                    {maskBrl(s.remainingCents)}
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-saldo-muted">PAGO NA FATURA</div>
                  <div className="tabular text-[13.5px] font-extrabold text-saldo-green">
                    {maskBrl(s.paidCents)}
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-saldo-muted">
                    DISPONÍVEL ({usagePct}%)
                  </div>
                  <div className="tabular text-[13px] font-bold text-saldo-blue">
                    {maskBrl(s.availableLimitCents)}
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] font-bold text-saldo-muted">TOTAL DA FATURA</div>
                  <div className="tabular text-[13px] font-bold text-saldo-ink">
                    {maskBrl(s.totalChargesCents)}
                  </div>
                </div>
              </div>

              <LinearProgress variant="determinate" value={usagePct} sx={CARD_PROGRESS_SX} />

              {/* Action Row */}
              <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                <LedgerButton
                  palette={palette}
                  compact
                  className="flex-1"
                  onClick={() => setDetailCardId(s.card.id)}
                >
                  Ver fatura ({s.charges.length}) ›
                </LedgerButton>
                {s.remainingCents > 0 && (
                  <LedgerButton
                    palette={palette}
                    variant="primary"
                    compact
                    onClick={() => onPayInvoice(s)}
                  >
                    Pagar fatura
                  </LedgerButton>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Period Payment History */}
      <div className="border-b border-saldo-border bg-saldo-head px-3 py-2 text-[10px] font-bold text-saldo-ink">
        PAGAMENTOS DE FATURA REGISTRADOS ({allPayments.length})
      </div>
      {allPayments.length === 0 ? (
        <div className="px-3 py-4 text-xs text-saldo-muted">
          Nenhum pagamento de fatura registrado para este mês.
        </div>
      ) : (
        allPayments.map(({ payment, summary, cardName, status }, idx) => (
          <ButtonBase
            key={payment.id}
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setDetailCardId(summary.card.id);
            }}
            className={`ledger-row flex w-full cursor-pointer flex-col items-stretch gap-1 border-b border-saldo-grid px-3 py-2.5 text-left active:bg-saldo-hover-row ${
              idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[12.5px] text-saldo-ink">{cardName}</strong>
              <span className="tabular text-[13px] font-extrabold text-saldo-green">
                {maskBrl(payment.amountCents)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10.5px] text-saldo-muted">
              <span className="tabular">
                {formatShortDate(payment.date)} · Pago via {accMap.get(payment.accountId)?.name ?? 'Conta'}
              </span>
              <StatusBadge
                label={status === 'paid' ? 'QUITADA' : 'PARCIAL'}
                tone={status === 'paid' ? 'green' : 'amber'}
                palette={palette}
              />
            </div>
          </ButtonBase>
        ))
      )}
    </div>
  );
});

import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';
import { ArrowLeft, MoreHorizontal, Plus } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import {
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
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { groupByDate } from '../../utils/dateGrouping';
import { triggerHaptic } from '../../utils/haptics';

const LIMIT_BAR_SX = {
  height: 6,
  borderRadius: '2px',
  bgcolor: 'var(--saldo-grid)',
  '& .MuiLinearProgress-bar': { bgcolor: 'var(--saldo-blue)', borderRadius: '2px' },
} as const;

export function cardStatusBadge(st: CardInvoiceStatus): { label: string; tone: BadgeTone } {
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

interface MobileCardDetailViewProps {
  summary: CardInvoiceSummary;
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onBack: () => void;
  onNewChargeInCard: (cardId: string) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
  onEditCard: (card: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Clean 2-tier Mobile Credit Card Detail screen:
 * - Tier 1: Back link, card title + closing/due dates, and `···` edit/delete button
 * - Tier 2: Full-width dedicated action strip (`Pagar fatura` + `+ Compra`)
 * - Invoice summary card with limit bar and date-grouped purchase rows
 */
export const MobileCardDetailView = memo(function MobileCardDetailView({
  summary,
  accounts,
  monthKey,
  palette,
  onBack,
  onNewChargeInCard,
  onPayInvoice,
  onEditCard,
  onEditTx,
  onDeleteTx,
}: MobileCardDetailViewProps) {
  const { maskBrl } = usePrivacyMode();
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const chargeGroups = useMemo(
    () => groupByDate(summary.charges, (ch) => ch.date),
    [summary.charges],
  );

  const st = cardStatusBadge(summary.invoiceStatus);
  const usagePct = Math.min(100, Math.round(summary.usageRatio * 100));
  const usedCents = Math.max(0, summary.card.creditLimitCents - summary.availableLimitCents);

  return (
    <div className="anim-view flex-1 overflow-y-auto overscroll-y-contain bg-saldo-canvas">
      {/* 2-Tier Detail Header */}
      <div className="flex flex-col gap-2.5 border-b border-saldo-border bg-saldo-bg px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <ButtonBase
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onBack();
            }}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[3px] px-1.5 text-xs font-semibold text-saldo-muted active:bg-saldo-hover-surface active:text-saldo-ink"
          >
            <ArrowLeft size={14} /> Voltar
          </ButtonBase>

          <ButtonBase
            type="button"
            aria-label="Editar ou excluir cartão"
            onClick={() => {
              triggerHaptic('selection');
              onEditCard(summary.card);
            }}
            className="ledger-btn ledger-btn--secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink active:scale-95 active:bg-saldo-hover-surface"
          >
            <MoreHorizontal size={16} />
          </ButtonBase>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-saldo-border bg-saldo-toolbar">
            <MethodIcon kind="card" size={17} color={palette.blue} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-extrabold text-saldo-ink">
              {summary.card.name}
              {summary.card.lastFourDigits ? ` · ••${summary.card.lastFourDigits}` : ''}
            </div>
            <div className="text-[11px] text-saldo-muted">
              Fecha dia {String(summary.card.closingDay).padStart(2, '0')} · Vence dia{' '}
              {String(summary.card.dueDay).padStart(2, '0')}
            </div>
          </div>
        </div>

        <div className={`grid gap-2 ${summary.remainingCents > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {summary.remainingCents > 0 && (
            <LedgerButton
              palette={palette}
              variant="primary"
              fullWidth
              className="min-h-10"
              onClick={() => onPayInvoice(summary)}
            >
              Pagar fatura
            </LedgerButton>
          )}
          <LedgerButton
            palette={palette}
            variant={summary.remainingCents > 0 ? 'secondary' : 'primary'}
            fullWidth
            className="min-h-10"
            onClick={() => onNewChargeInCard(summary.card.id)}
          >
            <Plus size={14} /> Compra
          </LedgerButton>
        </div>
      </div>

      {/* Invoice Summary Card */}
      <div className="p-3">
        <section className="flex flex-col gap-2.5 rounded border border-saldo-border bg-saldo-bg p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-[0.04em] text-saldo-muted">
              FATURA {formatMonthLabel(monthKey, true).toUpperCase()}
            </span>
            <StatusBadge label={st.label} tone={st.tone} palette={palette} />
          </div>

          <div className="tabular text-[22px] font-extrabold leading-none text-saldo-ink">
            {maskBrl(summary.totalChargesCents)}
          </div>

          <div className="flex flex-col gap-1">
            <LinearProgress variant="determinate" value={usagePct} sx={LIMIT_BAR_SX} />
            <div className="tabular flex items-center justify-between text-[10.5px] text-saldo-muted">
              <span>
                Uso: {maskBrl(usedCents)} / {maskBrl(summary.card.creditLimitCents)} ({usagePct}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 border-t border-saldo-grid pt-2">
            <div>
              <div className="text-[8.5px] font-bold text-saldo-muted">PAGO</div>
              <div className="tabular mt-0.5 text-xs font-extrabold text-saldo-green">
                {maskBrl(summary.paidCents)}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-bold text-saldo-muted">EM ABERTO</div>
              <div
                className={`tabular mt-0.5 text-xs font-extrabold ${
                  summary.remainingCents > 0 ? 'text-saldo-red' : 'text-saldo-green'
                }`}
              >
                {maskBrl(summary.remainingCents)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[8.5px] font-bold text-saldo-muted">DISPONÍVEL</div>
              <div className="tabular mt-0.5 text-xs font-extrabold text-saldo-blue">
                {maskBrl(summary.availableLimitCents)}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Date-Grouped Card Charges */}
      <div className="border-y border-saldo-border bg-saldo-head px-3 py-1.5 text-[10px] font-bold text-saldo-ink">
        COMPRAS DESTA FATURA ({summary.charges.length})
      </div>
      {summary.charges.length === 0 ? (
        <div className="flex flex-col items-center gap-2.5 bg-saldo-bg px-4 py-7 text-center">
          <span className="text-xs text-saldo-muted">Nenhuma compra nesta fatura.</span>
          <LedgerButton
            palette={palette}
            compact
            onClick={() => onNewChargeInCard(summary.card.id)}
          >
            <Plus size={13} /> Registrar compra
          </LedgerButton>
        </div>
      ) : (
        <div className="bg-saldo-bg">
          {chargeGroups.map((group) => (
            <div key={group.dateIso}>
              <div className="border-b border-saldo-grid bg-saldo-sub-head px-3 py-1 text-[10px] font-bold tracking-[0.04em] text-saldo-muted">
                {group.label}
              </div>
              {group.items.map((ch, idx) => (
                <ButtonBase
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveTx(ch)}
                  className={`ledger-row flex w-full cursor-pointer flex-col items-stretch gap-1 border-b border-saldo-grid px-3 py-2.5 text-left active:bg-saldo-hover-row ${
                    idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex-1 text-[12.5px] font-semibold leading-[1.3] text-saldo-ink">
                      {ch.name}
                    </div>
                    <span className="tabular shrink-0 whitespace-nowrap text-[13.5px] font-extrabold text-saldo-red">
                      {maskBrl(-ch.amountCents)}
                    </span>
                  </div>
                  <div className="tabular text-[10.5px] text-saldo-muted">
                    {ch.category}
                    {ch.installmentCount > 1
                      ? ` · Parcela ${ch.installmentNumber}/${ch.installmentCount}`
                      : ''}
                  </div>
                </ButtonBase>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Isolated Payments for THIS Card */}
      <div className="border-y border-saldo-border bg-saldo-head px-3 py-1.5 text-[10px] font-bold text-saldo-ink">
        PAGAMENTOS DESTA FATURA ({summary.payments.length})
      </div>
      {summary.payments.length === 0 ? (
        <div className="flex items-center justify-between gap-2 bg-saldo-bg px-3 py-4 text-xs text-saldo-muted">
          <span>Nenhum pagamento registrado nesta fatura.</span>
          {summary.remainingCents > 0 && (
            <LedgerButton
              palette={palette}
              variant="primary"
              compact
              onClick={() => onPayInvoice(summary)}
            >
              Pagar
            </LedgerButton>
          )}
        </div>
      ) : (
        <div className="bg-saldo-bg">
          {summary.payments.map((payment, idx) => {
            const sourceAcc = accMap.get(payment.accountId);
            return (
              <ButtonBase
                key={payment.id}
                type="button"
                onClick={() => setActiveTx(payment)}
                className={`ledger-row flex w-full cursor-pointer flex-col items-stretch gap-1 border-b border-saldo-grid px-3 py-2.5 text-left active:bg-saldo-hover-row ${
                  idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[12.5px] text-saldo-ink">
                    Via {sourceAcc?.name ?? 'Conta'}
                  </strong>
                  <span className="tabular text-[13px] font-extrabold text-saldo-green">
                    {maskBrl(payment.amountCents)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-saldo-muted">
                  <span className="tabular">
                    {formatShortDate(payment.date)}
                    {payment.notes ? ` · ${payment.notes}` : ''}
                  </span>
                  <StatusBadge
                    label={summary.invoiceStatus === 'paid' ? 'QUITADA' : 'PARCIAL'}
                    tone={summary.invoiceStatus === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                  />
                </div>
              </ButtonBase>
            );
          })}
        </div>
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
});

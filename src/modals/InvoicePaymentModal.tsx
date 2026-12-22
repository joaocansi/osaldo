import { useEffect, useState } from 'react';
import {
  formatBrl,
  formatMonthLabel,
  todayIso,
  type CardInvoiceSummary,
  type CashAccountOverview,
  type PayCardInvoiceInput,
} from '../api/types';
import { DesktopDateField } from '../components/desktop/DesktopDateField';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { DesktopSelectField } from '../components/desktop/DesktopSelectField';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { MobileDateField } from '../components/mobile/MobileDateField';
import { MobileSelectSheet } from '../components/mobile/MobileSelectSheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface InvoicePaymentModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  summary: CardInvoiceSummary | null;
  cashOverviews: CashAccountOverview[];
  onClose: () => void;
  onPay: (input: PayCardInvoiceInput) => Promise<void>;
}

/** Credit card invoice payment dialog (partial or full) with negative balance warning. */
export function InvoicePaymentModal({
  open,
  platform,
  palette,
  summary,
  cashOverviews,
  onClose,
  onPay,
}: InvoicePaymentModalProps) {
  const isMobile = platform === 'mobile';
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [amountCents, setAmountCents] = useState(0);
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [needsNegativeConfirm, setNeedsNegativeConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !summary) return;
    setErr(null);
    setNeedsNegativeConfirm(false);
    setSourceAccountId(cashOverviews[0]?.account.id ?? '');
    setAmountCents(summary.remainingCents);
    setPaymentDate(todayIso());
  }, [open, summary, cashOverviews]);

  if (!summary) return null;

  const options = cashOverviews.map((o) => ({
    value: o.account.id,
    label: o.account.name,
    subtitle: formatBrl(o.currentBalanceCents),
    accountKind: o.account.kind,
  }));

  const submit = async (confirmNeg: boolean) => {
    setErr(null);
    try {
      const dueDay = String(Math.min(28, Math.max(1, summary.card.dueDay))).padStart(2, '0');
      await onPay({
        cardId: summary.card.id,
        sourceAccountId,
        amountCents,
        paymentDate,
        invoiceDueDate: `${summary.period}-${dueDay}`,
        negativeBalanceConfirmed: confirmNeg,
      });
      onClose();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes('NEGATIVE_BALANCE_CONFIRMATION_REQUIRED')) {
        setNeedsNegativeConfirm(true);
      } else {
        setErr(msg);
      }
    }
  };

  const body = (
    <>
      <div
        style={{
          padding: 10,
          borderRadius: 3,
          background: palette.head,
          border: `1px solid ${palette.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <span style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink }}>
          {summary.card.name} · Fatura {formatMonthLabel(summary.period)}
        </span>
        <span className="mono" style={{ fontSize: 11.5, color: palette.muted }}>
          Total {formatBrl(summary.totalChargesCents)} · Pago {formatBrl(summary.paidCents)} ·{' '}
          <strong style={{ color: palette.red }}>Em aberto {formatBrl(summary.remainingCents)}</strong>
        </span>
      </div>

      {isMobile ? (
        <MobileSelectSheet
          label="Conta pagadora *"
          sheetTitle="Conta pagadora"
          value={sourceAccountId}
          options={options}
          onChange={setSourceAccountId}
          palette={palette}
        />
      ) : (
        <DesktopSelectField
          label="Conta pagadora *"
          value={sourceAccountId}
          options={options}
          onChange={setSourceAccountId}
          palette={palette}
        />
      )}

      <LedgerCurrencyInput
        label="Valor do pagamento (parcial ou total) *"
        valueCents={amountCents}
        onChangeCents={setAmountCents}
        palette={palette}
        large={isMobile}
      />

      {isMobile ? (
        <MobileDateField label="Data do pagamento" value={paymentDate} onChange={setPaymentDate} palette={palette} />
      ) : (
        <DesktopDateField label="Data do pagamento" value={paymentDate} onChange={setPaymentDate} palette={palette} />
      )}

      {needsNegativeConfirm && (
        <div
          style={{
            padding: 10,
            borderRadius: 3,
            background: palette.amberBg,
            border: `1px solid ${palette.amber}`,
            fontSize: 12,
            color: palette.ink,
          }}
        >
          Este pagamento deixará a conta pagadora com saldo negativo. Deseja confirmar mesmo assim?
        </div>
      )}

      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton palette={palette} onClick={onClose} fullWidth={isMobile}>
        Cancelar
      </LedgerButton>
      <LedgerButton
        palette={palette}
        variant={needsNegativeConfirm ? 'danger' : 'primary'}
        onClick={() => submit(needsNegativeConfirm)}
        fullWidth={isMobile}
      >
        {needsNegativeConfirm ? 'Confirmar mesmo negativo' : 'Confirmar pagamento'}
      </LedgerButton>
    </>
  );

  return isMobile ? (
    <MobileBottomSheet open={open} title="Pagar fatura" onClose={onClose} palette={palette} footer={footer}>
      {body}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title="Pagar fatura" onClose={onClose} palette={palette} width={430} footer={footer}>
      {body}
    </DesktopModal>
  );
}

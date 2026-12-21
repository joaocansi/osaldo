import { useState } from 'react';
import {
  formatBRL,
  formatMonthLabel,
  toIsoDate,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerCurrencyInput } from '../ui/LedgerCurrencyInput';
import { LedgerDateField } from '../ui/LedgerDateField';
import { LedgerSelectField } from '../ui/LedgerSelectField';
import { LedgerTextField } from '../ui/LedgerTextField';

/** Sharp Ledger Classic credit card invoice payment dialog with negative-balance guard. */
export function ClassicInvoicePaymentModal({
  p,
  summary,
  cashAccounts,
  onClose,
  onSubmit,
}: {
  p: ClassicPalette;
  summary: CardInvoiceSummary;
  cashAccounts: FinanceAccount[];
  onClose: () => void;
  onSubmit: (d: {
    sourceAccountId: string;
    amountCents: number;
    paymentDate: string;
    notes: string;
    negativeConfirmed: boolean;
  }) => Promise<void>;
}) {
  const [sourceId, setSourceId] = useState(cashAccounts[0]?.id ?? '');
  const [amountCents, setAmountCents] = useState(summary.remainingCents);
  const [paymentDate, setPaymentDate] = useState(toIsoDate(new Date()));
  const [notes, setNotes] = useState('');
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (confirmed: boolean) => {
    if (!sourceId || amountCents <= 0) return setError('Selecione a conta de origem e informe o valor.');
    try {
      await onSubmit({ sourceAccountId: sourceId, amountCents, paymentDate, notes, negativeConfirmed: confirmed });
      onClose();
    } catch (e) {
      if (e instanceof Error && e.message === 'NEGATIVE_BALANCE_CONFIRMATION_REQUIRED') {
        setNeedsConfirm(true);
      } else {
        setError(e instanceof Error ? e.message : 'Erro ao registrar pagamento.');
      }
    }
  };

  return (
    <ClassicModal
      p={p}
      title={`Pagar Fatura · ${summary.card.name} (${formatMonthLabel(summary.period)})`}
      maxWidth={460}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton
            p={p}
            label={needsConfirm ? 'Confirmar saldo negativo' : 'Registrar pagamento'}
            primary
            onClick={() => void run(needsConfirm)}
          />
        </>
      }
    >
      <div style={{ padding: 8, background: p.rowOdd, border: `1px solid ${p.grid}`, borderRadius: 3, display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
        <span style={{ color: p.muted }}>Em aberto na fatura:</span>
        <strong style={{ color: p.red, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(summary.remainingCents)}</strong>
      </div>
      <LedgerSelectField
        p={p}
        label="Conta de origem"
        value={sourceId}
        options={cashAccounts.map((a) => ({ value: a.id, label: a.name }))}
        onChange={setSourceId}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <LedgerCurrencyInput p={p} label="Valor a pagar (R$)" cents={amountCents} onChangeCents={setAmountCents} />
        <LedgerDateField p={p} label="Data do pagamento" value={paymentDate} onChange={setPaymentDate} />
      </div>
      <LedgerTextField p={p} label="Observação (opcional)" value={notes} onChange={setNotes} placeholder="Ex.: Pagamento total" />
      {needsConfirm && (
        <div style={{ padding: 8, background: `${p.amber}1C`, border: `1px solid ${p.amber}`, borderRadius: 3, fontSize: 11.5, color: p.amber, fontWeight: 600 }}>
          Após este pagamento, o saldo da conta de origem ficará negativo. Clique em &quot;Confirmar saldo negativo&quot; para continuar.
        </div>
      )}
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

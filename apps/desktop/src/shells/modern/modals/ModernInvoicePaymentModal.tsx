import { useState } from 'react';
import {
  formatBRL,
  toIsoDate,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalFrame, modernFieldStyle } from '../ui/ModernModalFrame';

/** Credit Card Invoice Payment Modal with live BRL mask and negative-balance guard. */
export function ModernInvoicePaymentModal({
  p,
  summary,
  cashAccounts,
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  summary: CardInvoiceSummary;
  cashAccounts: FinanceAccount[];
  onClose: () => void;
  onSubmit: (d: {
    sourceAccountId: string;
    amountCents: number;
    paymentDate: string;
    negativeConfirmed: boolean;
  }) => Promise<void>;
}) {
  const [sourceId, setSourceId] = useState(cashAccounts[0]?.id ?? '');
  const [amountCents, setAmountCents] = useState(summary.remainingCents);
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const field = modernFieldStyle(p);

  const run = async (confirmed: boolean) => {
    if (!sourceId || amountCents <= 0) return setErr('Selecione a conta de origem e o valor.');
    try {
      await onSubmit({ sourceAccountId: sourceId, amountCents, paymentDate: date, negativeConfirmed: confirmed });
      onClose();
    } catch (e) {
      if (e instanceof Error && e.message === 'NEGATIVE_BALANCE_CONFIRMATION_REQUIRED') {
        setNeedsConfirm(true);
      } else {
        setErr(e instanceof Error ? e.message : 'Erro ao registrar pagamento.');
      }
    }
  };

  return (
    <ModernModalFrame p={p} title={`Pagar fatura · ${summary.card.name}`} maxWidth={460} onClose={onClose}>
      <div style={{ padding: 12, borderRadius: 12, background: p.surfaceAlt, display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
        <span style={{ color: p.muted }}>Em aberto na fatura</span>
        <strong style={{ color: p.red, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(summary.remainingCents)}</strong>
      </div>
      <select style={field} value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
        {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'end' }}>
        <ModernCurrencyInput p={p} label="Valor" cents={amountCents} onChangeCents={setAmountCents} />
        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Data</span>
          <input type="date" style={field} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {needsConfirm && (
        <div style={{ padding: 12, borderRadius: 12, background: `${p.amber}1C`, color: p.amber, fontSize: 12.5, fontWeight: 600 }}>
          A conta de origem ficará com saldo negativo após este pagamento. Clique em &quot;Confirmar mesmo assim&quot; para prosseguir.
        </div>
      )}
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton
          p={p}
          label={needsConfirm ? 'Confirmar mesmo assim' : 'Registrar pagamento'}
          primary
          onClick={() => void run(needsConfirm)}
        />
      </div>
    </ModernModalFrame>
  );
}

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  toIsoDate,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicCurrencyInput } from '../ui/ClassicCurrencyInput';
import { ClassicDateField } from '../ui/ClassicDateField';
import { ClassicAccountKindIcon } from '../ui/ClassicIcons';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';
import { ClassicSelectField } from '../ui/ClassicSelectField';

/** Credit card invoice payment modal for Ledger Classic Mobile with Select & calendar date picker. */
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
    negativeConfirmed: boolean;
  }) => Promise<void>;
}) {
  const [sourceId, setSourceId] = useState(cashAccounts[0]?.id ?? '');
  const [amountCents, setAmountCents] = useState(summary.remainingCents);
  const [paymentDate, setPaymentDate] = useState(toIsoDate(new Date()));
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (confirmed: boolean) => {
    if (!sourceId || amountCents <= 0) return setError('Selecione a conta e informe o valor.');
    try {
      await onSubmit({ sourceAccountId: sourceId, amountCents, paymentDate, negativeConfirmed: confirmed });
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
    <ClassicModalSheet
      p={p}
      visible
      title={`Pagar Fatura · ${summary.card.name} (${formatMonthLabel(summary.period)})`}
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" onPress={onClose} />
          <ClassicButton
            p={p}
            label={needsConfirm ? 'Confirmar negativo' : 'Pagar'}
            primary
            onPress={() => void run(needsConfirm)}
          />
        </>
      }
    >
      <View style={[styles.banner, { backgroundColor: p.rowOdd, borderColor: p.grid }]}>
        <Text style={{ color: p.muted, fontSize: 12 }}>Em aberto na fatura</Text>
        <Text style={{ color: p.red, fontSize: 14, fontWeight: '800' }}>{formatBRL(summary.remainingCents)}</Text>
      </View>
      <ClassicSelectField
        p={p}
        label="Conta de origem"
        value={sourceId}
        options={cashAccounts.map((a) => ({
          value: a.id,
          label: a.name,
          badge: accountKindLabel(a.kind),
          icon: <ClassicAccountKindIcon kind={a.kind} size={13} color={p.muted} />,
        }))}
        placeholder="Selecione a conta"
        emptyMessage="Cadastre uma conta bancária para pagar a fatura."
        onChange={setSourceId}
      />
      <ClassicCurrencyInput p={p} label="Valor a pagar (R$)" cents={amountCents} onChangeCents={setAmountCents} />
      <ClassicDateField p={p} label="Data do pagamento" value={paymentDate} onChange={setPaymentDate} />
      {needsConfirm ? (
        <View style={[styles.warn, { borderColor: p.amber, backgroundColor: `${p.amber}1C` }]}>
          <Text style={{ color: p.amber, fontSize: 12, fontWeight: '700' }}>
            A conta de origem ficará com saldo negativo. Toque em &quot;Confirmar negativo&quot; para continuar.
          </Text>
        </View>
      ) : null}
      {error ? <Text style={{ color: p.red, fontSize: 12, fontWeight: '600' }}>{error}</Text> : null}
    </ClassicModalSheet>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 10,
    borderWidth: 1,
    borderRadius: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warn: { padding: 10, borderWidth: 1, borderRadius: 3 },
});

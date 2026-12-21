import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  formatBRL,
  toIsoDate,
  type CardInvoiceSummary,
  type FinanceAccount,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernAccountKindIcon } from '../ui/ModernCategoryIcons';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernDateField } from '../ui/ModernDateField';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Credit Card Invoice Payment Modal for Modern Mobile with calendar date picker & live BRL mask. */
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
    <ModernModalSheet p={p} visible title={`Pagar fatura · ${summary.card.name}`} onClose={onClose}>
      <View style={[styles.banner, { backgroundColor: p.surfaceAlt }]}>
        <Text style={{ color: p.muted, fontSize: 13 }}>Em aberto na fatura</Text>
        <Text style={{ color: p.red, fontSize: 15, fontWeight: '800' }}>{formatBRL(summary.remainingCents)}</Text>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: p.muted }}>Conta de origem</Text>
        <View style={styles.chipWrap}>
          {cashAccounts.map((a) => {
            const act = sourceId === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setSourceId(a.id)}
                style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
              >
                <ModernAccountKindIcon kind={a.kind} size={13} color={act ? p.onPrimary : p.muted} />
                <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12.5, fontWeight: '700' }}>{a.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ModernCurrencyInput p={p} label="Valor a pagar" cents={amountCents} onChangeCents={setAmountCents} />
      <ModernDateField p={p} label="Data do pagamento" value={date} onChange={setDate} />

      {needsConfirm ? (
        <View style={[styles.warn, { backgroundColor: `${p.amber}1C` }]}>
          <Text style={{ color: p.amber, fontSize: 12.5, fontWeight: '700' }}>
            A conta de origem ficará com saldo negativo. Toque em &quot;Confirmar mesmo assim&quot; para continuar.
          </Text>
        </View>
      ) : null}
      {err ? <Text style={{ color: p.red, fontSize: 12.5, fontWeight: '600' }}>{err}</Text> : null}

      <View style={styles.footer}>
        <ModernButton p={p} label="Cancelar" onPress={onClose} />
        <ModernButton
          p={p}
          label={needsConfirm ? 'Confirmar mesmo assim' : 'Pagar fatura'}
          primary
          onPress={() => void run(needsConfirm)}
        />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 12, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  warn: { padding: 12, borderRadius: 12 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});

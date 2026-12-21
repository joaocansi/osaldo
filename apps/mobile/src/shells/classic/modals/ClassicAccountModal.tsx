import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CARD_BRAND_OPTIONS,
  CASH_ACCOUNT_KIND_OPTIONS,
  type CardBrand,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicCurrencyInput } from '../ui/ClassicCurrencyInput';
import { ClassicAccountKindIcon } from '../ui/ClassicIcons';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';
import { ClassicSelectField } from '../ui/ClassicSelectField';
import { ClassicTextField } from '../ui/ClassicTextField';

/** Create/Edit Account or Credit Card Modal for Ledger Classic Mobile with Select fields & live BRL mask. */
export function ClassicAccountModal({
  p,
  editing,
  initialKind = 'account',
  onClose,
  onSubmit,
}: {
  p: ClassicPalette;
  editing?: FinanceAccount | null;
  initialKind?: string;
  onClose: () => void;
  onSubmit: (d: {
    id?: string;
    name: string;
    kind: string;
    openingBalanceCents: number;
    creditLimitCents: number;
    closingDay: number;
    dueDay: number;
    cardBrand?: CardBrand;
    lastFourDigits: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [kind, setKind] = useState(editing?.kind ?? initialKind);
  const [amountCents, setAmountCents] = useState(
    editing ? (editing.kind === 'card' ? editing.creditLimitCents : Math.abs(editing.openingBalanceCents)) : 0,
  );
  const [closingDay, setClosingDay] = useState(String(editing?.closingDay ?? 4));
  const [dueDay, setDueDay] = useState(String(editing?.dueDay ?? 10));
  const [cardBrand, setCardBrand] = useState<CardBrand>(editing?.cardBrand ?? 'mastercard');
  const [lastFour, setLastFour] = useState(editing?.lastFourDigits ?? '');
  const [error, setError] = useState<string | null>(null);

  const isCard = kind === 'card';

  const handleSave = async () => {
    if (!name.trim()) return setError('Informe o nome da conta ou cartão.');
    await onSubmit({
      id: editing?.id,
      name: name.trim(),
      kind,
      openingBalanceCents: isCard ? 0 : amountCents,
      creditLimitCents: isCard ? amountCents : 0,
      closingDay: Number(closingDay) || 1,
      dueDay: Number(dueDay) || 10,
      cardBrand: isCard ? cardBrand : undefined,
      lastFourDigits: lastFour,
    });
    onClose();
  };

  return (
    <ClassicModalSheet
      p={p}
      visible
      title={editing ? `Editar ${editing.name}` : isCard ? 'Novo Cartão' : 'Nova Conta'}
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" onPress={onClose} />
          <ClassicButton p={p} label="Salvar" primary onPress={() => void handleSave()} />
        </>
      }
    >
      <ClassicTextField p={p} label="Nome *" value={name} onChangeText={setName} placeholder={isCard ? 'Ex.: Itaú Black' : 'Ex.: Conta Itaú'} />
      {!editing ? (
        <ClassicSelectField
          p={p}
          label="Tipo de conta"
          value={kind}
          options={[
            ...Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([value, label]) => ({
              value,
              label,
              group: 'Contas',
              icon: <ClassicAccountKindIcon kind={value} size={13} color={p.muted} />,
            })),
            {
              value: 'card',
              label: 'Cartão de crédito',
              group: 'Cartão',
              icon: <ClassicAccountKindIcon kind="card" size={13} color={p.blue} />,
            },
          ]}
          onChange={setKind}
        />
      ) : null}

      <ClassicCurrencyInput
        p={p}
        label={isCard ? 'Limite total (R$)' : 'Saldo inicial (R$)'}
        cents={amountCents}
        onChangeCents={setAmountCents}
      />

      {isCard ? (
        <>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <ClassicTextField p={p} label="Fecha dia" value={closingDay} onChangeText={setClosingDay} digitsOnly maxLength={2} />
            </View>
            <View style={{ flex: 1 }}>
              <ClassicTextField p={p} label="Vence dia" value={dueDay} onChangeText={setDueDay} digitsOnly maxLength={2} />
            </View>
            <View style={{ flex: 1 }}>
              <ClassicTextField p={p} label="Final 4" value={lastFour} onChangeText={setLastFour} digitsOnly maxLength={4} placeholder="1234" />
            </View>
          </View>
          <ClassicSelectField
            p={p}
            label="Bandeira"
            value={cardBrand}
            options={Object.entries(CARD_BRAND_OPTIONS).map(([value, label]) => ({ value, label }))}
            onChange={(v) => setCardBrand(v as CardBrand)}
          />
        </>
      ) : null}
      {error ? <Text style={[styles.err, { color: p.red }]}>{error}</Text> : null}
    </ClassicModalSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  err: { fontSize: 12, fontWeight: '600' },
});

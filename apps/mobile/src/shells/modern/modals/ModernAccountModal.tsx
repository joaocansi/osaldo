import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  CARD_BRAND_OPTIONS,
  CASH_ACCOUNT_KIND_OPTIONS,
  type CardBrand,
  type FinanceAccount,
} from '@saldo/core';
import { CARD_VISUAL_THEMES, type ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernAccountKindIcon } from '../ui/ModernCategoryIcons';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalSheet } from '../ui/ModernModalSheet';
import { ModernSelectField } from '../ui/ModernSelectField';

/** Full Modern Mobile Account & Credit Card Modal with Select fields, live BRL mask & 16 bank themes. */
export function ModernAccountModal({
  p,
  editing,
  initialKind = 'account',
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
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
    lastFourDigits?: string;
    cardStyle?: string;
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
  const [last4, setLast4] = useState(editing?.lastFourDigits ?? '');
  const [cardStyle, setCardStyle] = useState(editing?.cardStyle ?? '');
  const [err, setErr] = useState<string | null>(null);

  const isCard = kind === 'card';
  const inputStyle = [styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }];

  const save = async () => {
    if (!name.trim()) return setErr('Informe o nome da conta ou cartão.');
    await onSubmit({
      id: editing?.id,
      name: name.trim(),
      kind,
      openingBalanceCents: isCard ? 0 : amountCents,
      creditLimitCents: isCard ? Math.max(0, amountCents) : 0,
      closingDay: Number(closingDay) || 1,
      dueDay: Number(dueDay) || 10,
      cardBrand: isCard ? cardBrand : undefined,
      lastFourDigits: isCard ? last4 : undefined,
      cardStyle: isCard && cardStyle ? cardStyle : undefined,
    });
    onClose();
  };

  return (
    <ModernModalSheet
      p={p}
      visible
      title={editing ? `Editar ${editing.name}` : isCard ? 'Novo cartão de crédito' : 'Nova conta'}
      onClose={onClose}
    >
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: p.muted }]}>Nome</Text>
        <TextInput
          style={inputStyle}
          placeholder={isCard ? 'Ex.: Itaú Black' : 'Ex.: Conta Itaú'}
          placeholderTextColor={p.muted}
          value={name}
          onChangeText={setName}
        />
      </View>

      {!editing ? (
        <ModernSelectField
          p={p}
          label="Categoria da conta"
          value={kind}
          options={[
            ...Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => ({
              value: k,
              label: lbl,
              group: 'Contas',
              icon: <ModernAccountKindIcon kind={k} size={14} color={p.ink} />,
            })),
            {
              value: 'card',
              label: 'Cartão de crédito',
              group: 'Cartão',
              icon: <ModernAccountKindIcon kind="card" size={14} color={p.blue} />,
            },
          ]}
          onChange={setKind}
        />
      ) : null}

      <ModernCurrencyInput
        p={p}
        label={isCard ? 'Limite total' : 'Saldo inicial'}
        cents={amountCents}
        onChangeCents={setAmountCents}
      />

      {isCard ? (
        <>
          <View style={styles.row3}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: p.muted }]}>Fecha dia</Text>
              <TextInput
                style={inputStyle}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="4"
                placeholderTextColor={p.muted}
                value={closingDay}
                onChangeText={(r) => setClosingDay(r.replace(/\D/g, ''))}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: p.muted }]}>Vence dia</Text>
              <TextInput
                style={inputStyle}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="10"
                placeholderTextColor={p.muted}
                value={dueDay}
                onChangeText={(r) => setDueDay(r.replace(/\D/g, ''))}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.label, { color: p.muted }]}>Final 4</Text>
              <TextInput
                style={inputStyle}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="1234"
                placeholderTextColor={p.muted}
                value={last4}
                onChangeText={(r) => setLast4(r.replace(/\D/g, ''))}
              />
            </View>
          </View>

          <ModernSelectField
            p={p}
            label="Bandeira"
            value={cardBrand}
            options={Object.entries(CARD_BRAND_OPTIONS).map(([k, lbl]) => ({ value: k, label: lbl }))}
            onChange={(v) => setCardBrand(v as CardBrand)}
          />

          <Text style={[styles.label, { color: p.muted }]}>Visual do cartão</Text>
          <View style={styles.chipWrap}>
            {CARD_VISUAL_THEMES.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setCardStyle(t.id)}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: t.swatch,
                    borderColor: cardStyle === t.id ? p.blue : p.border,
                    borderWidth: cardStyle === t.id ? 3 : 1,
                  },
                ]}
              />
            ))}
          </View>
        </>
      ) : null}

      {err ? <Text style={{ color: p.red, fontSize: 12.5, fontWeight: '600' }}>{err}</Text> : null}
      <View style={styles.footer}>
        <ModernButton p={p} label="Cancelar" onPress={onClose} />
        <ModernButton p={p} label="Salvar" primary onPress={() => void save()} />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { gap: 5 },
  label: { fontSize: 12, fontWeight: '600' },
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  row3: { flexDirection: 'row', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});

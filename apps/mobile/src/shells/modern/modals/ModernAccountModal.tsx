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
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Full Modern Mobile Account & Credit Card Modal with live BRL mask & 16 bank themes. */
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
      <TextInput
        style={inputStyle}
        placeholder={isCard ? 'Nome (ex.: Itaú Black)' : 'Nome (ex.: Conta Itaú)'}
        placeholderTextColor={p.muted}
        value={name}
        onChangeText={setName}
      />

      {!editing ? (
        <View style={styles.chipWrap}>
          {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => {
            const act = kind === k;
            return (
              <Pressable
                key={k}
                onPress={() => setKind(k)}
                style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
              >
                <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{lbl}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setKind('card')}
            style={[styles.chip, { backgroundColor: isCard ? p.primary : p.surfaceAlt, borderColor: isCard ? p.primary : p.border }]}
          >
            <Text style={{ color: isCard ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>Cartão de crédito</Text>
          </Pressable>
        </View>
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
            <TextInput
              style={[inputStyle, { flex: 1 }]}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="Fecha"
              placeholderTextColor={p.muted}
              value={closingDay}
              onChangeText={(r) => setClosingDay(r.replace(/\D/g, ''))}
            />
            <TextInput
              style={[inputStyle, { flex: 1 }]}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="Vence"
              placeholderTextColor={p.muted}
              value={dueDay}
              onChangeText={(r) => setDueDay(r.replace(/\D/g, ''))}
            />
            <TextInput
              style={[inputStyle, { flex: 1 }]}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="Final 4"
              placeholderTextColor={p.muted}
              value={last4}
              onChangeText={(r) => setLast4(r.replace(/\D/g, ''))}
            />
          </View>

          <View style={styles.chipWrap}>
            {Object.entries(CARD_BRAND_OPTIONS).map(([k, lbl]) => {
              const act = cardBrand === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setCardBrand(k as CardBrand)}
                  style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
                >
                  <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{lbl}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={{ fontSize: 12, fontWeight: '600', color: p.muted }}>Visual do cartão</Text>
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
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  row3: { flexDirection: 'row', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Monthly category budget modal for Modern Mobile with live BRL mask. */
export function ModernBudgetModal({
  p,
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  onClose: () => void;
  onSubmit: (cat: string, limitCents: number) => Promise<void>;
}) {
  const [cat, setCat] = useState<string>(FINANCE_CATEGORIES[0]);
  const [limitCents, setLimitCents] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if (limitCents <= 0) return setErr('Informe um limite mensal maior que zero.');
    await onSubmit(cat, limitCents);
    onClose();
  };

  return (
    <ModernModalSheet p={p} visible title="Nova meta mensal" onClose={onClose}>
      <View style={styles.chipWrap}>
        {FINANCE_CATEGORIES.map((c) => {
          const act = cat === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCat(c)}
              style={[styles.chip, { backgroundColor: act ? p.primary : p.surfaceAlt, borderColor: act ? p.primary : p.border }]}
            >
              <Text style={{ color: act ? p.onPrimary : p.ink, fontSize: 12, fontWeight: '600' }}>{c}</Text>
            </Pressable>
          );
        })}
      </View>
      <ModernCurrencyInput p={p} label="Limite mensal" cents={limitCents} onChangeCents={setLimitCents} />
      {err ? <Text style={{ color: p.red, fontSize: 12.5, fontWeight: '600' }}>{err}</Text> : null}
      <View style={styles.footer}>
        <ModernButton p={p} label="Cancelar" onPress={onClose} />
        <ModernButton p={p} label="Salvar meta" primary onPress={() => void save()} />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});

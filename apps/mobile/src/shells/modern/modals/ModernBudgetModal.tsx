import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernCategoryPicker } from '../ui/ModernCategoryPicker';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Monthly category budget modal for Modern Mobile with icon category picker & live BRL mask. */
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
      <ModernCategoryPicker p={p} label="Categoria" value={cat} onChange={setCat} />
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
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});

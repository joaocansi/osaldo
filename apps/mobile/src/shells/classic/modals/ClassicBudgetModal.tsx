import { useState } from 'react';
import { Text } from 'react-native';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicChipGroup } from '../ui/ClassicChipGroup';
import { ClassicCurrencyInput } from '../ui/ClassicCurrencyInput';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';

/** Monthly category budget modal for Ledger Classic Mobile with live BRL mask. */
export function ClassicBudgetModal({
  p,
  onClose,
  onSubmit,
}: {
  p: ClassicPalette;
  onClose: () => void;
  onSubmit: (category: string, limitCents: number) => Promise<void>;
}) {
  const [category, setCategory] = useState<string>(FINANCE_CATEGORIES[0]);
  const [limitCents, setLimitCents] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (limitCents <= 0) return setError('Informe um limite maior que zero.');
    await onSubmit(category, limitCents);
    onClose();
  };

  return (
    <ClassicModalSheet
      p={p}
      visible
      title="Nova Meta Mensal"
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" onPress={onClose} />
          <ClassicButton p={p} label="Salvar" primary onPress={() => void handleSave()} />
        </>
      }
    >
      <ClassicChipGroup
        p={p}
        label="Categoria"
        value={category}
        options={FINANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
        onChange={setCategory}
      />
      <ClassicCurrencyInput p={p} label="Limite mensal (R$)" cents={limitCents} onChangeCents={setLimitCents} />
      {error ? <Text style={{ color: p.red, fontSize: 12, fontWeight: '600' }}>{error}</Text> : null}
    </ClassicModalSheet>
  );
}

import { useState } from 'react';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerCurrencyInput } from '../ui/LedgerCurrencyInput';
import { LedgerSelectField } from '../ui/LedgerSelectField';

/** Modal for creating or updating a monthly category budget with live BRL mask. */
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
    if (limitCents <= 0) return setError('Informe um limite mensal maior que zero.');
    await onSubmit(category, limitCents);
    onClose();
  };

  return (
    <ClassicModal
      p={p}
      title="Novo Orçamento Mensal"
      maxWidth={420}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton p={p} label="Salvar" primary onClick={() => void handleSave()} />
        </>
      }
    >
      <LedgerSelectField
        p={p}
        label="Categoria"
        value={category}
        options={FINANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
        onChange={setCategory}
      />
      <LedgerCurrencyInput
        p={p}
        label="Limite mensal (R$)"
        cents={limitCents}
        onChangeCents={setLimitCents}
        onEnter={() => void handleSave()}
      />
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

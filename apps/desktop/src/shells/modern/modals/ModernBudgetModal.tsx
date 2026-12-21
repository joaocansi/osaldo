import { useState } from 'react';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalFrame, modernFieldStyle } from '../ui/ModernModalFrame';

/** Monthly Category Budget Modal with live BRL currency input. */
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
    <ModernModalFrame p={p} title="Nova meta mensal" maxWidth={420} onClose={onClose}>
      <select style={modernFieldStyle(p)} value={cat} onChange={(e) => setCat(e.target.value)}>
        {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <ModernCurrencyInput
        p={p}
        label="Limite mensal"
        cents={limitCents}
        onChangeCents={setLimitCents}
        onEnter={() => void save()}
      />
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar meta" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

import { useState } from 'react';
import {
  CARD_BRAND_OPTIONS,
  CASH_ACCOUNT_KIND_OPTIONS,
  type CardBrand,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerCurrencyInput } from '../ui/LedgerCurrencyInput';
import { LedgerSelectField, type LedgerSelectOption } from '../ui/LedgerSelectField';
import { LedgerTextField } from '../ui/LedgerTextField';

/** Modal for creating or editing a Cash Account or Credit Card with live BRL mask. */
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
  onSubmit: (data: {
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

  const kindOptions: LedgerSelectOption[] = [
    ...Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([value, label]) => ({ value, label })),
    { value: 'card', label: 'Cartão de crédito' },
  ];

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
    <ClassicModal
      p={p}
      title={editing ? `Editar ${editing.name}` : isCard ? 'Novo Cartão de Crédito' : 'Nova Conta'}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton p={p} label="Salvar" primary onClick={() => void handleSave()} />
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 8 }}>
        <LedgerTextField p={p} label="Nome *" value={name} onChange={setName} placeholder={isCard ? 'Ex.: Itaú Black' : 'Ex.: Conta Itaú'} />
        <LedgerSelectField p={p} label="Tipo" value={kind} options={kindOptions} disabled={Boolean(editing)} onChange={setKind} />
      </div>
      <LedgerCurrencyInput
        p={p}
        label={isCard ? 'Limite total (R$)' : 'Saldo inicial (R$)'}
        cents={amountCents}
        onChangeCents={setAmountCents}
        onEnter={() => void handleSave()}
      />
      {isCard && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <LedgerTextField p={p} label="Dia fechamento" value={closingDay} onChange={setClosingDay} mono digitsOnly maxLength={2} />
            <LedgerTextField p={p} label="Dia vencimento" value={dueDay} onChange={setDueDay} mono digitsOnly maxLength={2} />
            <LedgerTextField p={p} label="Final (4 díg.)" value={lastFour} onChange={setLastFour} placeholder="1234" mono digitsOnly maxLength={4} />
          </div>
          <LedgerSelectField
            p={p}
            label="Bandeira"
            value={cardBrand}
            options={Object.entries(CARD_BRAND_OPTIONS).map(([value, label]) => ({ value, label }))}
            onChange={(v) => setCardBrand(v as CardBrand)}
          />
        </>
      )}
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

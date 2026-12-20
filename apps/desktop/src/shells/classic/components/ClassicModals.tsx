import { useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  FINANCE_CATEGORIES,
  accountKindLabel,
  parseBRLToCents,
  toIsoDate,
  type FinanceAccount,
  type RecurrenceMode,
  type TransactionType,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  ClassicModal,
  LedgerButton,
  LedgerSelectField,
  LedgerTextField,
  type LedgerSelectOption,
} from '../ui/ClassicPrimitives';

/** Modal for creating expenses, incomes, or transfers with grouped Account/Card select. */
export function ClassicTransactionModal({
  p,
  accounts,
  initialType = 'expense',
  initialDate,
  onClose,
  onSubmit,
}: {
  p: ClassicPalette;
  accounts: FinanceAccount[];
  initialType?: TransactionType;
  initialDate?: string;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    category: string;
    amountCents: number;
    date: string;
    type: TransactionType;
    accountId: string;
    targetAccountId?: string;
    mode: RecurrenceMode;
    installmentCount: number;
  }) => Promise<void>;
}) {
  const cash = accounts.filter((a) => a.kind !== 'card');
  const cards = accounts.filter((a) => a.kind === 'card');
  const [type, setType] = useState<TransactionType>(initialType);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(FINANCE_CATEGORIES[0]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [targetId, setTargetId] = useState(cash[1]?.id ?? '');
  const [date, setDate] = useState(initialDate ?? toIsoDate(new Date()));
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installments, setInstallments] = useState('2');
  const [error, setError] = useState<string | null>(null);

  const accountOptions: LedgerSelectOption[] =
    type === 'transfer'
      ? cash.map((a) => ({ value: a.id, label: a.name, badge: accountKindLabel(a.kind) }))
      : [
          ...cash.map((a) => ({
            value: a.id,
            label: a.name,
            group: 'Contas',
            badge: accountKindLabel(a.kind),
          })),
          ...cards.map((c) => ({
            value: c.id,
            label: c.name,
            group: 'Cartões de crédito',
            badge: c.lastFourDigits ? `Cartão ••${c.lastFourDigits}` : 'Cartão',
            badgeHighlight: true,
          })),
        ];

  const handleSave = async () => {
    const cents = parseBRLToCents(amount);
    if (!name.trim()) return setError('Informe a descrição do lançamento.');
    if (!cents || cents <= 0) return setError('Informe um valor maior que zero.');
    if (!accountId) return setError('Cadastre e selecione uma conta ou cartão.');
    try {
      await onSubmit({
        name: name.trim(),
        category,
        amountCents: cents,
        date,
        type,
        accountId,
        targetAccountId: type === 'transfer' ? targetId : undefined,
        mode,
        installmentCount: Math.max(2, Number(installments) || 2),
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ClassicModal
      p={p}
      title="Novo Lançamento"
      maxWidth={540}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton p={p} label="Salvar lançamento" primary onClick={() => void handleSave()} />
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
        {(
          [
            ['expense', 'Despesa (-)'],
            ['income', 'Receita (+)'],
            ['transfer', 'Transferência (⇄)'],
          ] as const
        ).map(([id, lbl]) => (
          <LedgerButton key={id} p={p} label={lbl} primary={type === id} onClick={() => setType(id)} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
        <LedgerTextField p={p} label="Descrição *" value={name} onChange={setName} placeholder="Ex.: Supermercado" />
        <LedgerTextField p={p} label="Valor (R$) *" value={amount} onChange={setAmount} placeholder="0,00" mono />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <LedgerSelectField
          p={p}
          label={type === 'transfer' ? 'Conta de origem *' : 'Conta / Cartão *'}
          value={accountId}
          options={accountOptions}
          onChange={setAccountId}
        />
        {type === 'transfer' ? (
          <LedgerSelectField
            p={p}
            label="Conta de destino *"
            value={targetId}
            options={cash
              .filter((a) => a.id !== accountId)
              .map((a) => ({ value: a.id, label: a.name, badge: accountKindLabel(a.kind) }))}
            onChange={setTargetId}
          />
        ) : (
          <LedgerSelectField
            p={p}
            label="Categoria"
            value={category}
            options={FINANCE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            onChange={setCategory}
          />
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <LedgerTextField p={p} label="Data" type="date" value={date} onChange={setDate} mono />
        <LedgerSelectField
          p={p}
          label="Repetição"
          value={mode}
          options={[
            { value: 'single', label: 'Única' },
            { value: 'recurring', label: 'Fixa mensal' },
            { value: 'installment', label: 'Parcelada' },
          ]}
          onChange={(v) => setMode(v as RecurrenceMode)}
        />
        {mode === 'installment' && (
          <LedgerTextField p={p} label="Parcelas" value={installments} onChange={setInstallments} mono />
        )}
      </div>
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

/** Modal for creating a Cash Account or Credit Card. */
export function ClassicAccountModal({
  p,
  initialKind = 'account',
  onClose,
  onSubmit,
}: {
  p: ClassicPalette;
  initialKind?: string;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    kind: string;
    openingBalanceCents: number;
    creditLimitCents: number;
    closingDay: number;
    dueDay: number;
    lastFourDigits: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState(initialKind);
  const [amount, setAmount] = useState('');
  const [closingDay, setClosingDay] = useState('4');
  const [dueDay, setDueDay] = useState('10');
  const [lastFour, setLastFour] = useState('');
  const [error, setError] = useState<string | null>(null);
  const isCard = kind === 'card';

  const kindOptions: LedgerSelectOption[] = [
    ...Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([value, label]) => ({ value, label })),
    { value: 'card', label: 'Cartão de crédito' },
  ];

  const handleSave = async () => {
    if (!name.trim()) return setError('Informe o nome da conta ou cartão.');
    const cents = parseBRLToCents(amount) ?? 0;
    await onSubmit({
      name: name.trim(),
      kind,
      openingBalanceCents: isCard ? 0 : cents,
      creditLimitCents: isCard ? Math.max(0, cents) : 0,
      closingDay: Number(closingDay) || 1,
      dueDay: Number(dueDay) || 10,
      lastFourDigits: lastFour,
    });
    onClose();
  };

  return (
    <ClassicModal
      p={p}
      title={isCard ? 'Novo Cartão de Crédito' : 'Nova Conta'}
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
        <LedgerSelectField p={p} label="Tipo" value={kind} options={kindOptions} onChange={setKind} />
      </div>
      <LedgerTextField
        p={p}
        label={isCard ? 'Limite total (R$)' : 'Saldo inicial (R$)'}
        value={amount}
        onChange={setAmount}
        placeholder="0,00"
        mono
      />
      {isCard && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <LedgerTextField p={p} label="Dia fechamento" value={closingDay} onChange={setClosingDay} mono />
          <LedgerTextField p={p} label="Dia vencimento" value={dueDay} onChange={setDueDay} mono />
          <LedgerTextField p={p} label="Final (4 díg.)" value={lastFour} onChange={setLastFour} placeholder="1234" mono />
        </div>
      )}
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

/** Modal for creating a monthly category budget ceiling. */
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
  const [limit, setLimit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const cents = parseBRLToCents(limit);
    if (!cents || cents <= 0) return setError('Informe um limite mensal maior que zero.');
    await onSubmit(category, cents);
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
      <LedgerTextField p={p} label="Limite mensal (R$)" value={limit} onChange={setLimit} placeholder="0,00" mono onEnter={() => void handleSave()} />
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

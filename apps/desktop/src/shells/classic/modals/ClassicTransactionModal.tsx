import { useState } from 'react';
import {
  FINANCE_CATEGORIES,
  accountKindLabel,
  toIsoDate,
  type EditScope,
  type FinanceAccount,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerCurrencyInput } from '../ui/LedgerCurrencyInput';
import { LedgerDateField } from '../ui/LedgerDateField';
import { LedgerSelectField, type LedgerSelectOption } from '../ui/LedgerSelectField';
import { LedgerTextField } from '../ui/LedgerTextField';

/** Modal for creating or editing a transaction with live BRL currency mask & Account/Card grouping. */
export function ClassicTransactionModal({
  p,
  accounts,
  editing,
  initialType = 'expense',
  initialAccountId,
  initialDate,
  onClose,
  onCreate,
  onUpdate,
}: {
  p: ClassicPalette;
  accounts: FinanceAccount[];
  editing?: FinanceTransaction | null;
  initialType?: TransactionType;
  initialAccountId?: string;
  initialDate?: string;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    category: string;
    amountCents: number;
    date: string;
    type: TransactionType;
    accountId: string;
    targetAccountId?: string;
    status: TransactionStatus;
    mode: RecurrenceMode;
    installmentCount: number;
    notes: string;
  }) => Promise<void>;
  onUpdate?: (
    target: FinanceTransaction,
    patch: {
      name: string;
      category: string;
      amountCents: number;
      date: string;
      accountId: string;
      status: TransactionStatus;
      notes: string;
    },
    scope: EditScope,
  ) => Promise<void>;
}) {
  const cash = accounts.filter((a) => a.kind !== 'card');
  const cards = accounts.filter((a) => a.kind === 'card');

  const [type, setType] = useState<TransactionType>(editing?.type ?? initialType);
  const [name, setName] = useState(editing?.name ?? '');
  const [amountCents, setAmountCents] = useState(editing?.amountCents ?? 0);
  const [category, setCategory] = useState<string>(editing?.category ?? FINANCE_CATEGORIES[0]);
  const [accountId, setAccountId] = useState(editing?.accountId ?? initialAccountId ?? accounts[0]?.id ?? '');
  const [targetId, setTargetId] = useState(editing?.targetAccountId ?? cash[1]?.id ?? '');
  const [date, setDate] = useState(editing?.date ?? initialDate ?? toIsoDate(new Date()));
  const [status, setStatus] = useState<TransactionStatus>(editing?.status ?? 'paid');
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installments, setInstallments] = useState('2');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [scope, setScope] = useState<EditScope>('onlyThis');
  const [error, setError] = useState<string | null>(null);

  const isSeries = Boolean(editing && (editing.seriesId || editing.installmentCount > 1));

  const switchType = (next: TransactionType) => {
    setType(next);
    setError(null);
    if (next === 'transfer') {
      const originIsCash = cash.some((a) => a.id === accountId);
      const nextOrigin = originIsCash ? accountId : (cash[0]?.id ?? '');
      setAccountId(nextOrigin);
      setTargetId(cash.find((a) => a.id !== nextOrigin)?.id ?? '');
    } else if (!accountId && accounts[0]) {
      setAccountId(accounts[0].id);
    }
  };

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
    if (!name.trim()) return setError('Informe a descrição do lançamento.');
    if (amountCents <= 0) return setError('Informe um valor maior que zero.');
    if (type === 'transfer') {
      if (cash.length < 2) return setError('Cadastre pelo menos 2 contas bancárias/carteira para transferir.');
      if (!accountId || !targetId || accountId === targetId) {
        return setError('Selecione contas de origem e destino diferentes.');
      }
    } else if (!accountId) {
      return setError('Cadastre e selecione uma conta ou cartão.');
    }
    try {
      if (editing && onUpdate) {
        await onUpdate(
          editing,
          { name: name.trim(), category, amountCents, date, accountId, status, notes },
          scope,
        );
      } else {
        await onCreate({
          name: name.trim(),
          category,
          amountCents,
          date,
          type,
          accountId,
          targetAccountId: type === 'transfer' ? targetId : undefined,
          status,
          mode,
          installmentCount: Math.max(2, Number(installments) || 2),
          notes,
        });
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ClassicModal
      p={p}
      title={editing ? 'Editar Lançamento' : 'Novo Lançamento'}
      maxWidth={560}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton p={p} label="Salvar lançamento" primary onClick={() => void handleSave()} />
        </>
      }
    >
      {!editing && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
          {([['expense', 'Despesa (-)'], ['income', 'Receita (+)'], ['transfer', 'Transferência (⇄)']] as const).map(([id, lbl]) => (
            <LedgerButton key={id} p={p} label={lbl} primary={type === id} onClick={() => switchType(id)} />
          ))}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
        <LedgerTextField p={p} label="Descrição *" value={name} onChange={setName} placeholder="Ex.: Supermercado" />
        <LedgerCurrencyInput p={p} label="Valor (R$) *" cents={amountCents} onChangeCents={setAmountCents} onEnter={() => void handleSave()} />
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
        <LedgerDateField p={p} label="Data" value={date} onChange={setDate} />
        <LedgerSelectField
          p={p}
          label="Situação"
          value={status}
          options={[
            { value: 'paid', label: 'Pago / Recebido' },
            { value: 'pending', label: 'Pendente' },
            { value: 'planned', label: 'Previsto' },
          ]}
          onChange={(v) => setStatus(v as TransactionStatus)}
        />
        {!editing ? (
          <LedgerSelectField
            p={p}
            label="Repetição"
            value={mode}
            options={[
              { value: 'single', label: 'Única' },
              { value: 'recurring', label: 'Fixa mensal (contínua)' },
              { value: 'installment', label: 'Parcelada' },
            ]}
            onChange={(v) => setMode(v as RecurrenceMode)}
          />
        ) : isSeries ? (
          <LedgerSelectField
            p={p}
            label="Aplicar alteração"
            value={scope}
            options={[
              { value: 'onlyThis', label: 'Somente esta' },
              { value: 'thisAndFuture', label: 'Esta e as próximas' },
            ]}
            onChange={(v) => setScope(v as EditScope)}
          />
        ) : (
          <div />
        )}
      </div>
      {!editing && mode === 'installment' && (
        <LedgerTextField p={p} label="Número de parcelas (2 a 60)" value={installments} onChange={setInstallments} mono digitsOnly maxLength={2} />
      )}
      <LedgerTextField p={p} label="Observações (opcional)" value={notes} onChange={setNotes} placeholder="Detalhes adicionais..." />
      {error && <span style={{ fontSize: 11.5, color: p.red }}>{error}</span>}
    </ClassicModal>
  );
}

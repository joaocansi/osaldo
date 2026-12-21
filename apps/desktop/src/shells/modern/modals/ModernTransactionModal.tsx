import { useState } from 'react';
import {
  FINANCE_CATEGORIES,
  toIsoDate,
  type EditScope,
  type FinanceAccount,
  type FinanceTransaction,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalFrame, modernFieldStyle } from '../ui/ModernModalFrame';

/** Full Modern Create/Edit Transaction Modal with live BRL mask, category icon chips & recurrence scope. */
export function ModernTransactionModal({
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
  p: ModernPalette;
  accounts: FinanceAccount[];
  editing?: FinanceTransaction | null;
  initialType?: TransactionType;
  initialAccountId?: string;
  initialDate?: string;
  onClose: () => void;
  onCreate: (d: {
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
  const [err, setErr] = useState<string | null>(null);

  const isSeries = Boolean(editing && (editing.seriesId || editing.installmentCount > 1));
  const field = modernFieldStyle(p);

  const save = async () => {
    if (!name.trim()) return setErr('Informe uma descrição.');
    if (amountCents <= 0) return setErr('Informe um valor maior que zero.');
    if (!accountId) return setErr('Cadastre e selecione uma conta ou cartão.');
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
      setErr(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ModernModalFrame p={p} title={editing ? 'Editar lançamento' : 'Novo lançamento'} maxWidth={560} onClose={onClose}>
      {!editing && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          {([['expense', 'Despesa'], ['income', 'Receita'], ['transfer', 'Transferência']] as const).map(([id, lbl]) => (
            <ModernButton key={id} p={p} label={lbl} compact primary={type === id} onClick={() => setType(id)} />
          ))}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 10, alignItems: 'end' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Descrição</span>
          <input style={field} placeholder="Ex.: Supermercado" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <ModernCurrencyInput p={p} label="Valor" cents={amountCents} onChangeCents={setAmountCents} onEnter={() => void save()} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: type === 'transfer' ? '1fr 1fr' : '1fr', gap: 10 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>
            {type === 'transfer' ? 'Conta de origem' : 'Conta ou Cartão'}
          </span>
          <select style={field} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <optgroup label="Contas">
              {cash.map((a) => <option key={a.id} value={a.id}>{a.name} (Conta)</option>)}
            </optgroup>
            {type !== 'transfer' && cards.length > 0 && (
              <optgroup label="Cartões de crédito">
                {cards.map((c) => <option key={c.id} value={c.id}>{c.name} (Cartão{c.lastFourDigits ? ` ••${c.lastFourDigits}` : ''})</option>)}
              </optgroup>
            )}
          </select>
        </label>
        {type === 'transfer' && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Conta de destino</span>
            <select style={field} value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              {cash.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
        )}
      </div>

      {type !== 'transfer' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {FINANCE_CATEGORIES.map((cat) => {
            const act = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: act ? p.primary : p.surfaceAlt,
                  color: act ? p.onPrimary : p.ink,
                  border: `1px solid ${act ? p.primary : p.border}`,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <CategoryIcon category={cat} size={13} color={act ? p.onPrimary : p.muted} />
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Data</span>
          <input type="date" style={field} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Situação</span>
          <select style={field} value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
            <option value="paid">Pago / Recebido</option>
            <option value="pending">Pendente</option>
            <option value="planned">Previsto</option>
          </select>
        </label>
        {!editing ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Repetição</span>
            <select style={field} value={mode} onChange={(e) => setMode(e.target.value as RecurrenceMode)}>
              <option value="single">Única</option>
              <option value="recurring">Fixa mensal (contínua)</option>
              <option value="installment">Parcelada</option>
            </select>
          </label>
        ) : isSeries ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Aplicar alteração</span>
            <select style={field} value={scope} onChange={(e) => setScope(e.target.value as EditScope)}>
              <option value="onlyThis">Somente esta</option>
              <option value="thisAndFuture">Esta e as próximas</option>
            </select>
          </label>
        ) : (
          <div />
        )}
      </div>

      {!editing && mode === 'installment' && (
        <input
          style={field}
          inputMode="numeric"
          maxLength={2}
          placeholder="Número de parcelas (2 a 60)"
          value={installments}
          onChange={(e) => setInstallments(e.target.value.replace(/\D/g, ''))}
        />
      )}
      <input style={field} placeholder="Observações (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar lançamento" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

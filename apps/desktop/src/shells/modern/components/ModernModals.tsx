import { useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  FINANCE_CATEGORIES,
  parseBRLToCents,
  toIsoDate,
  type FinanceAccount,
  type TransactionType,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernPrimitives';

/** Modern rounded modal shell (strictly isolated from Classic shell). */
function ModernModalFrame({
  p,
  title,
  onClose,
  children,
}: {
  p: ModernPalette;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 460, background: p.surface, border: `1px solid ${p.border}`, borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 16, color: p.ink }}>{title}</strong>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', fontSize: 16 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputStyle = (p: ModernPalette) => ({
  height: 40,
  padding: '0 12px',
  borderRadius: 10,
  background: p.surfaceAlt,
  color: p.ink,
  border: `1px solid ${p.border}`,
  fontSize: 13.5,
  width: '100%',
  boxSizing: 'border-box' as const,
});

export function ModernTransactionModal({
  p,
  accounts,
  initialType = 'expense',
  initialDate,
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  accounts: FinanceAccount[];
  initialType?: TransactionType;
  initialDate?: string;
  onClose: () => void;
  onSubmit: (d: { name: string; category: string; amountCents: number; date: string; type: TransactionType; accountId: string }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(FINANCE_CATEGORIES[0]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [date, setDate] = useState(initialDate ?? toIsoDate(new Date()));
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    const cents = parseBRLToCents(amount);
    if (!name.trim() || !cents || cents <= 0 || !accountId) {
      return setErr('Preencha descrição, valor e conta/cartão.');
    }
    await onSubmit({ name: name.trim(), category, amountCents: cents, date, type: initialType, accountId });
    onClose();
  };

  return (
    <ModernModalFrame p={p} title="Novo lançamento" onClose={onClose}>
      <input style={inputStyle(p)} placeholder="Descrição" value={name} onChange={(e) => setName(e.target.value)} />
      <input style={inputStyle(p)} placeholder="Valor (ex.: 120,00)" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <select style={inputStyle(p)} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} ({a.kind === 'card' ? `Cartão${a.lastFourDigits ? ` ••${a.lastFourDigits}` : ''}` : 'Conta'})
          </option>
        ))}
      </select>
      <select style={inputStyle(p)} value={category} onChange={(e) => setCategory(e.target.value)}>
        {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="date" style={inputStyle(p)} value={date} onChange={(e) => setDate(e.target.value)} />
      {err && <span style={{ color: p.red, fontSize: 12 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

export function ModernAccountModal({
  p,
  initialKind = 'account',
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  initialKind?: string;
  onClose: () => void;
  onSubmit: (d: { name: string; kind: string; openingBalanceCents: number; creditLimitCents: number; lastFourDigits: string }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState(initialKind);
  const [val, setVal] = useState('');
  const [last4, setLast4] = useState('');
  const isCard = kind === 'card';

  const save = async () => {
    if (!name.trim()) return;
    const cents = parseBRLToCents(val) ?? 0;
    await onSubmit({ name: name.trim(), kind, openingBalanceCents: isCard ? 0 : cents, creditLimitCents: isCard ? Math.max(0, cents) : 0, lastFourDigits: last4 });
    onClose();
  };

  return (
    <ModernModalFrame p={p} title={isCard ? 'Novo cartão de crédito' : 'Nova conta'} onClose={onClose}>
      <input style={inputStyle(p)} placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
      <select style={inputStyle(p)} value={kind} onChange={(e) => setKind(e.target.value)}>
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        <option value="card">Cartão de crédito</option>
      </select>
      <input style={inputStyle(p)} placeholder={isCard ? 'Limite total (R$)' : 'Saldo inicial (R$)'} value={val} onChange={(e) => setVal(e.target.value)} />
      {isCard && <input style={inputStyle(p)} placeholder="Últimos 4 dígitos" value={last4} onChange={(e) => setLast4(e.target.value)} />}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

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
  const [val, setVal] = useState('');

  const save = async () => {
    const cents = parseBRLToCents(val);
    if (!cents || cents <= 0) return;
    await onSubmit(cat, cents);
    onClose();
  };

  return (
    <ModernModalFrame p={p} title="Nova meta mensal" onClose={onClose}>
      <select style={inputStyle(p)} value={cat} onChange={(e) => setCat(e.target.value)}>
        {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input style={inputStyle(p)} placeholder="Limite mensal (R$)" value={val} onChange={(e) => setVal(e.target.value)} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

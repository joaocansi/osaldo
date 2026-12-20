import { useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import {
  CARD_BRAND_OPTIONS,
  CASH_ACCOUNT_KIND_OPTIONS,
  FINANCE_CATEGORIES,
  formatBRL,
  parseBRLToCents,
  toIsoDate,
  type CardBrand,
  type CardInvoiceSummary,
  type FinanceAccount,
  type RecurrenceMode,
  type TransactionStatus,
  type TransactionType,
} from '@saldo/core';
import { CARD_VISUAL_THEMES, type ModernPalette } from '@saldo/design-tokens';
import { CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernPrimitives';

function ModalShell({
  p,
  title,
  onClose,
  maxWidth = 520,
  children,
}: {
  p: ModernPalette;
  title: string;
  onClose: () => void;
  maxWidth?: number;
  children: ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth, maxHeight: '90vh', overflowY: 'auto', background: p.surface, border: `1px solid ${p.border}`, borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 24px 64px rgba(0,0,0,0.45)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 17, fontWeight: 800, color: p.ink }}>{title}</strong>
          <button type="button" onClick={onClose} style={{ width: 32, height: 32, borderRadius: 10, background: p.surfaceAlt, border: 'none', color: p.muted, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const fieldStyle = (p: ModernPalette) => ({
  height: 40,
  padding: '0 12px',
  borderRadius: 11,
  background: p.surfaceAlt,
  color: p.ink,
  border: `1px solid ${p.border}`,
  fontSize: 13.5,
  width: '100%',
  boxSizing: 'border-box' as const,
});

/** Full Modern Transaction Modal with category icon chips, grouped Account/Card, recurrence & installments. */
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
  onSubmit: (d: {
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
  const [status, setStatus] = useState<TransactionStatus>('paid');
  const [mode, setMode] = useState<RecurrenceMode>('single');
  const [installments, setInstallments] = useState('2');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    const cents = parseBRLToCents(amount);
    if (!name.trim()) return setErr('Informe uma descrição.');
    if (!cents || cents <= 0) return setErr('Informe um valor maior que zero.');
    if (!accountId) return setErr('Cadastre e selecione uma conta ou cartão.');
    try {
      await onSubmit({
        name: name.trim(),
        category,
        amountCents: cents,
        date,
        type,
        accountId,
        targetAccountId: type === 'transfer' ? targetId : undefined,
        status,
        mode,
        installmentCount: Math.max(2, Number(installments) || 2),
        notes,
      });
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <ModalShell p={p} title="Novo lançamento" maxWidth={560} onClose={onClose}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {([['expense', 'Despesa'], ['income', 'Receita'], ['transfer', 'Transferência']] as const).map(([id, lbl]) => (
          <ModernButton key={id} p={p} label={lbl} compact primary={type === id} onClick={() => setType(id)} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
        <input style={fieldStyle(p)} placeholder="Descrição (ex.: Supermercado)" value={name} onChange={(e) => setName(e.target.value)} />
        <input style={fieldStyle(p)} placeholder="Valor (R$ 0,00)" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: type === 'transfer' ? '1fr 1fr' : '1fr', gap: 10 }}>
        <select style={fieldStyle(p)} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <optgroup label="Contas">
            {cash.map((a) => <option key={a.id} value={a.id}>{a.name} (Conta)</option>)}
          </optgroup>
          {type !== 'transfer' && cards.length > 0 && (
            <optgroup label="Cartões de crédito">
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name} (Cartão{c.lastFourDigits ? ` ••${c.lastFourDigits}` : ''})</option>)}
            </optgroup>
          )}
        </select>
        {type === 'transfer' && (
          <select style={fieldStyle(p)} value={targetId} onChange={(e) => setTargetId(e.target.value)}>
            {cash.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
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
        <input type="date" style={fieldStyle(p)} value={date} onChange={(e) => setDate(e.target.value)} />
        <select style={fieldStyle(p)} value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
          <option value="paid">Pago / Recebido</option>
          <option value="pending">Pendente</option>
          <option value="planned">Previsto</option>
        </select>
        <select style={fieldStyle(p)} value={mode} onChange={(e) => setMode(e.target.value as RecurrenceMode)}>
          <option value="single">Única</option>
          <option value="recurring">Fixa mensal</option>
          <option value="installment">Parcelada</option>
        </select>
      </div>
      {mode === 'installment' && (
        <input style={fieldStyle(p)} placeholder="Número de parcelas (2 a 60)" value={installments} onChange={(e) => setInstallments(e.target.value)} />
      )}
      <input style={fieldStyle(p)} placeholder="Observações (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar lançamento" primary onClick={() => void save()} />
      </div>
    </ModalShell>
  );
}

/** Full Modern Account & Credit Card Modal with bank visual swatches, brand & cycle. */
export function ModernAccountModal({
  p,
  editing,
  initialKind = 'account',
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  editing?: FinanceAccount | null;
  initialKind?: string;
  onClose: () => void;
  onSubmit: (d: {
    id?: string;
    name: string;
    kind: string;
    openingBalanceCents: number;
    creditLimitCents: number;
    closingDay: number;
    dueDay: number;
    cardBrand?: CardBrand;
    lastFourDigits?: string;
    cardStyle?: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [kind, setKind] = useState(editing?.kind ?? initialKind);
  const [val, setVal] = useState(
    editing
      ? (((editing.kind === 'card' ? editing.creditLimitCents : editing.openingBalanceCents) / 100).toFixed(2).replace('.', ','))
      : '',
  );
  const [closingDay, setClosingDay] = useState(String(editing?.closingDay ?? 4));
  const [dueDay, setDueDay] = useState(String(editing?.dueDay ?? 10));
  const [cardBrand, setCardBrand] = useState<CardBrand>(editing?.cardBrand ?? 'mastercard');
  const [last4, setLast4] = useState(editing?.lastFourDigits ?? '');
  const [cardStyle, setCardStyle] = useState(editing?.cardStyle ?? '');
  const isCard = kind === 'card';

  const save = async () => {
    if (!name.trim()) return;
    const cents = parseBRLToCents(val) ?? 0;
    await onSubmit({
      id: editing?.id,
      name: name.trim(),
      kind,
      openingBalanceCents: isCard ? 0 : cents,
      creditLimitCents: isCard ? Math.max(0, cents) : 0,
      closingDay: Number(closingDay) || 1,
      dueDay: Number(dueDay) || 10,
      cardBrand: isCard ? cardBrand : undefined,
      lastFourDigits: isCard ? last4 : undefined,
      cardStyle: isCard && cardStyle ? cardStyle : undefined,
    });
    onClose();
  };

  return (
    <ModalShell p={p} title={editing ? `Editar ${editing.name}` : isCard ? 'Novo cartão de crédito' : 'Nova conta'} onClose={onClose}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
        <input style={fieldStyle(p)} placeholder="Nome (ex.: Itaú Black)" value={name} onChange={(e) => setName(e.target.value)} />
        <select disabled={Boolean(editing)} style={fieldStyle(p)} value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <option value="card">Cartão de crédito</option>
        </select>
      </div>
      <input style={fieldStyle(p)} placeholder={isCard ? 'Limite total (R$)' : 'Saldo inicial (R$)'} value={val} onChange={(e) => setVal(e.target.value)} />
      {isCard && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input style={fieldStyle(p)} placeholder="Fecha dia" value={closingDay} onChange={(e) => setClosingDay(e.target.value)} />
            <input style={fieldStyle(p)} placeholder="Vence dia" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
            <input style={fieldStyle(p)} placeholder="Final 4 díg." value={last4} onChange={(e) => setLast4(e.target.value)} />
          </div>
          <select style={fieldStyle(p)} value={cardBrand} onChange={(e) => setCardBrand(e.target.value as CardBrand)}>
            {Object.entries(CARD_BRAND_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: p.muted, marginBottom: 6 }}>Visual do cartão (banco / Black)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CARD_VISUAL_THEMES.slice(0, 12).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  onClick={() => setCardStyle(t.id)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 99,
                    background: `linear-gradient(135deg, ${t.gradient[0]}, ${t.gradient[2]})`,
                    border: cardStyle === t.id ? `2.5px solid ${p.blue}` : `1px solid ${p.border}`,
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar" primary onClick={() => void save()} />
      </div>
    </ModalShell>
  );
}

/** Credit Card Invoice Payment Modal with negative-balance confirmation guard. */
export function ModernInvoicePaymentModal({
  p,
  summary,
  cashAccounts,
  onClose,
  onSubmit,
}: {
  p: ModernPalette;
  summary: CardInvoiceSummary;
  cashAccounts: FinanceAccount[];
  onClose: () => void;
  onSubmit: (d: { sourceAccountId: string; amountCents: number; paymentDate: string; negativeConfirmed: boolean }) => Promise<void>;
}) {
  const [sourceId, setSourceId] = useState(cashAccounts[0]?.id ?? '');
  const [amount, setAmount] = useState((summary.remainingCents / 100).toFixed(2).replace('.', ','));
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const run = async (confirmed: boolean) => {
    const cents = parseBRLToCents(amount);
    if (!sourceId || !cents || cents <= 0) return setErr('Selecione a conta de origem e o valor.');
    try {
      await onSubmit({ sourceAccountId: sourceId, amountCents: cents, paymentDate: date, negativeConfirmed: confirmed });
      onClose();
    } catch (e) {
      if (e instanceof Error && e.message === 'NEGATIVE_BALANCE_CONFIRMATION_REQUIRED') {
        setNeedsConfirm(true);
      } else {
        setErr(e instanceof Error ? e.message : 'Erro ao registrar pagamento.');
      }
    }
  };

  return (
    <ModalShell p={p} title={`Pagar fatura · ${summary.card.name}`} maxWidth={460} onClose={onClose}>
      <div style={{ padding: 12, borderRadius: 12, background: p.surfaceAlt, display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
        <span style={{ color: p.muted }}>Em aberto na fatura</span>
        <strong style={{ color: p.red, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(summary.remainingCents)}</strong>
      </div>
      <select style={fieldStyle(p)} value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
        {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <input style={fieldStyle(p)} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Valor (R$)" />
        <input type="date" style={fieldStyle(p)} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      {needsConfirm && (
        <div style={{ padding: 12, borderRadius: 12, background: `${p.amber}1C`, color: p.amber, fontSize: 12.5, fontWeight: 600 }}>
          A conta de origem ficará com saldo negativo após este pagamento. Clique em &quot;Confirmar mesmo assim&quot; para prosseguir.
        </div>
      )}
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton
          p={p}
          label={needsConfirm ? 'Confirmar mesmo assim' : 'Registrar pagamento'}
          primary
          onClick={() => void run(needsConfirm)}
        />
      </div>
    </ModalShell>
  );
}

/** Monthly Category Budget Modal. */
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
    <ModalShell p={p} title="Nova meta mensal" maxWidth={420} onClose={onClose}>
      <select style={fieldStyle(p)} value={cat} onChange={(e) => setCat(e.target.value)}>
        {FINANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input style={fieldStyle(p)} placeholder="Limite mensal (R$ 0,00)" value={val} onChange={(e) => setVal(e.target.value)} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar meta" primary onClick={() => void save()} />
      </div>
    </ModalShell>
  );
}

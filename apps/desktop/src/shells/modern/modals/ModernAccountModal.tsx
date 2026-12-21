import { useState } from 'react';
import {
  CARD_BRAND_OPTIONS,
  CASH_ACCOUNT_KIND_OPTIONS,
  type CardBrand,
  type FinanceAccount,
} from '@saldo/core';
import { CARD_VISUAL_THEMES, type ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernCurrencyInput } from '../ui/ModernCurrencyInput';
import { ModernModalFrame, modernFieldStyle } from '../ui/ModernModalFrame';

/** Full Modern Account & Credit Card Modal with live BRL mask, digits-only cycle/last4 & 16 bank themes. */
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
  const [amountCents, setAmountCents] = useState(
    editing ? (editing.kind === 'card' ? editing.creditLimitCents : Math.abs(editing.openingBalanceCents)) : 0,
  );
  const [closingDay, setClosingDay] = useState(String(editing?.closingDay ?? 4));
  const [dueDay, setDueDay] = useState(String(editing?.dueDay ?? 10));
  const [cardBrand, setCardBrand] = useState<CardBrand>(editing?.cardBrand ?? 'mastercard');
  const [last4, setLast4] = useState(editing?.lastFourDigits ?? '');
  const [cardStyle, setCardStyle] = useState(editing?.cardStyle ?? '');
  const [err, setErr] = useState<string | null>(null);
  const isCard = kind === 'card';
  const field = modernFieldStyle(p);

  const save = async () => {
    if (!name.trim()) return setErr('Informe o nome da conta ou cartão.');
    await onSubmit({
      id: editing?.id,
      name: name.trim(),
      kind,
      openingBalanceCents: isCard ? 0 : amountCents,
      creditLimitCents: isCard ? Math.max(0, amountCents) : 0,
      closingDay: Number(closingDay) || 1,
      dueDay: Number(dueDay) || 10,
      cardBrand: isCard ? cardBrand : undefined,
      lastFourDigits: isCard ? last4 : undefined,
      cardStyle: isCard && cardStyle ? cardStyle : undefined,
    });
    onClose();
  };

  return (
    <ModernModalFrame p={p} title={editing ? `Editar ${editing.name}` : isCard ? 'Novo cartão de crédito' : 'Nova conta'} onClose={onClose}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
        <input style={field} placeholder={isCard ? 'Nome (ex.: Itaú Black)' : 'Nome (ex.: Conta Itaú)'} value={name} onChange={(e) => setName(e.target.value)} />
        <select disabled={Boolean(editing)} style={field} value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <option value="card">Cartão de crédito</option>
        </select>
      </div>
      <ModernCurrencyInput
        p={p}
        label={isCard ? 'Limite total' : 'Saldo inicial'}
        cents={amountCents}
        onChangeCents={setAmountCents}
        onEnter={() => void save()}
      />
      {isCard && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input
              style={field}
              inputMode="numeric"
              maxLength={2}
              placeholder="Fecha dia"
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value.replace(/\D/g, ''))}
            />
            <input
              style={field}
              inputMode="numeric"
              maxLength={2}
              placeholder="Vence dia"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value.replace(/\D/g, ''))}
            />
            <input
              style={field}
              inputMode="numeric"
              maxLength={4}
              placeholder="Final 4 díg."
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <select style={field} value={cardBrand} onChange={(e) => setCardBrand(e.target.value as CardBrand)}>
            {Object.entries(CARD_BRAND_OPTIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: p.muted, marginBottom: 6 }}>Visual do cartão (banco / Black)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CARD_VISUAL_THEMES.map((t) => (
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
      {err && <span style={{ color: p.red, fontSize: 12.5 }}>{err}</span>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} />
        <ModernButton p={p} label="Salvar" primary onClick={() => void save()} />
      </div>
    </ModernModalFrame>
  );
}

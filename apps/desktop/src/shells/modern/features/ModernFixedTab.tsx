import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatBRL, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { DayBadge } from '../ui/DayBadge';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';

/** Flutter-faithful Modern `Fixos & Parcelados` view. */
export function ModernFixedTab({
  p,
  onNewFixed,
  onEditTx,
  onDeleteTx,
}: {
  p: ModernPalette;
  onNewFixed: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const fixed = useFixedAndInstallments();
  const { togglePaid, accountById } = useLedgerRegister();

  const paidCents = fixed.allFixed.filter((t) => t.status === 'paid').reduce((s, t) => s + t.amountCents, 0);
  const pendingCents = fixed.totalCommittedCents - paidCents;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 24, fontWeight: 800, color: p.ink }}>Fixos & Parcelados</h1>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="Novo fixo" icon={<Plus size={16} />} primary onClick={onNewFixed} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Comprometido no mês</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: p.ink, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(fixed.totalCommittedCents)}</div>
        </ModernCard>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Já pago</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: p.green, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(paidCents)}</div>
        </ModernCard>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Falta pagar</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: p.amber, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(pendingCents)}</div>
        </ModernCard>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <ModernButton p={p} label={`Todos (${fixed.allFixed.length})`} compact primary={fixed.filterKind === 'all'} onClick={() => fixed.setFilterKind('all')} />
        <ModernButton p={p} label="Recorrentes" compact primary={fixed.filterKind === 'recurring'} onClick={() => fixed.setFilterKind('recurring')} />
        <ModernButton p={p} label="Parcelados" compact primary={fixed.filterKind === 'installment'} onClick={() => fixed.setFilterKind('installment')} />
      </div>

      <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
        {fixed.items.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: p.muted, fontSize: 13.5 }}>
            Nenhum gasto fixo ou parcelado neste mês.
          </div>
        ) : (
          fixed.items.map((tx) => {
            const paid = tx.status === 'paid';
            return (
              <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: `1px solid ${p.border}` }}>
                <DayBadge p={p} day={Number(tx.dueDate.slice(8, 10))} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: p.ink }}>{tx.name}</div>
                  <div style={{ fontSize: 12, color: p.muted }}>
                    {tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente mensal'} · {accountById.get(tx.accountId)?.name ?? 'Conta'}
                  </div>
                </div>
                <strong style={{ fontSize: 14, color: p.red, fontVariantNumeric: 'tabular-nums' }}>-{formatBRL(tx.amountCents)}</strong>
                <ModernButton p={p} label={paid ? 'Pago ✓' : 'Pagar'} compact primary={!paid} onClick={() => void togglePaid(tx)} />
                <button type="button" title="Editar" onClick={() => onEditTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                  <Pencil size={14} />
                </button>
                <button type="button" title="Excluir" onClick={() => onDeleteTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })
        )}
      </ModernCard>
    </div>
  );
}

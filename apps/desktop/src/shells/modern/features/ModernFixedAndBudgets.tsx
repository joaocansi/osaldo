import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatBRL, type FinanceTransaction } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useBudgets,
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { CategoryIcon } from '../ui/CategoryIcons';
import { DayBadge } from '../ui/DayBadge';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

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

/** Flutter-faithful Modern `Orçamentos` view. */
export function ModernBudgetsTab({ p, onNewBudget }: { p: ModernPalette; onNewBudget: () => void }) {
  const { month, setMonth } = useSaldo();
  const { statuses, deleteBudget } = useBudgets();

  const totalLimit = statuses.reduce((s, x) => s + x.budget.limitCents, 0);
  const totalSpent = statuses.reduce((s, x) => s + x.spentCents, 0);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 24, fontWeight: 800, color: p.ink }}>Orçamentos</h1>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="Nova meta" icon={<Plus size={16} />} primary onClick={onNewBudget} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Limite total planejado</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: p.ink, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(totalLimit)}</div>
        </ModernCard>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Gasto nas metas</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: p.ink, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{formatBRL(totalSpent)}</div>
        </ModernCard>
        <ModernCard p={p} style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: p.muted }}>Margem restante</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: totalLimit - totalSpent < 0 ? p.red : p.green, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
            {formatBRL(totalLimit - totalSpent)}
          </div>
        </ModernCard>
      </div>

      {statuses.length === 0 ? (
        <ModernCard p={p} style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: p.ink }}>Nenhuma meta definida</div>
          <div style={{ fontSize: 13, color: p.muted, marginTop: 4, marginBottom: 14 }}>Defina tetos mensais por categoria para receber alertas automáticos.</div>
          <ModernButton p={p} label="Criar primeira meta" primary onClick={onNewBudget} />
        </ModernCard>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {statuses.map((s) => {
            const tone = s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green;
            return (
              <ModernCard key={s.budget.id} p={p} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CategoryIcon category={s.budget.category} size={16} color={p.muted} />
                  </div>
                  <strong style={{ flex: 1, fontSize: 15, color: p.ink }}>{s.budget.category}</strong>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: `${tone}1F`, color: tone }}>
                    {s.status === 'exceeded' ? 'Estourado' : s.status === 'warning' ? 'Atenção' : 'OK'}
                  </span>
                  <button type="button" onClick={() => void deleteBudget(s.budget.id)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                  <span style={{ color: p.muted }}>Gasto <strong style={{ color: p.ink }}>{formatBRL(s.spentCents)}</strong></span>
                  <span style={{ color: p.muted }}>Limite <strong style={{ color: p.ink }}>{formatBRL(s.budget.limitCents)}</strong></span>
                </div>
                <ModernProgressBar p={p} ratio={s.usagePercent / 100} color={tone} />
                <div style={{ fontSize: 12, color: s.remainingCents < 0 ? p.red : p.green, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {s.remainingCents < 0 ? `Acima em ${formatBRL(-s.remainingCents)}` : `Restam ${formatBRL(s.remainingCents)}`} ({s.usagePercent}%)
                </div>
              </ModernCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  formatShortDate,
  type FinanceAccount,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { useCashAccounts, useLedgerRegister, useSaldo } from '@saldo/shared-hooks';
import { CategoryIcon, AccountKindIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';

/**
 * Flutter-faithful Modern `Contas` view:
 * KPI strip, icon-equipped category filter chips, full-label `Transferir` CTA,
 * rich account cards (no per-card Lançar clutter), and right-side Account Statement Inspector
 * with direct drill-down into the full individual Account Detail screen.
 */
export function ModernAccountsTab({
  p,
  onNewAccount,
  onEditAccount,
  onOpenAccount,
  onTransfer,
}: {
  p: ModernPalette;
  onNewAccount: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onOpenAccount: (acc: FinanceAccount) => void;
  onTransfer: () => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, filteredOverviews, filterKind, setFilterKind, totals, deleteAccount } = useCashAccounts();
  const { monthTransactions } = useLedgerRegister();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inspected = overviews.find((o) => o.account.id === selectedId) ?? filteredOverviews[0] ?? null;
  const inspectedMovements = inspected
    ? monthTransactions.filter(
        (t) => t.accountId === inspected.account.id || t.targetAccountId === inspected.account.id,
      )
    : [];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: p.ink }}>
          Contas
        </h1>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton
          p={p}
          label="Transferir"
          icon={<ArrowLeftRight size={15} />}
          disabled={overviews.length < 2}
          onClick={onTransfer}
        />
        <ModernButton p={p} label="Nova conta" icon={<Plus size={16} />} primary onClick={onNewAccount} />
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['Saldo atual', formatBRL(totals.balanceCents), p.ink],
          ['Entradas no mês', `+${formatBRL(totals.monthIncomeCents)}`, p.green],
          ['Saídas no mês', `-${formatBRL(totals.monthExpenseCents)}`, p.red],
          ['Projetado fim mês', formatBRL(totals.projectedCents), p.blue],
        ].map(([lbl, val, col]) => (
          <ModernCard key={lbl} p={p} style={{ padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>{lbl}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: col, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
          </ModernCard>
        ))}
      </div>

      {/* Category Filter Pills with Neutral Icons */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <ModernButton
          p={p}
          label={`Todas (${overviews.length})`}
          compact
          primary={filterKind === 'all'}
          onClick={() => setFilterKind('all')}
        />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
          <ModernButton
            key={k}
            p={p}
            label={lbl}
            icon={<AccountKindIcon kind={k} size={14} color={filterKind === k ? p.onPrimary : p.muted} />}
            compact
            primary={filterKind === k}
            onClick={() => setFilterKind(k)}
          />
        ))}
      </div>

      {/* Split: Accounts Grid + Statement Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: inspected ? '1.35fr 1fr' : '1fr', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {filteredOverviews.map((o) => {
            const isSel = inspected?.account.id === o.account.id;
            return (
              <ModernCard
                key={o.account.id}
                p={p}
                onClick={() => setSelectedId(o.account.id)}
                style={{
                  padding: 18,
                  borderColor: isSel ? p.blue : p.border,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AccountKindIcon kind={o.account.kind} size={17} color={p.muted} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: p.ink }}>{o.account.name}</div>
                    <div style={{ fontSize: 11.5, color: p.muted }}>{accountKindLabel(o.account.kind)}</div>
                  </div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: o.currentBalanceCents < 0 ? p.red : p.ink, fontVariantNumeric: 'tabular-nums' }}>
                  {formatBRL(o.currentBalanceCents)}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: p.muted, paddingTop: 8, borderTop: `1px solid ${p.border}`, fontVariantNumeric: 'tabular-nums' }}>
                  <span>Projetado: <strong style={{ color: p.blue }}>{formatBRL(o.projectedBalanceCents)}</strong></span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" title="Editar" onClick={(e) => { e.stopPropagation(); onEditAccount(o.account); }} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" title="Excluir" onClick={(e) => { e.stopPropagation(); void deleteAccount(o.account.id); }} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </ModernCard>
            );
          })}
        </div>

        {inspected && (
          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>{inspected.account.name}</div>
                <div style={{ fontSize: 12, color: p.muted }}>Extrato do mês · {inspectedMovements.length} movimentações</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <ModernButton p={p} label="Abrir detalhes" compact primary onClick={() => onOpenAccount(inspected.account)} />
                <ModernButton p={p} label="Editar" compact onClick={() => onEditAccount(inspected.account)} />
              </div>
            </div>
            {inspectedMovements.length === 0 ? (
              <div style={{ fontSize: 13, color: p.muted, padding: '16px 0' }}>Nenhuma movimentação nesta conta neste mês.</div>
            ) : (
              inspectedMovements.map((tx) => (
                <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottom: `1px solid ${p.border}` }}>
                  <CategoryIcon category={tx.category} size={15} color={p.muted} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: p.ink }}>{tx.name}</div>
                    <div style={{ fontSize: 11.5, color: p.muted }}>{formatShortDate(tx.date)} · {tx.category}</div>
                  </div>
                  <strong style={{ fontSize: 13, fontVariantNumeric: 'tabular-nums', color: tx.type === 'income' ? p.green : p.red }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </strong>
                </div>
              ))
            )}
          </ModernCard>
        )}
      </div>
    </div>
  );
}

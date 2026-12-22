import { Plus, Trash2 } from 'lucide-react';
import { formatBrl, type BudgetStatusItem, type FinanceBudget } from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface BudgetsTabProps {
  budgets: BudgetStatusItem[];
  monthKey: string;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onNewBudget: () => void;
  onEditBudget: (b: FinanceBudget) => void;
  onDeleteBudget: (id: string) => void;
}

/** Desktop Classic monthly budgets workbench with OK / ATENÇÃO / ESTOURADO alerts. */
export function BudgetsTab({
  budgets,
  monthKey,
  palette,
  onChangeMonth,
  onNewBudget,
  onEditBudget,
  onDeleteBudget,
}: BudgetsTabProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewBudget}>
            <Plus size={13} /> Nova meta mensal
          </LedgerButton>
          <span style={{ fontSize: 12, fontWeight: 700, color: palette.muted }}>
            {budgets.length} metas cadastradas
          </span>
        </div>
        <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {budgets.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: palette.muted }}>
            Nenhuma meta mensal cadastrada. Clique em &ldquo;+ Nova meta mensal&rdquo; para começar.
          </div>
        ) : (
          budgets.map((item, idx) => {
            const tone = item.status === 'exceeded' ? 'red' : item.status === 'warning' ? 'amber' : 'green';
            const color = item.status === 'exceeded' ? palette.red : item.status === 'warning' ? palette.amber : palette.green;
            const badgeLabel = item.status === 'exceeded' ? 'ESTOURADO' : item.status === 'warning' ? 'ATENÇÃO' : 'OK';
            return (
              <div
                key={item.budget.id}
                style={{
                  padding: '14px 16px',
                  background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <CategoryIcon category={item.budget.category} size={15} color={palette.muted} />
                    <strong style={{ fontSize: 13.5, color: palette.ink }}>{item.budget.category}</strong>
                    <StatusBadge label={badgeLabel} tone={tone} palette={palette} />
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color }}>
                      {formatBrl(item.spentCents)} / {formatBrl(item.budget.limitCents)} ({item.usagePercent}%)
                    </span>
                    <LedgerButton palette={palette} compact onClick={() => onEditBudget(item.budget)}>
                      Editar
                    </LedgerButton>
                    <button
                      type="button"
                      onClick={() => onDeleteBudget(item.budget.id)}
                      style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 3 }}
                      title="Excluir meta"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ height: 8, background: palette.grid, borderRadius: 2, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.min(100, Math.max(2, item.usagePercent))}%`,
                      height: '100%',
                      background: color,
                    }}
                  />
                </div>
                <div style={{ fontSize: 11.5, color: palette.muted }}>
                  {item.remainingCents >= 0
                    ? `Restante no mês: ${formatBrl(item.remainingCents)}`
                    : `Acima da meta em ${formatBrl(-item.remainingCents)}`}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

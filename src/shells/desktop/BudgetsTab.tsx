import LinearProgress from '@mui/material/LinearProgress';
import { Plus, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { formatBrl, type BudgetStatusItem, type FinanceBudget } from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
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
export const BudgetsTab = memo(function BudgetsTab({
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
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewBudget}>
            <Plus size={13} /> Nova meta mensal
          </LedgerButton>
          <ToolbarDivider palette={palette} />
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
                    <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700, color }}>
                      {formatBrl(item.spentCents)} / {formatBrl(item.budget.limitCents)} ({item.usagePercent}%)
                    </span>
                    <LedgerButton palette={palette} compact onClick={() => onEditBudget(item.budget)}>
                      Editar
                    </LedgerButton>
                    <button
                      type="button"
                      title="Excluir meta"
                      onClick={() => onDeleteBudget(item.budget.id)}
                      className="ledger-icon-btn ledger-icon-btn--danger"
                      style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, Math.max(2, item.usagePercent))}
                  sx={{
                    height: 8,
                    borderRadius: '2px',
                    bgcolor: palette.grid,
                    '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: '2px' },
                  }}
                />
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
});

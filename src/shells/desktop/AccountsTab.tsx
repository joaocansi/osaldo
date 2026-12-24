import { Plus } from 'lucide-react';
import { memo, useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBrl,
  type AccountKind,
  type CashAccountOverview,
  type FinanceAccount,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import type { ClassicPalette } from '../../theme/classicTokens';

interface AccountsTabProps {
  overviews: CashAccountOverview[];
  monthKey: string;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onNewAccount: () => void;
  onNewTransaction: () => void;
  onOpenDetail: (overview: CashAccountOverview) => void;
  onEditAccount: (acc: FinanceAccount) => void;
}

/** Desktop Classic Accounts ledger tab with vertical divider separating Actions and Filters. */
export const AccountsTab = memo(function AccountsTab({
  overviews,
  monthKey,
  palette,
  onChangeMonth,
  onNewAccount,
  onNewTransaction,
  onOpenDetail,
  onEditAccount,
}: AccountsTabProps) {
  const [kindFilter, setKindFilter] = useState<'all' | AccountKind>('all');
  const filtered =
    kindFilter === 'all' ? overviews : overviews.filter((o) => o.account.kind === kindFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewAccount}>
            <Plus size={13} /> Nova conta
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onNewTransaction}>
            <Plus size={13} /> Lançamento
          </LedgerButton>

          <ToolbarDivider palette={palette} />

          <LedgerButton
            palette={palette}
            variant={kindFilter === 'all' ? 'primary' : 'secondary'}
            compact
            onClick={() => setKindFilter('all')}
          >
            Todas ({overviews.length})
          </LedgerButton>
          {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, label]) => (
            <LedgerButton
              key={k}
              palette={palette}
              variant={kindFilter === k ? 'primary' : 'secondary'}
              compact
              onClick={() => setKindFilter(k as AccountKind)}
            >
              <MethodIcon
                kind={k as AccountKind}
                size={12}
                color={kindFilter === k ? palette.accentInk : palette.muted}
              />
              {label}
            </LedgerButton>
          ))}
        </div>
        <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, color: palette.muted }}>
              <th style={{ padding: '8px 14px', textAlign: 'left' }}>CONTA</th>
              <th style={{ padding: '8px 14px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>SALDO ATUAL</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>ENTRADAS</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>SAÍDAS</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>PROJETADO</th>
              <th style={{ padding: '8px 14px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 32, textAlign: 'center', color: palette.muted }}>
                  Nenhuma conta cadastrada nesta categoria.
                </td>
              </tr>
            ) : (
              filtered.map((ov, i) => (
                <tr
                  key={ov.account.id}
                  onClick={() => onOpenDetail(ov)}
                  className="ledger-row"
                  style={{
                    background: i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                    borderBottom: `1px solid ${palette.grid}`,
                    cursor: 'pointer',
                  }}
                >
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: palette.ink }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <MethodIcon kind={ov.account.kind} size={15} color={palette.accentFg} />
                      {ov.account.name}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', color: palette.muted }}>{accountKindLabel(ov.account.kind)}</td>
                  <td className="tabular" style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: palette.ink }}>
                    {formatBrl(ov.currentBalanceCents)}
                  </td>
                  <td className="tabular" style={{ padding: '10px 14px', textAlign: 'right', color: palette.green }}>
                    {formatBrl(ov.monthIncomeCents, true)}
                  </td>
                  <td className="tabular" style={{ padding: '10px 14px', textAlign: 'right', color: palette.red }}>
                    {formatBrl(-ov.monthExpenseCents)}
                  </td>
                  <td className="tabular" style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: palette.blue }}>
                    {formatBrl(ov.projectedBalanceCents)}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                    <span style={{ display: 'inline-flex', gap: 6 }}>
                      <LedgerButton palette={palette} compact onClick={() => onOpenDetail(ov)}>
                        Ver conta
                      </LedgerButton>
                      <LedgerButton palette={palette} compact onClick={() => onEditAccount(ov.account)}>
                        Editar
                      </LedgerButton>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
});

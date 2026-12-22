import { ArrowLeft, Plus } from 'lucide-react';
import {
  accountKindLabel,
  formatBrl,
  formatMonthLabel,
  formatShortDate,
  type CashAccountOverview,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface AccountDetailPanelProps {
  overview: CashAccountOverview;
  transactions: FinanceTransaction[];
  monthKey: string;
  palette: ClassicPalette;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onNewInAccount: (accountId: string) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
}

/** Individual cash account statement panel (`Extrato Individual`). */
export function AccountDetailPanel({
  overview,
  transactions,
  monthKey,
  palette,
  onBack,
  onEditAccount,
  onNewInAccount,
  onTogglePaid,
}: AccountDetailPanelProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <LedgerButton palette={palette} compact onClick={onBack}>
            <ArrowLeft size={13} /> Voltar
          </LedgerButton>
          <MethodIcon kind={overview.account.kind} size={16} color={palette.accentBg} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>
            {overview.account.name} · {accountKindLabel(overview.account.kind)} ({formatMonthLabel(monthKey)})
          </span>
        </div>
        <div style={{ display: 'inline-flex', gap: 8 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={() => onNewInAccount(overview.account.id)}>
            <Plus size={13} /> Lançar nesta conta
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={() => onEditAccount(overview.account)}>
            Editar conta
          </LedgerButton>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {[
          { l: 'SALDO ATUAL', v: formatBrl(overview.currentBalanceCents), c: palette.ink },
          { l: 'ENTRADAS NO MÊS', v: formatBrl(overview.monthIncomeCents, true), c: palette.green },
          { l: 'SAÍDAS NO MÊS', v: formatBrl(-overview.monthExpenseCents), c: palette.red },
          { l: 'PROJETADO FIM MÊS', v: formatBrl(overview.projectedBalanceCents), c: palette.blue },
        ].map((k, i) => (
          <div key={k.l} style={{ padding: '10px 14px', borderRight: i < 3 ? `1px solid ${palette.grid}` : 'none' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: k.c, marginTop: 2 }}>
              {k.v}
            </div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {transactions.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: palette.muted }}>
            Nenhuma movimentação registrada nesta conta em {formatMonthLabel(monthKey)}.
          </div>
        ) : (
          transactions.map((tx, idx) => {
            const isIn =
              tx.type === 'income' ||
              (tx.type === 'transfer' && tx.targetAccountId === overview.account.id);
            return (
              <div
                key={tx.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 14px',
                  background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <span className="mono" style={{ fontSize: 11.5, color: palette.muted }}>
                    {formatShortDate(tx.date)}
                  </span>
                  <StatusBadge
                    label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                    tone={tx.status === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                    onClick={() => onTogglePaid(tx)}
                  />
                  <CategoryIcon category={tx.category} size={14} color={palette.muted} />
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: palette.ink }}>{tx.name}</span>
                </div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: isIn ? palette.green : palette.red }}>
                  {formatBrl(isIn ? tx.amountCents : -tx.amountCents, isIn)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

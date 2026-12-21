import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  type FinanceAccount,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCashAccounts, useSaldo } from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/** `Contas` spreadsheet tab in Ledger Classic Desktop. */
export function ClassicAccountsTab({
  p,
  onNewAccount,
  onTransfer,
  onOpenAccount,
  onEditAccount,
}: {
  p: ClassicPalette;
  onNewAccount: () => void;
  onTransfer: () => void;
  onOpenAccount: (acc: FinanceAccount) => void;
  onEditAccount: (acc: FinanceAccount) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, filteredOverviews, filterKind, setFilterKind } = useCashAccounts();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <LedgerButton p={p} label="+ Nova conta" primary onClick={onNewAccount} />
        <LedgerButton p={p} label="⇄ Transferir" disabled={overviews.length < 2} onClick={onTransfer} />
        <LedgerButton p={p} label={`Todas (${overviews.length})`} primary={filterKind === 'all'} onClick={() => setFilterKind('all')} />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
          <LedgerButton key={k} p={p} label={lbl} primary={filterKind === k} onClick={() => setFilterKind(k)} />
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CONTA</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SALDO ATUAL</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>ENTRADAS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SAÍDAS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>PROJETADO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {filteredOverviews.map((o, i) => (
              <tr
                key={o.account.id}
                onClick={() => onOpenAccount(o.account)}
                style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}`, cursor: 'pointer' }}
              >
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>{o.account.name}</td>
                <td style={{ padding: '8px 10px', color: p.muted }}>{accountKindLabel(o.account.kind)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: o.currentBalanceCents < 0 ? p.red : p.ink }}>{formatBRL(o.currentBalanceCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.green }}>+{formatBRL(o.monthIncomeCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red }}>-{formatBRL(o.monthExpenseCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.blue, fontWeight: 600 }}>{formatBRL(o.projectedBalanceCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label="Extrato" height={24} onClick={() => onOpenAccount(o.account)} />
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditAccount(o.account)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

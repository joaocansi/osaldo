import { ArrowLeft, ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface AccountDetailPanelProps {
  overview: CashAccountOverview;
  transactions: FinanceTransaction[];
  accounts: FinanceAccount[];
  monthKey: string;
  palette: ClassicPalette;
  onBack: () => void;
  onChangeMonth: (mk: string) => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onNewInAccount: (accountId: string) => void;
  onTransferFromAccount: (accountId: string) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Dedicated Desktop Classic individual cash account statement panel (`Extrato Individual`).
 * Includes month browsing, transfers, credit card invoice payments made by this account,
 * and quick row actions.
 */
export function AccountDetailPanel({
  overview,
  transactions,
  accounts,
  monthKey,
  palette,
  onBack,
  onChangeMonth,
  onEditAccount,
  onNewInAccount,
  onTransferFromAccount,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: AccountDetailPanelProps) {
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const cardPayments = transactions.filter((t) => t.type === 'cardPayment');

  return (
    <div className="anim-view" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      <div
        style={{
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <LedgerButton palette={palette} compact onClick={onBack}>
            <ArrowLeft size={13} /> Voltar
          </LedgerButton>
          <MethodIcon kind={overview.account.kind} size={16} color={palette.accentFg} />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>
            {overview.account.name}
          </span>
          <span style={{ fontSize: 11.5, color: palette.muted }}>
            {accountKindLabel(overview.account.kind)}
          </span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
          <LedgerButton palette={palette} variant="primary" compact onClick={() => onNewInAccount(overview.account.id)}>
            <Plus size={13} /> Lançar nesta conta
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={() => onTransferFromAccount(overview.account.id)}>
            <ArrowLeftRight size={13} /> Transferir
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={() => onEditAccount(overview.account)}>
            Editar conta
          </LedgerButton>
        </div>
      </div>

      {/* Individual Account KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: `1px solid ${palette.border}` }}>
        {[
          { l: 'SALDO ATUAL', v: formatBrl(overview.currentBalanceCents), c: palette.ink },
          { l: 'ENTRADAS NO MÊS', v: formatBrl(overview.monthIncomeCents, true), c: palette.green },
          { l: 'SAÍDAS NO MÊS', v: formatBrl(-overview.monthExpenseCents), c: palette.red },
          { l: 'PROJETADO FIM MÊS', v: formatBrl(overview.projectedBalanceCents), c: palette.blue },
        ].map((k, i) => (
          <div key={k.l} style={{ padding: '10px 14px', borderRight: i < 3 ? `1px solid ${palette.grid}` : 'none' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>{k.l}</div>
            <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: k.c, marginTop: 2 }}>
              {k.v}
            </div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div
          style={{
            padding: '8px 14px',
            background: palette.head,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 10.5,
            fontWeight: 700,
            color: palette.ink,
          }}
        >
          <span>EXTRATO INDIVIDUAL · {formatMonthLabel(monthKey).toUpperCase()} ({transactions.length})</span>
          {cardPayments.length > 0 && (
            <span style={{ color: palette.muted }}>
              Inclui {cardPayments.length} {cardPayments.length === 1 ? 'pagamento de fatura' : 'pagamentos de fatura'}
            </span>
          )}
        </div>

        {transactions.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', fontSize: 13, color: palette.muted }}>
            Nenhuma movimentação registrada nesta conta em {formatMonthLabel(monthKey)}.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: palette.subHead, borderBottom: `1px solid ${palette.grid}`, fontSize: 10, color: palette.muted }}>
                <th style={{ padding: '7px 14px', textAlign: 'left', width: 92 }}>DATA</th>
                <th style={{ padding: '7px 10px', textAlign: 'left', width: 84 }}>SITUAÇÃO</th>
                <th style={{ padding: '7px 12px', textAlign: 'left' }}>DESCRIÇÃO</th>
                <th style={{ padding: '7px 12px', textAlign: 'left', width: 170 }}>NATUREZA / CATEGORIA</th>
                <th style={{ padding: '7px 14px', textAlign: 'right', width: 135 }}>VALOR</th>
                <th style={{ padding: '7px 14px', textAlign: 'right', width: 88 }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, idx) => {
                const isIn =
                  tx.type === 'income' ||
                  (tx.type === 'transfer' && tx.targetAccountId === overview.account.id);
                const otherAccId =
                  tx.accountId === overview.account.id ? tx.targetAccountId : tx.accountId;
                const otherAcc = otherAccId ? accMap.get(otherAccId) : undefined;

                return (
                  <tr
                    key={tx.id}
                    className="ledger-row"
                    style={{
                      background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                      borderBottom: `1px solid ${palette.grid}`,
                    }}
                  >
                    <td className="tabular" style={{ padding: '9px 14px', fontSize: 12, color: palette.muted }}>
                      {formatShortDate(tx.date)}
                    </td>
                    <td style={{ padding: '9px 10px' }}>
                      <StatusBadge
                        label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                        tone={tx.status === 'paid' ? 'green' : 'amber'}
                        palette={palette}
                        onClick={tx.type === 'cardPayment' ? undefined : () => onTogglePaid(tx)}
                      />
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <strong style={{ color: palette.ink }}>{tx.name}</strong>
                        {tx.type === 'cardPayment' && (
                          <StatusBadge
                            label={`FATURA${otherAcc ? ` · ${otherAcc.name.toUpperCase()}` : ''}`}
                            tone="blue"
                            palette={palette}
                          />
                        )}
                        {tx.type === 'transfer' && (
                          <StatusBadge
                            label={`${isIn ? 'DE' : 'PARA'} ${otherAcc?.name?.toUpperCase() ?? 'CONTA'}`}
                            tone="muted"
                            palette={palette}
                          />
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: palette.muted, fontSize: 12 }}>
                        <CategoryIcon category={tx.category} size={13} color={palette.muted} />
                        {tx.type === 'cardPayment'
                          ? 'Pagamento de fatura'
                          : tx.type === 'transfer'
                            ? 'Transferência'
                            : tx.category}
                      </span>
                    </td>
                    <td
                      className="tabular"
                      style={{
                        padding: '9px 14px',
                        textAlign: 'right',
                        fontWeight: 700,
                        color: isIn ? palette.green : palette.red,
                      }}
                    >
                      {formatBrl(isIn ? tx.amountCents : -tx.amountCents, isIn)}
                    </td>
                    <td style={{ padding: '9px 14px', textAlign: 'right' }}>
                      <span style={{ display: 'inline-flex', gap: 4 }}>
                        {tx.type !== 'cardPayment' && (
                          <button
                            type="button"
                            onClick={() => onEditTx(tx)}
                            title="Editar"
                            className="ledger-icon-btn"
                            style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteTx(tx)}
                          title="Excluir"
                          className="ledger-icon-btn ledger-icon-btn--danger"
                          style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

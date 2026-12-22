import { ArrowLeft, ArrowLeftRight, Plus } from 'lucide-react';
import { useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBrl,
  formatShortDate,
  type AccountKind,
  type CashAccountOverview,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileAccountsViewProps {
  overviews: CashAccountOverview[];
  ledgerTransactions: FinanceTransaction[];
  palette: ClassicPalette;
  onNewAccount: () => void;
  onTransfer: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onNewInAccount: (accountId: string) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
}

/** Mobile Classic Accounts screen with category chips & individual account statement view. */
export function MobileAccountsView({
  overviews,
  ledgerTransactions,
  palette,
  onNewAccount,
  onTransfer,
  onEditAccount,
  onNewInAccount,
  onTogglePaid,
}: MobileAccountsViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | AccountKind>('all');
  const [detailId, setDetailId] = useState<string | null>(null);

  const detailOverview = detailId ? overviews.find((o) => o.account.id === detailId) ?? null : null;

  if (detailOverview) {
    const txs = ledgerTransactions.filter(
      (t) => t.accountId === detailOverview.account.id || t.targetAccountId === detailOverview.account.id,
    );
    return (
      <div style={{ flex: 1, overflowY: 'auto', background: palette.bg }}>
        <div style={{ padding: '8px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <LedgerButton palette={palette} compact onClick={() => setDetailId(null)}>
              <ArrowLeft size={13} /> Contas
            </LedgerButton>
            <strong style={{ fontSize: 13, color: palette.ink }}>{detailOverview.account.name}</strong>
          </div>
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <LedgerButton palette={palette} variant="primary" compact onClick={() => onNewInAccount(detailOverview.account.id)}>
              + Lançar
            </LedgerButton>
            <LedgerButton palette={palette} compact onClick={() => onEditAccount(detailOverview.account)}>
              Editar
            </LedgerButton>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
          <div style={{ padding: '10px 12px', borderRight: `1px solid ${palette.grid}` }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: palette.muted }}>SALDO ATUAL</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: palette.ink }}>{formatBrl(detailOverview.currentBalanceCents)}</div>
          </div>
          <div style={{ padding: '10px 12px' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: palette.muted }}>PROJETADO FIM MÊS</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: palette.blue }}>{formatBrl(detailOverview.projectedBalanceCents)}</div>
          </div>
        </div>

        {txs.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
            Nenhuma movimentação nesta conta neste mês.
          </div>
        ) : (
          txs.map((tx, i) => {
            const isIn = tx.type === 'income' || (tx.type === 'transfer' && tx.targetAccountId === detailOverview.account.id);
            return (
              <div
                key={tx.id}
                style={{
                  padding: '10px 12px',
                  background: i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <StatusBadge
                    label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                    tone={tx.status === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                    onClick={() => onTogglePaid(tx)}
                  />
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: palette.ink }}>{tx.name}</div>
                    <div className="mono" style={{ fontSize: 10, color: palette.muted }}>{formatShortDate(tx.date)} · {tx.category}</div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: isIn ? palette.green : palette.red }}>
                  {formatBrl(isIn ? tx.amountCents : -tx.amountCents, isIn)}
                </span>
              </div>
            );
          })
        )}
      </div>
    );
  }

  const totalBalance = overviews.reduce((s, o) => s + o.currentBalanceCents, 0);
  const totalProjected = overviews.reduce((s, o) => s + o.projectedBalanceCents, 0);
  const filtered = kindFilter === 'all' ? overviews : overviews.filter((o) => o.account.kind === kindFilter);

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.bg }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
        <div style={{ padding: '10px 12px', borderRight: `1px solid ${palette.grid}` }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: palette.muted }}>SALDO ATUAL</div>
          <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: palette.ink }}>{formatBrl(totalBalance)}</div>
        </div>
        <div style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: palette.muted }}>PROJETADO FIM MÊS</div>
          <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: palette.blue }}>{formatBrl(totalProjected)}</div>
        </div>
      </div>

      <div style={{ padding: '9px 12px', background: palette.toolbar, borderBottom: `1px solid ${palette.border}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewAccount}>
            <Plus size={13} /> Nova conta
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onTransfer}>
            <ArrowLeftRight size={13} /> Transferir
          </LedgerButton>
        </div>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          <LedgerButton palette={palette} variant={kindFilter === 'all' ? 'primary' : 'secondary'} compact onClick={() => setKindFilter('all')}>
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
              <MethodIcon kind={k as AccountKind} size={12} color={kindFilter === k ? palette.accentInk : palette.muted} />
              {label}
            </LedgerButton>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
          Nenhuma conta nesta categoria.
        </div>
      ) : (
        filtered.map((ov, idx) => (
          <div
            key={ov.account.id}
            onClick={() => setDetailId(ov.account.id)}
            style={{
              padding: '12px',
              background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
              borderBottom: `1px solid ${palette.grid}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 4,
                  background: palette.toolbar,
                  border: `1px solid ${palette.border}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MethodIcon kind={ov.account.kind} size={17} color={palette.accentBg} />
              </span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>{ov.account.name}</div>
                <div style={{ fontSize: 10.5, color: palette.muted }}>
                  {accountKindLabel(ov.account.kind)} · Proj. {formatBrl(ov.projectedBalanceCents)}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>
                {formatBrl(ov.currentBalanceCents)}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: palette.blue }}>Extrato ›</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

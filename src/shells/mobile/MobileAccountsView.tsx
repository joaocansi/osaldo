import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import { ArrowLeft, ArrowLeftRight, Check, ChevronDown, Filter, Plus } from 'lucide-react';
import { memo, useState } from 'react';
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
import { AdaptiveModal } from '../../components/shared/AdaptiveModal';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileAccountsViewProps {
  overviews: CashAccountOverview[];
  monthTransactions: FinanceTransaction[];
  accounts: FinanceAccount[];
  palette: ClassicPalette;
  onNewAccount: () => void;
  onNewTransaction: () => void;
  onTransfer: (sourceAccountId?: string) => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onNewInAccount: (accountId: string) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Mobile Classic Accounts screen with breathable 2-strip account blocks
 * (handling long names & large balances cleanly) and tap-to-inspect detail sheet.
 */
export const MobileAccountsView = memo(function MobileAccountsView({
  overviews,
  monthTransactions,
  accounts,
  palette,
  onNewAccount,
  onNewTransaction,
  onTransfer,
  onEditAccount,
  onNewInAccount,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: MobileAccountsViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | AccountKind>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);

  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const detailOverview = detailId ? overviews.find((o) => o.account.id === detailId) ?? null : null;

  useMobileBackHandler(Boolean(detailOverview), () => {
    setDetailId(null);
    return true;
  });

  if (detailOverview) {
    const txs = monthTransactions.filter(
      (t) => t.accountId === detailOverview.account.id || t.targetAccountId === detailOverview.account.id,
    );
    return (
      <div className="anim-view" style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', background: palette.bg }}>
        <div
          style={{
            padding: '8px 12px',
            background: palette.head,
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <LedgerButton palette={palette} compact onClick={() => setDetailId(null)}>
              <ArrowLeft size={13} /> Contas
            </LedgerButton>
            <MethodIcon kind={detailOverview.account.kind} size={15} color={palette.blue} />
            <strong style={{ fontSize: 13, color: palette.ink }}>{detailOverview.account.name}</strong>
          </div>
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <LedgerButton palette={palette} variant="primary" compact onClick={() => onNewInAccount(detailOverview.account.id)}>
              + Lançar
            </LedgerButton>
            <LedgerButton palette={palette} compact onClick={() => onTransfer(detailOverview.account.id)}>
              <ArrowLeftRight size={12} />
            </LedgerButton>
            <LedgerButton palette={palette} compact onClick={() => onEditAccount(detailOverview.account)}>
              Editar
            </LedgerButton>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
          <div style={{ padding: '9px 12px', background: palette.toolbar, borderRight: `1px solid ${palette.grid}` }}>
            <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>SALDO ATUAL</div>
            <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: palette.ink, marginTop: 2 }}>
              {formatBrl(detailOverview.currentBalanceCents)}
            </div>
          </div>
          <div style={{ padding: '9px 12px', background: palette.toolbar }}>
            <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>PROJETADO FIM MÊS</div>
            <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: palette.blue, marginTop: 2 }}>
              {formatBrl(detailOverview.projectedBalanceCents)}
            </div>
          </div>
        </div>

        <div style={{ padding: '7px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, fontSize: 10, fontWeight: 700, color: palette.ink }}>
          MOVIMENTAÇÕES & PAGAMENTOS DESTA CONTA ({txs.length})
        </div>

        {txs.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', fontSize: 12.5, color: palette.muted }}>
            Nenhuma movimentação nesta conta neste mês.
          </div>
        ) : (
          txs.map((tx, i) => {
            const isIn = tx.type === 'income' || (tx.type === 'transfer' && tx.targetAccountId === detailOverview.account.id);
            const otherId = tx.accountId === detailOverview.account.id ? tx.targetAccountId : tx.accountId;
            const otherName = otherId ? accMap.get(otherId)?.name : undefined;
            return (
              <div
                key={tx.id}
                onClick={() => setActiveTx(tx)}
                className="ledger-row"
                style={{
                  padding: '10px 12px',
                  background: i % 2 === 0 ? palette.rowEven : palette.rowOdd,
                  borderBottom: `1px solid ${palette.grid}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: palette.ink, lineHeight: 1.3, flex: 1 }}>
                    {tx.name}
                  </div>
                  <span
                    className="tabular"
                    style={{ fontSize: 13.5, fontWeight: 800, color: isIn ? palette.green : palette.red, whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {formatBrl(isIn ? tx.amountCents : -tx.amountCents, isIn)}
                  </span>
                </div>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5, color: palette.muted }}
                >
                  <StatusBadge
                    label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                    tone={tx.status === 'paid' ? 'green' : 'amber'}
                    palette={palette}
                    onClick={tx.type === 'cardPayment' ? undefined : () => onTogglePaid(tx)}
                  />
                  <span className="tabular">{formatShortDate(tx.date)}</span>
                  <span>·</span>
                  <span>
                    {tx.type === 'cardPayment'
                      ? `Fatura ${otherName ?? 'Cartão'}`
                      : tx.type === 'transfer'
                        ? `${isIn ? 'De' : 'Para'} ${otherName ?? 'Conta'}`
                        : tx.category}
                  </span>
                </div>
              </div>
            );
          })
        )}

        <MobileTransactionSheet
          tx={activeTx}
          accounts={accounts}
          palette={palette}
          onClose={() => setActiveTx(null)}
          onTogglePaid={onTogglePaid}
          onEdit={onEditTx}
          onDelete={onDeleteTx}
        />
      </div>
    );
  }

  const totalBalance = overviews.reduce((s, o) => s + o.currentBalanceCents, 0);
  const totalProjected = overviews.reduce((s, o) => s + o.projectedBalanceCents, 0);
  const filtered = kindFilter === 'all' ? overviews : overviews.filter((o) => o.account.kind === kindFilter);

  return (
    <div style={{ flex: 1, overflowY: 'auto', overscrollBehaviorY: 'contain', background: palette.bg }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: `1px solid ${palette.border}` }}>
        <div style={{ padding: '9px 12px', background: palette.toolbar, borderRight: `1px solid ${palette.grid}` }}>
          <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>SALDO ATUAL TOTAL</div>
          <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: palette.ink, marginTop: 2 }}>
            {formatBrl(totalBalance)}
          </div>
          <div style={{ fontSize: 9.5, color: palette.muted, marginTop: 1 }}>{overviews.length} contas ativas</div>
        </div>
        <div style={{ padding: '9px 12px', background: palette.toolbar }}>
          <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>PROJETADO FIM MÊS</div>
          <div className="tabular" style={{ fontSize: 15, fontWeight: 800, color: palette.blue, marginTop: 2 }}>
            {formatBrl(totalProjected)}
          </div>
          <div style={{ fontSize: 9.5, color: palette.muted, marginTop: 1 }}>Consolidado do mês</div>
        </div>
      </div>

      <div
        style={{
          padding: '8px 12px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
        }}
      >
        <LedgerButton palette={palette} variant="primary" compact onClick={onNewAccount}>
          <Plus size={13} /> Nova conta
        </LedgerButton>
        <LedgerButton palette={palette} compact onClick={onNewTransaction}>
          <Plus size={13} /> Lançamento
        </LedgerButton>
        <LedgerButton
          palette={palette}
          variant={kindFilter === 'all' ? 'secondary' : 'primary'}
          compact
          onClick={() => setFilterSheetOpen(true)}
          style={{ marginLeft: 'auto', maxWidth: '100%' }}
        >
          <Filter size={12} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 118 }}>
            {kindFilter === 'all' ? `Todas (${overviews.length})` : accountKindLabel(kindFilter)}
          </span>
          <ChevronDown size={12} />
        </LedgerButton>
      </div>

      <AdaptiveModal
        platform="mobile"
        open={filterSheetOpen}
        title="Filtrar por tipo de conta"
        onClose={() => setFilterSheetOpen(false)}
        palette={palette}
      >
        <List disablePadding sx={{ mx: '-14px', my: '-4px' }}>
          {[
            { key: 'all' as const, label: 'Todas as contas', count: overviews.length },
            ...(Object.entries(CASH_ACCOUNT_KIND_OPTIONS) as [AccountKind, string][]).map(([k, label]) => ({
              key: k,
              label,
              count: overviews.filter((o) => o.account.kind === k).length,
            })),
          ].map((opt) => {
            const active = kindFilter === opt.key;
            return (
              <ListItemButton
                key={opt.key}
                selected={active}
                onClick={() => {
                  setKindFilter(opt.key);
                  setFilterSheetOpen(false);
                }}
                sx={{
                  px: '14px',
                  py: '10px',
                  gap: '10px',
                  borderBottom: `1px solid ${palette.grid}`,
                  bgcolor: active ? palette.blueBg : 'transparent',
                  '&.Mui-selected': { bgcolor: palette.blueBg },
                }}
              >
                {opt.key !== 'all' && (
                  <MethodIcon kind={opt.key} size={15} color={active ? palette.blue : palette.muted} />
                )}
                <span style={{ flex: 1, fontSize: 13, fontWeight: active ? 700 : 500, color: palette.ink }}>
                  {opt.label}
                </span>
                <span className="tabular" style={{ fontSize: 11.5, fontWeight: 700, color: palette.muted }}>
                  {opt.count}
                </span>
                {active && <Check size={14} color={palette.blue} />}
              </ListItemButton>
            );
          })}
        </List>
      </AdaptiveModal>

      <div style={{ padding: '6px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 700, color: palette.ink }}>
        <span>CONTAS CADASTRADAS ({filtered.length})</span>
        <span style={{ color: palette.muted }}>Toque para extrato</span>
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
            className="ledger-row"
            style={{
              padding: '11px 12px',
              background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
              borderBottom: `1px solid ${palette.grid}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            {/* Strip 1: Icon + Full Name (wraps naturally) + Current Balance */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 3,
                    background: palette.toolbar,
                    border: `1px solid ${palette.border}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  <MethodIcon kind={ov.account.kind} size={15} color={palette.blue} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink, lineHeight: 1.25 }}>
                    {ov.account.name}
                  </div>
                  <div style={{ fontSize: 10.5, color: palette.muted, marginTop: 2 }}>
                    {accountKindLabel(ov.account.kind)}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 8.5, fontWeight: 700, color: palette.muted }}>ATUAL</div>
                <div className="tabular" style={{ fontSize: 14, fontWeight: 800, color: palette.ink }}>
                  {formatBrl(ov.currentBalanceCents)}
                </div>
              </div>
            </div>

            {/* Strip 2: Projected Balance + Action Cue */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 39, fontSize: 11 }}>
              <span className="tabular" style={{ color: palette.muted }}>
                Projetado: <strong style={{ color: palette.blue }}>{formatBrl(ov.projectedBalanceCents)}</strong>
              </span>
              <span style={{ fontWeight: 700, color: palette.blue }}>Ver conta ›</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
});

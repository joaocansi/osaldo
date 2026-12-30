import ButtonBase from '@mui/material/ButtonBase';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import { Check, ChevronDown, Filter, Plus } from 'lucide-react';
import { memo, useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  type AccountKind,
  type CashAccountOverview,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { AdaptiveModal } from '../../components/shared/AdaptiveModal';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { useMobileBackHandler } from '../../hooks/useMobileBackHandler';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { MobileAccountDetailView } from './MobileAccountDetailView';

const FILTER_LIST_SX = { mx: '-14px', my: '-4px' } as const;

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
 * and drill-down delegation to `MobileAccountDetailView`.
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
  const { maskBrl } = usePrivacyMode();
  const [kindFilter, setKindFilter] = useState<'all' | AccountKind>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const detailOverview = detailId ? overviews.find((o) => o.account.id === detailId) ?? null : null;

  useMobileBackHandler(Boolean(detailOverview), () => {
    setDetailId(null);
    return true;
  });

  if (detailOverview) {
    const txs = monthTransactions.filter(
      (t) =>
        t.accountId === detailOverview.account.id ||
        t.targetAccountId === detailOverview.account.id,
    );
    return (
      <MobileAccountDetailView
        overview={detailOverview}
        transactions={txs}
        accounts={accounts}
        palette={palette}
        onBack={() => setDetailId(null)}
        onEditAccount={onEditAccount}
        onNewInAccount={onNewInAccount}
        onTransfer={onTransfer}
        onTogglePaid={onTogglePaid}
        onEditTx={onEditTx}
        onDeleteTx={onDeleteTx}
      />
    );
  }

  const totalBalance = overviews.reduce((s, o) => s + o.currentBalanceCents, 0);
  const totalProjected = overviews.reduce((s, o) => s + o.projectedBalanceCents, 0);
  const filtered =
    kindFilter === 'all' ? overviews : overviews.filter((o) => o.account.kind === kindFilter);

  return (
    <div className="flex-1 overflow-y-auto overscroll-y-contain bg-saldo-bg">
      <div className="grid grid-cols-2 border-b border-saldo-border">
        <div className="border-r border-saldo-grid bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">SALDO ATUAL TOTAL</div>
          <div className="tabular mt-0.5 text-[15px] font-extrabold text-saldo-ink">
            {maskBrl(totalBalance)}
          </div>
          <div className="mt-0.5 text-[9.5px] text-saldo-muted">
            {overviews.length} {overviews.length === 1 ? 'conta ativa' : 'contas ativas'}
          </div>
        </div>
        <div className="bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">PROJETADO FIM MÊS</div>
          <div className="tabular mt-0.5 text-[15px] font-extrabold text-saldo-blue">
            {maskBrl(totalProjected)}
          </div>
          <div className="mt-0.5 text-[9.5px] text-saldo-muted">Consolidado do mês</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-saldo-border bg-saldo-toolbar px-3 py-2">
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
          className="ml-auto max-w-full"
        >
          <Filter size={12} />
          <span className="max-w-[118px] truncate">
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
        <List disablePadding sx={FILTER_LIST_SX}>
          {[
            { key: 'all' as const, label: 'Todas as contas', count: overviews.length },
            ...(Object.entries(CASH_ACCOUNT_KIND_OPTIONS) as [AccountKind, string][]).map(
              ([k, label]) => ({
                key: k,
                label,
                count: overviews.filter((o) => o.account.kind === k).length,
              }),
            ),
          ].map((opt) => {
            const active = kindFilter === opt.key;
            return (
              <ListItemButton
                key={opt.key}
                selected={active}
                onClick={() => {
                  triggerHaptic('selection');
                  setKindFilter(opt.key);
                  setFilterSheetOpen(false);
                }}
                sx={{
                  px: '14px',
                  py: '10px',
                  gap: '10px',
                  borderBottom: '1px solid var(--saldo-grid)',
                  bgcolor: active ? 'var(--saldo-blue-bg)' : 'transparent',
                  '&.Mui-selected': { bgcolor: 'var(--saldo-blue-bg)' },
                }}
              >
                {opt.key !== 'all' && (
                  <MethodIcon
                    kind={opt.key}
                    size={15}
                    color={active ? palette.blue : palette.muted}
                  />
                )}
                <span
                  className={`flex-1 text-[13px] text-saldo-ink ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {opt.label}
                </span>
                <span className="tabular text-[11.5px] font-bold text-saldo-muted">
                  {opt.count}
                </span>
                {active && <Check size={14} color={palette.blue} />}
              </ListItemButton>
            );
          })}
        </List>
      </AdaptiveModal>

      <div className="flex justify-between border-b border-saldo-border bg-saldo-head px-3 py-1.5 text-[10px] font-bold text-saldo-ink">
        <span>CONTAS CADASTRADAS ({filtered.length})</span>
        <span className="text-saldo-muted">Toque para extrato</span>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-9 text-center">
          <span className="text-[13px] font-semibold text-saldo-ink">
            Nenhuma conta nesta categoria.
          </span>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewAccount}>
            <Plus size={14} /> Nova conta
          </LedgerButton>
        </div>
      ) : (
        filtered.map((ov, idx) => (
          <ButtonBase
            key={ov.account.id}
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              setDetailId(ov.account.id);
            }}
            className={`ledger-row flex w-full cursor-pointer flex-col items-stretch gap-1.5 border-b border-saldo-grid px-3 py-3 text-left active:bg-saldo-hover-row ${
              idx % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
            }`}
          >
            {/* Strip 1: Icon + Full Name + Current Balance */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-toolbar">
                  <MethodIcon kind={ov.account.kind} size={15} color={palette.blue} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold leading-tight text-saldo-ink">
                    {ov.account.name}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-saldo-muted">
                    {accountKindLabel(ov.account.kind)}
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="text-[8.5px] font-bold text-saldo-muted">ATUAL</div>
                <div className="tabular text-sm font-extrabold text-saldo-ink">
                  {maskBrl(ov.currentBalanceCents)}
                </div>
              </div>
            </div>

            {/* Strip 2: Projected Balance + Action Cue */}
            <div className="flex items-center justify-between pl-10 text-[11px]">
              <span className="tabular text-saldo-muted">
                Projetado:{' '}
                <strong className="text-saldo-blue">{maskBrl(ov.projectedBalanceCents)}</strong>
              </span>
              <span className="font-bold text-saldo-blue">Ver conta ›</span>
            </div>
          </ButtonBase>
        ))
      )}
    </div>
  );
});

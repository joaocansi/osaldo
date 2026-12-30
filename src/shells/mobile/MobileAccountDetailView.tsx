import ButtonBase from '@mui/material/ButtonBase';
import { ArrowLeft, ArrowLeftRight, MoreHorizontal, Plus } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import {
  accountKindLabel,
  type CashAccountOverview,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { MobileTransactionSheet } from '../../components/mobile/MobileTransactionSheet';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { groupByDate } from '../../utils/dateGrouping';
import { triggerHaptic } from '../../utils/haptics';

interface MobileAccountDetailViewProps {
  overview: CashAccountOverview;
  transactions: FinanceTransaction[];
  accounts: FinanceAccount[];
  palette: ClassicPalette;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onNewInAccount: (accountId: string) => void;
  onTransfer: (sourceAccountId: string) => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Clean 2-tier Mobile Cash Account Detail screen matching `MobileCardDetailView`:
 * - Tier 1: Back link, account icon + name + kind subtitle, and `···` edit/delete button
 * - Tier 2: Full-width dedicated action strip (`+ Lançamento` + `Transferir`)
 * - 2-column balance KPIs + date-grouped statement rows
 */
export const MobileAccountDetailView = memo(function MobileAccountDetailView({
  overview,
  transactions,
  accounts,
  palette,
  onBack,
  onEditAccount,
  onNewInAccount,
  onTransfer,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: MobileAccountDetailViewProps) {
  const { maskBrl } = usePrivacyMode();
  const [activeTx, setActiveTx] = useState<FinanceTransaction | null>(null);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const groups = useMemo(() => groupByDate(transactions, (tx) => tx.date), [transactions]);

  return (
    <div className="anim-view flex-1 overflow-y-auto overscroll-y-contain bg-saldo-bg">
      {/* 2-Tier Detail Header */}
      <div className="flex flex-col gap-2.5 border-b border-saldo-border bg-saldo-bg px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <ButtonBase
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onBack();
            }}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[3px] px-1.5 text-xs font-semibold text-saldo-muted active:bg-saldo-hover-surface active:text-saldo-ink"
          >
            <ArrowLeft size={14} /> Voltar
          </ButtonBase>

          <ButtonBase
            type="button"
            aria-label="Editar ou excluir conta"
            onClick={() => {
              triggerHaptic('selection');
              onEditAccount(overview.account);
            }}
            className="ledger-btn ledger-btn--secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink active:scale-95 active:bg-saldo-hover-surface"
          >
            <MoreHorizontal size={16} />
          </ButtonBase>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-saldo-border bg-saldo-toolbar">
            <MethodIcon kind={overview.account.kind} size={17} color={palette.blue} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-extrabold text-saldo-ink">
              {overview.account.name}
            </div>
            <div className="text-[11px] text-saldo-muted">
              {accountKindLabel(overview.account.kind)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <LedgerButton
            palette={palette}
            variant="primary"
            fullWidth
            className="min-h-10"
            onClick={() => onNewInAccount(overview.account.id)}
          >
            <Plus size={14} /> Lançamento
          </LedgerButton>
          <LedgerButton
            palette={palette}
            fullWidth
            className="min-h-10"
            onClick={() => onTransfer(overview.account.id)}
          >
            <ArrowLeftRight size={13} /> Transferir
          </LedgerButton>
        </div>
      </div>

      {/* 2-Column Account KPIs */}
      <div className="grid grid-cols-2 border-b border-saldo-border">
        <div className="border-r border-saldo-grid bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">SALDO ATUAL</div>
          <div className="tabular mt-0.5 text-[15px] font-extrabold text-saldo-ink">
            {maskBrl(overview.currentBalanceCents)}
          </div>
        </div>
        <div className="bg-saldo-toolbar px-3 py-2.5">
          <div className="text-[8.5px] font-bold text-saldo-muted">PROJETADO FIM MÊS</div>
          <div className="tabular mt-0.5 text-[15px] font-extrabold text-saldo-blue">
            {maskBrl(overview.projectedBalanceCents)}
          </div>
        </div>
      </div>

      <div className="border-b border-saldo-border bg-saldo-head px-3 py-1.5 text-[10px] font-bold text-saldo-ink">
        MOVIMENTAÇÕES DESTA CONTA ({transactions.length})
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center gap-2.5 px-6 py-8 text-center">
          <span className="text-xs text-saldo-muted">
            Nenhuma movimentação nesta conta neste mês.
          </span>
          <LedgerButton
            palette={palette}
            compact
            onClick={() => onNewInAccount(overview.account.id)}
          >
            <Plus size={13} /> Novo lançamento
          </LedgerButton>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.dateIso}>
            <div className="border-b border-saldo-grid bg-saldo-sub-head px-3 py-1 text-[10px] font-bold tracking-[0.04em] text-saldo-muted">
              {group.label}
            </div>
            {group.items.map((tx, i) => {
              const isIn =
                tx.type === 'income' ||
                (tx.type === 'transfer' && tx.targetAccountId === overview.account.id);
              const otherId =
                tx.accountId === overview.account.id ? tx.targetAccountId : tx.accountId;
              const otherName = otherId ? accMap.get(otherId)?.name : undefined;
              return (
                <div
                  key={tx.id}
                  onClick={() => setActiveTx(tx)}
                  className={`ledger-row flex cursor-pointer flex-col gap-1.5 border-b border-saldo-grid px-3 py-2.5 ${
                    i % 2 === 0 ? 'bg-saldo-row-even' : 'bg-saldo-row-odd'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex-1 text-[12.5px] font-semibold leading-[1.3] text-saldo-ink">
                      {tx.name}
                    </div>
                    <span
                      className={`tabular shrink-0 whitespace-nowrap text-[13.5px] font-extrabold ${
                        isIn ? 'text-saldo-green' : 'text-saldo-red'
                      }`}
                    >
                      {maskBrl(isIn ? tx.amountCents : -tx.amountCents, isIn)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-saldo-muted">
                    <StatusBadge
                      label={tx.status === 'paid' ? 'PAGO' : 'PEND'}
                      tone={tx.status === 'paid' ? 'green' : 'amber'}
                      palette={palette}
                      onClick={tx.type === 'cardPayment' ? undefined : () => onTogglePaid(tx)}
                    />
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
            })}
          </div>
        ))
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
});
